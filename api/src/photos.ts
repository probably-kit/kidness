import { randomUUID } from "node:crypto";
import { Router } from "express";
import type { RequestHandler } from "express";
import multer from "multer";
import type { Pool, PoolClient } from "pg";
import { kittenParamsSchema, kittenPhotoParamsSchema, orderSchema, photoParamsSchema } from "@kidness/shared/contracts";
import { inTransaction } from "./db.js";
import { ApiError } from "./errors.js";
import { adminKittenJson, readKitten } from "./kittens.js";
import { retirePhoto, type PhotoStore } from "./photo-store.js";
import { photoLimit, photoVariants } from "./variants.js";

const multipart = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: photoLimit + 1, files: 1, fields: 0 },
}).single("photo");

const receivePhoto: RequestHandler = (req, res, next) => {
  multipart(req, res, (error?: unknown) => {
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      next(new ApiError(413, "TOO_LARGE"));
    } else {
      next(error ? new ApiError(400, "INVALID_INPUT", "photo") : undefined);
    }
  });
};

async function lockKitten(db: PoolClient, id: string): Promise<boolean> {
  const result = await db.query<{ published: boolean }>(
    "SELECT published FROM kittens WHERE id = $1 FOR UPDATE", [id],
  );
  const row = result.rows[0];
  if (!row) throw new ApiError(404, "NOT_FOUND");
  return row.published;
}

export function kittenPhotoRouter(pool: Pool, store: PhotoStore): Router {
  const router = Router();
  router.post("/:id/photos", receivePhoto, async (req, res) => {
    const { id } = kittenParamsSchema.parse(req.params);
    if (!req.file || req.file.size === 0) throw new ApiError(400, "INVALID_INPUT", "photo");
    const variants = await photoVariants(req.file.buffer);
    const cover = variants.at(-1);
    if (!cover) throw new ApiError(415, "INVALID_IMAGE");

    const key = randomUUID();
    let writing = false;
    try {
      const updated = await inTransaction(pool, async (db) => {
        await lockKitten(db, id);
        writing = true;
        await store.put(key, variants);
        await db.query(
          `INSERT INTO photos (kitten_id, storage_key, position, width, height, variants)
           SELECT $1, $2, COALESCE(max(position) + 1, 0), $3, $4, $5
           FROM photos WHERE kitten_id = $1`,
          [id, key, cover.width, cover.height, JSON.stringify(variants.map(({ width, height }) => ({ width, height })))],
        );
        return readKitten(db, id);
      });
      res.status(201).json(adminKittenJson(updated));
    } catch (error) {
      if (writing) await retirePhoto(store, key);
      throw error;
    }
  });

  router.put("/:id/photos/order", async (req, res) => {
    const { id } = kittenParamsSchema.parse(req.params);
    const photoIds = orderSchema.parse(req.body).photoIds.map((photo) => photo.toLowerCase());
    const updated = await inTransaction(pool, async (db) => {
      await lockKitten(db, id);
      const current = new Set((await readKitten(db, id)).photos.map((photo) => photo.id));
      if (current.size !== photoIds.length || photoIds.some((photo) => !current.has(photo))) {
        throw new ApiError(409, "ORDER_CONFLICT");
      }

      await db.query("SET CONSTRAINTS photos_kitten_position DEFERRED");
      await db.query(
        `UPDATE photos AS p
         SET position = incoming.position - 1
         FROM unnest($2::uuid[]) WITH ORDINALITY AS incoming(id, position)
         WHERE p.id = incoming.id AND p.kitten_id = $1`,
        [id, photoIds],
      );
      return readKitten(db, id);
    });
    res.json(adminKittenJson(updated));
  });

  router.delete("/:id/photos/:photoId", async (req, res) => {
    const { id, photoId } = kittenPhotoParamsSchema.parse(req.params);
    const { updated, key } = await inTransaction(pool, async (db) => {
      const published = await lockKitten(db, id);
      const current = await readKitten(db, id);
      const photo = current.photos.find((item) => item.id === photoId.toLowerCase());
      if (!photo) throw new ApiError(404, "NOT_FOUND");
      if (published && current.photos.length === 1) throw new ApiError(409, "PHOTO_REQUIRED");

      const removed = await db.query<{ storage_key: string }>(
        "DELETE FROM photos WHERE id = $1 AND kitten_id = $2 RETURNING storage_key", [photoId, id],
      );
      const row = removed.rows[0];
      if (!row) throw new ApiError(404, "NOT_FOUND");
      await db.query("SET CONSTRAINTS photos_kitten_position DEFERRED");
      await db.query("UPDATE photos SET position = position - 1 WHERE kitten_id = $1 AND position > $2",
        [id, photo.position],
      );
      return { updated: await readKitten(db, id), key: row.storage_key };
    });
    await retirePhoto(store, key);
    res.json(adminKittenJson(updated));
  });
  return router;
}

export function photoPreviewRouter(pool: Pool, store: PhotoStore, publishedOnly: boolean): Router {
  const router = Router();
  router.get("/:photoId/:width", async (req, res) => {
    const { photoId, width } = photoParamsSchema.parse(req.params);
    const result = await pool.query<{ storage_key: string }>(
      `SELECT p.storage_key
       FROM photos p
       JOIN kittens k ON k.id = p.kitten_id
       WHERE p.id = $1 AND (NOT $3::boolean OR k.published)
         AND p.variants @> jsonb_build_array(jsonb_build_object('width', $2::bigint))`,
      [photoId, width, publishedOnly],
    );
    const row = result.rows[0];
    if (!row) throw new ApiError(404, "NOT_FOUND");
    const bytes = await store.read(row.storage_key, width);
    if (!bytes) throw new ApiError(404, "NOT_FOUND");
    res.set("Cache-Control", publishedOnly ? "public, max-age=0, must-revalidate" : "no-store")
      .set("X-Content-Type-Options", "nosniff")
      .set("Content-Length", String(bytes.length))
      .type("image/webp")
      .end(bytes);
  });
  return router;
}
