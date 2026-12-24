import express from 'express';
import type { Pool } from 'pg';
import { adminKittenRouter } from './admin-kittens.js';
import { publicKittenRouter } from './kittens.js';
import { ApiError, handleError } from './errors.js';
import { noStore } from './security.js';
import { requireAdmin, sessionRouter } from './session.js';

export function createApp({ pool, origin }: { pool: Pool; origin: string }) {
  const app = express();
  app.disable('x-powered-by');
  const siteOrigin = new URL(origin).origin;

  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });
  app.use('/api/session', sessionRouter(pool, siteOrigin));

  app.use('/api/kittens', publicKittenRouter(pool));

  const admin = express.Router();
  admin.use(noStore, requireAdmin(pool, siteOrigin), express.json());
  admin.use('/kittens', adminKittenRouter(pool));
  app.use('/api/admin', admin);

  app.use('/api', (_request, _response, next) => next(new ApiError(404, 'NOT_FOUND')));
  app.use(handleError);
  return app;
}
