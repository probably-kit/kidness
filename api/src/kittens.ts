import { Router } from "express";
import type { Pool, PoolClient, QueryResultRow } from "pg";
import { catalogQuerySchema, kittenParamsSchema } from "@kidness/shared/contracts";
import type { AdminKitten, Kitten } from "@kidness/shared/contracts";
import type { Fields, Status } from "@kidness/shared/catalog";
import { ApiError } from "./errors.js";

interface StoredPhoto {
  id: string;
  position: number;
  variants: { width: number; height: number }[];
}

interface KittenRow extends Fields, QueryResultRow {
  id: string;
  published: boolean;
  photos: StoredPhoto[];
}

interface CatalogueFilter {
  publishedOnly?: boolean;
  id?: string;
  status?: Status;
}

export async function readKittens(
  db: Pool | PoolClient,
  { publishedOnly = false, id, status }: CatalogueFilter = {},
): Promise<KittenRow[]> {
  const result = await db.query<KittenRow>(
    `SELECT k.id, k.name, k.sex, k.colour,
            to_char(k.birth_date, 'YYYY-MM-DD') AS "birthDate", k.status, k.published,
            COALESCE((
              SELECT jsonb_agg(
                jsonb_build_object('id', p.id, 'position', p.position, 'variants', p.variants)
                ORDER BY p.position
              )
              FROM photos p
              WHERE p.kitten_id = k.id
            ), '[]'::jsonb) AS photos
     FROM kittens k
     WHERE (NOT $1::boolean OR k.published)
       AND ($2::uuid IS NULL OR k.id = $2::uuid)
       AND ($3::text IS NULL OR k.status = $3::text)
     ORDER BY k.birth_date DESC, k.id ASC`,
    [publishedOnly, id ?? null, status ?? null],
  );
  return result.rows;
}

export async function readKitten(
  db: Pool | PoolClient,
  id: string,
  publishedOnly = false,
): Promise<KittenRow> {
  const [kitten] = await readKittens(db, { id, publishedOnly });
  if (!kitten) throw new ApiError(404, "NOT_FOUND");
  return kitten;
}

function kittenJson(row: KittenRow, privatePhotos: boolean): Kitten {
  const photoRoot = privatePhotos ? "/api/admin/photos" : "/api/photos";
  return {
    id: row.id,
    name: row.name,
    sex: row.sex,
    colour: row.colour,
    birthDate: row.birthDate,
    status: row.status,
    photos: row.photos.map((photo) => ({
      id: photo.id,
      variants: photo.variants.map(({ width, height }) => ({
        url: `${photoRoot}/${photo.id}/${width}`,
        width,
        height,
      })),
    })),
  };
}

export function adminKittenJson(row: KittenRow): AdminKitten {
  return { ...kittenJson(row, true), published: row.published };
}

export function publicKittenRouter(pool: Pool): Router {
  const router = Router();
  router.get("/", async (req, res) => {
    const query = catalogQuerySchema.parse(req.query);
    const rows = await readKittens(pool, { publishedOnly: true, status: query.status });
    res.json(rows.map((row) => kittenJson(row, false)));
  });
  router.get("/:id", async (req, res) => {
    const { id } = kittenParamsSchema.parse(req.params);
    res.json(kittenJson(await readKitten(pool, id, true), false));
  });
  return router;
}
