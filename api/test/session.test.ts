import request from 'supertest';
import { expect, test } from 'vitest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { migrate } from '../src/migrate.js';
import { provisionOwner } from '../src/owner.js';
import { startTestDatabase } from './postgres.js';

function getCookie(headers: { [key: string]: string | string[] | undefined }): string {
  const value = headers['set-cookie'];
  if (!Array.isArray(value) || !value[0]) throw new Error('Missing Set-Cookie');
  return value[0].split(';')[0] ?? '';
}

test('protects owner routes and rotates, expires, revokes and rate-limits sessions', async () => {
  const database = await startTestDatabase();
  const pool = createPool(database.url);
  const origin = 'https://kidness.test';
  const password = 'example-test-password';
  try {
    await migrate(database.url);
    await provisionOwner(pool, 'owner', password);
    const storedOwner = await pool.query<{ password_hash: string }>('SELECT password_hash FROM owner');
    expect(storedOwner.rows[0]?.password_hash).toMatch(/^\$argon2id\$/);

    const app = request(createApp({ pool, origin }));
    const anonymous = await app.get('/api/session').expect(200).expect('Cache-Control', 'no-store');
    const anonymousCookie = getCookie(anonymous.headers);
    expect(anonymous.headers['set-cookie']?.[0]).toMatch(/Path=\/;.*HttpOnly; Secure; SameSite=Lax/);
    expect(anonymous.headers['set-cookie']?.[0]).toContain('Max-Age=900');
    expect(anonymous.body).toEqual({ authenticated: false, csrfToken: expect.any(String) });
    await app.get('/api/admin/kittens').set('Cookie', anonymousCookie).expect(401, { code: 'UNAUTHENTICATED' });
    await app.get('/api/admin/photos/example/480').expect(401, { code: 'UNAUTHENTICATED' });
    await app.post('/api/admin/unknown').set('Content-Type', 'application/json').send('{').expect(401);

    const login = (cookie: string, csrfToken: string, passwordInput = password, siteOrigin = origin) =>
      app.post('/api/session').set('Cookie', cookie).set('Origin', siteOrigin).set('X-CSRF-Token', csrfToken)
        .send({ login: 'owner', password: passwordInput });

    await login(anonymousCookie, 'incorrect').expect(403, { code: 'CSRF' });
    await login(anonymousCookie, anonymous.body.csrfToken, password, 'https://other.test').expect(403);
    const authenticated = await login(anonymousCookie, anonymous.body.csrfToken)
      .expect(200).expect('Cache-Control', 'no-store');
    const ownerCookie = getCookie(authenticated.headers);
    expect(authenticated.headers['set-cookie']?.[0]).toContain('Max-Age=28800');
    expect(ownerCookie).not.toBe(anonymousCookie);
    expect(authenticated.body.csrfToken).not.toBe(anonymous.body.csrfToken);
    expect(authenticated.body.authenticated).toBe(true);
    await login(anonymousCookie, anonymous.body.csrfToken).expect(403);
    await app.get('/api/admin/unknown').set('Cookie', ownerCookie).expect(404).expect('Cache-Control', 'no-store');
    await app.post('/api/admin/unknown').set('Cookie', ownerCookie).set('Origin', origin).expect(403);
    const storedSessions = await pool.query<{ id_hash: string }>('SELECT id_hash FROM sessions');
    expect(storedSessions.rows).toHaveLength(1);
    expect(ownerCookie).not.toContain(storedSessions.rows[0]?.id_hash ?? '');

    await app.delete('/api/session').set('Cookie', ownerCookie).set('Origin', origin).expect(403);
    await app.delete('/api/session').set('Cookie', ownerCookie).set('Origin', origin)
      .set('X-CSRF-Token', authenticated.body.csrfToken).expect(204);
    await app.get('/api/admin/kittens').set('Cookie', ownerCookie).expect(401);

    const expired = await app.get('/api/session').expect(200);
    await pool.query("UPDATE sessions SET expires_at = now() - interval '1 second'");
    await login(getCookie(expired.headers), expired.body.csrfToken).expect(403);
    const reset = await app.get('/api/session').set('Cookie', getCookie(expired.headers)).expect(200);
    const resetCookie = getCookie(reset.headers);
    expect(resetCookie).not.toBe(getCookie(expired.headers));
    const resetOwner = await login(resetCookie, reset.body.csrfToken).expect(200);
    await provisionOwner(pool, 'owner', 'replacement-test-password');
    await app.get('/api/admin/kittens').set('Cookie', getCookie(resetOwner.headers)).expect(401);
    expect((await pool.query('SELECT id FROM owner')).rowCount).toBe(1);

    const limited = await app.get('/api/session').expect(200);
    const limitedCookie = getCookie(limited.headers);
    for (let attempt = 0; attempt < 5; attempt++) {
      await login(limitedCookie, limited.body.csrfToken, 'wrong-password').expect(401, { code: 'UNAUTHENTICATED' });
    }
    await login(limitedCookie, limited.body.csrfToken, 'replacement-test-password')
      .expect(429, { code: 'RATE_LIMITED' }).expect('Retry-After', /^\d+$/);
  } finally {
    await pool.end();
    await database.stop();
  }
}, 60_000);

