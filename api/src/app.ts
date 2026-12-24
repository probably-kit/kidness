import express from 'express';
import type { Pool } from 'pg';
import { adminKittenRouter } from './admin-kittens.js';
import { publicKittenRouter } from './kittens.js';
import { ApiError, handleError } from './errors.js';
import { localPhotoStore, type PhotoStore } from './photo-store.js';
import { kittenPhotoRouter, photoPreviewRouter } from './photos.js';
import { webRouter } from './metadata.js';
import { noStore } from './security.js';
import { requireAdmin, sessionRouter } from './session.js';

export function createApp({ pool, origin, photoStore, webDirectory }: { pool: Pool; origin: string; photoStore?: PhotoStore; webDirectory?: string }) {
  const app = express();
  app.disable('x-powered-by');
  const siteOrigin = new URL(origin).origin;
  const storage = photoStore ?? localPhotoStore(process.env.PHOTO_DIRECTORY ?? './uploads');

  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });
  app.use('/api/session', sessionRouter(pool, siteOrigin));

  app.use('/api/kittens', publicKittenRouter(pool));
  app.use('/api/photos', photoPreviewRouter(pool, storage, true));

  const admin = express.Router();
  admin.use(noStore, requireAdmin(pool, siteOrigin), express.json());
  admin.use('/kittens', adminKittenRouter(pool, storage));
  admin.use('/kittens', kittenPhotoRouter(pool, storage));
  admin.use('/photos', photoPreviewRouter(pool, storage, false));
  app.use('/api/admin', admin);

  app.use('/api', (_request, _response, next) => next(new ApiError(404, 'NOT_FOUND')));
  app.use(webRouter(pool, siteOrigin, webDirectory));
  app.use(handleError);
  return app;
}

