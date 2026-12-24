import { createHash, randomBytes } from 'node:crypto';
import { argon2id, hash, verify } from 'argon2';
import { Router, json } from 'express';
import type { Request, Response, RequestHandler } from 'express';
import type { Pool, PoolClient } from 'pg';
import { loginSchema } from '@kidness/shared/contracts';
import { inTransaction } from './db.js';
import { ApiError } from './errors.js';
import { createLoginLimiter, isMutation, noStore, requireCsrf } from './security.js';

const cookieName = '__Host-kidness';
const cookieOptions = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const;

interface SessionRow {
  id_hash: string;
  owner_id: number | null;
  csrf_token: string;
}

interface OwnerRow {
  id: number;
  login: string;
  password_hash: string;
}

function readSessionHash(request: Request): string | undefined {
  const values = request.headers.cookie?.split(';')
    .map((item) => item.trim())
    .filter((item) => item.startsWith(`${cookieName}=`));
  if (values?.length !== 1) return undefined;
  const token = values[0]?.slice(cookieName.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
  return createHash('sha256').update(token).digest('hex');
}

async function findSession(pool: Pool, request: Request): Promise<SessionRow | undefined> {
  const id = readSessionHash(request);
  if (!id) return undefined;
  const result = await pool.query<SessionRow>(
    'SELECT id_hash, owner_id, csrf_token FROM sessions WHERE id_hash = $1 AND expires_at > now()',
    [id],
  );
  return result.rows[0];
}

async function issueSession(db: Pool | PoolClient, ownerId: number | null) {
  const token = randomBytes(32).toString('hex');
  const idHash = createHash('sha256').update(token).digest('hex');
  const csrfToken = randomBytes(32).toString('hex');
  const maxAge = ownerId === null ? 15 * 60_000 : 8 * 60 * 60_000;
  await db.query(
    `INSERT INTO sessions (id_hash, owner_id, csrf_token, expires_at)
     VALUES ($1, $2, $3, now() + $4 * interval '1 millisecond')`,
    [idHash, ownerId, csrfToken, maxAge],
  );
  return { token, maxAge, csrfToken, authenticated: ownerId !== null };
}

function sendSession(response: Response, session: Awaited<ReturnType<typeof issueSession>>): void {
  response.cookie(cookieName, session.token, { ...cookieOptions, maxAge: session.maxAge });
  response.json({ authenticated: session.authenticated, csrfToken: session.csrfToken });
}

export function requireAdmin(pool: Pool, origin: string): RequestHandler {
  return async (request, _response, next) => {
    const session = await findSession(pool, request);
    if (!session?.owner_id) throw new ApiError(401, 'UNAUTHENTICATED');
    if (isMutation(request)) requireCsrf(request, origin, session.csrf_token);
    next();
  };
}

export function sessionRouter(pool: Pool, origin: string): Router {
  const router = Router();
  const limiter = createLoginLimiter();
  let dummyHash: Promise<string> | undefined;
  router.use(noStore);

  router.get('/', async (request, response) => {
    const session = await findSession(pool, request);
    if (session) {
      response.json({ authenticated: session.owner_id !== null, csrfToken: session.csrf_token });
      return;
    }
    await pool.query('DELETE FROM sessions WHERE expires_at <= now()');
    sendSession(response, await issueSession(pool, null));
  });

  router.post('/', json({ limit: '8kb' }), async (request, response) => {
    const session = await findSession(pool, request);
    requireCsrf(request, origin, session?.csrf_token);
    if (!session) throw new ApiError(403, 'CSRF');

    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success || parsed.data.login.length > 100 || parsed.data.password.length > 1024) {
      throw new ApiError(400, 'INVALID_INPUT');
    }

    const { login, password } = parsed.data;
    const owner = (await pool.query<OwnerRow>('SELECT id, login, password_hash FROM owner')).rows[0];
    const account = owner?.login === login ? owner.login : '<unknown>';
    const attempt = limiter.reserve(request.ip ?? 'unknown', account);
    if (attempt.retryAfter !== undefined) {
      response.set('Retry-After', String(attempt.retryAfter));
      throw new ApiError(429, 'RATE_LIMITED');
    }

    const storedHash = owner?.login === login
      ? owner.password_hash
      : await (dummyHash ??= hash(randomBytes(32), { type: argon2id }));
    if (!(await verify(storedHash, password)) || owner?.login !== login) {
      throw new ApiError(401, 'UNAUTHENTICATED');
    }

    const rotated = await inTransaction(pool, async (client) => {
      const current = await client.query(
        'SELECT id FROM owner WHERE id = $1 AND login = $2 AND password_hash = $3 FOR UPDATE',
        [owner.id, login, owner.password_hash],
      );
      if (!current.rowCount) throw new ApiError(401, 'UNAUTHENTICATED');
      const consumed = await client.query(
        'DELETE FROM sessions WHERE id_hash = $1 AND expires_at > now()',
        [session.id_hash],
      );
      if (!consumed.rowCount) throw new ApiError(403, 'CSRF');
      return issueSession(client, owner.id);
    });
    attempt.release();
    sendSession(response, rotated);
  });

  router.delete('/', async (request, response) => {
    const session = await findSession(pool, request);
    if (!session?.owner_id) throw new ApiError(401, 'UNAUTHENTICATED');
    requireCsrf(request, origin, session.csrf_token);
    await pool.query('DELETE FROM sessions WHERE id_hash = $1', [session.id_hash]);
    response.clearCookie(cookieName, cookieOptions).status(204).end();
  });

  return router;
}
