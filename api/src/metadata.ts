import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router, static as serveStatic } from 'express';
import type { Pool } from 'pg';
import { idSchema } from '@kidness/shared/contracts';
import { defaultLocale, isLocale } from '@kidness/shared/locale';
import {
  adminMetadata, missingMetadata, pagePaths, publicMetadata, renderMetadata,
  type Page, type PageMetadata,
} from '@kidness/shared/metadata';

const webDistribution = fileURLToPath(new URL('../../web/dist/', import.meta.url));
const adminPaths = [
  [/^\/admin\/?$/, 'list'],
  [/^\/admin\/login\/?$/, 'login'],
  [/^\/admin\/kittens\/new\/?$/, 'create'],
  [/^\/admin\/kittens\/[^/]+\/?$/, 'edit'],
] as const;

async function resolveMetadata(path: string, pool: Pool, base: URL): Promise<{ status: number; metadata: PageMetadata }> {
  if (path === '/') return { status: 200, metadata: publicMetadata(defaultLocale, 'home', base) };
  for (const [pattern, screen] of adminPaths) {
    if (pattern.test(path)) return { status: 200, metadata: adminMetadata(screen) };
  }
  if (/^\/admin(?:\/|$)/.test(path)) return { status: 404, metadata: missingMetadata('ru') };

  const [, candidate, remainder] = /^\/([^/]+)(?:\/(.*?))?\/*$/.exec(path) ?? [];
  if (!isLocale(candidate)) return { status: 404, metadata: missingMetadata(defaultLocale) };
  const page = (Object.keys(pagePaths) as Page[]).find((key) => pagePaths[key] === (remainder ?? ''));
  if (page) return { status: 200, metadata: publicMetadata(candidate, page, base) };

  const match = /^kittens\/([^/]+)$/.exec(remainder ?? '');
  const id = idSchema.safeParse(match?.[1]);
  if (id.success) {
    const result = await pool.query<{ id: string; name: string }>(
      'SELECT id, name FROM kittens WHERE id = $1 AND published',
      [id.data],
    );
    const kitten = result.rows[0];
    if (kitten) return { status: 200, metadata: publicMetadata(candidate, kitten, base) };
  }
  return { status: 404, metadata: missingMetadata(candidate) };
}

export function webRouter(pool: Pool, origin: string, directory = webDistribution): Router {
  const router = Router();
  const base = new URL('/', origin);
  router.use('/assets', serveStatic(join(directory, 'assets'), { index: false, immutable: true, maxAge: '1y' }));
  router.use('/images', serveStatic(join(directory, 'images'), { index: false }));
  router.get(/^(?!\/(?:assets|images)(?:\/|$)).*/, async (request, response, next) => {
    let template: string;
    try {
      template = await readFile(join(directory, 'index.html'), 'utf8');
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        next();
        return;
      }
      throw error;
    }
    const { status, metadata } = await resolveMetadata(request.path, pool, base);
    if (metadata.noindex) response.set('X-Robots-Tag', 'noindex');
    const cacheControl = /^\/admin(?:\/|$)/.test(request.path) ? 'no-store' : 'no-cache';
    response.set('Cache-Control', cacheControl).status(status).type('html').send(renderMetadata(template, metadata, base));
  });
  return router;
}


