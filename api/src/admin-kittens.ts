import { Router } from "express";
import type { Pool } from "pg";
import { editSchema, fieldsSchema, kittenParamsSchema } from "@kidness/shared/contracts";
import { inTransaction } from "./db.js";
import { ApiError } from "./errors.js";
import { adminKittenJson, readKitten, readKittens } from "./kittens.js";
import { retirePhoto, type PhotoStore } from "./photo-store.js";

export function adminKittenRouter(pool: Pool, store: PhotoStore): Router {
  const router = Router();
  router.get("/", async (_req, res) => {
    res.json((await readKittens(pool)).map(adminKittenJson));
  });
  router.get("/:id", async (req, res) => {
    const { id } = kittenParamsSchema.parse(req.params);
    res.json(adminKittenJson(await readKitten(pool, id)));
  });
  router.post("/", async (req, res) => {
    const { name, sex, colour, birthDate, status } = fieldsSchema.parse(req.body);
    const kitten = await inTransaction(pool, async (db) => {
      const result = await db.query<{ id: string }>(
        `INSERT INTO kittens (name, sex, colour, birth_date, status)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [name, sex, colour, birthDate, status],
      );
      const row = result.rows[0];
      if (!row) throw new Error("Insert returned no kitten ID");
      return readKitten(db, row.id);
    });
    res.status(201).json(adminKittenJson(kitten));
  });
  router.patch("/:id", async (req, res) => {
    const { id } = kittenParamsSchema.parse(req.params);
    const edit = editSchema.parse(req.body);
    const kitten = await inTransaction(pool, async (db) => {
      const locked = await db.query("SELECT id FROM kittens WHERE id = $1 FOR UPDATE", [id]);
      if (locked.rowCount === 0) throw new ApiError(404, "NOT_FOUND");

      if (edit.published === true) {
        const current = await readKitten(db, id);
        if (current.photos.length === 0 || current.photos.some((photo, index) => photo.position !== index)) {
          throw new ApiError(409, "PHOTO_REQUIRED");
        }
      }

      const { name, sex, colour, birthDate, status, published } = edit;
      await db.query(
        `UPDATE kittens
         SET name = COALESCE($2, name),
             sex = COALESCE($3, sex),
             colour = COALESCE($4, colour),
             birth_date = COALESCE($5::date, birth_date),
             status = COALESCE($6, status),
             published = COALESCE($7::boolean, published),
             updated_at = now()
         WHERE id = $1`,
        [id, name, sex, colour, birthDate, status, published],
      );
      return readKitten(db, id);
    });
    res.json(adminKittenJson(kitten));
  });
  router.delete("/:id", async (req, res) => {
    const { id } = kittenParamsSchema.parse(req.params);
    const keys = await inTransaction(pool, async (db) => {
      const locked = await db.query("SELECT id FROM kittens WHERE id = $1 FOR UPDATE", [id]);
      if (locked.rowCount === 0) throw new ApiError(404, "NOT_FOUND");
      const photos = await db.query<{ storage_key: string }>(
        "SELECT storage_key FROM photos WHERE kitten_id = $1", [id],
      );
      await db.query("DELETE FROM kittens WHERE id = $1", [id]);
      return photos.rows.map((photo) => photo.storage_key);
    });
    for (const key of keys) await retirePhoto(store, key);
    res.status(204).end();
  });
  return router;
}
