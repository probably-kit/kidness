import argon2 from "argon2";
import request from "supertest";
import { expect, test } from "vitest";
import { createApp } from "../src/app.js";
import { createPool } from "../src/db.js";
import { migrate } from "../src/migrate.js";
import { startTestDatabase } from "./postgres.js";

const origin = "https://kidness.test";

function cookie(response: request.Response): string {
  const values: string | string[] | undefined = response.headers["set-cookie"];
  const first = typeof values === "string" ? values : values?.[0];
  const value = first?.split(";")[0];
  if (!value) throw new Error("Missing session cookie");
  return value;
}

test("creates drafts, enforces publication rules, filters listings, hides and deletes", async () => {
  const database = await startTestDatabase();
  const pool = createPool(database.url);
  try {
    await migrate(database.url);
    const password = "test credentials for catalogue";
    await pool.query("INSERT INTO owner (login, password_hash) VALUES ($1, $2)", [
      "owner", await argon2.hash(password),
    ]);
    const http = request(createApp({ pool, origin }));
    const anonymous = await http.get("/api/session").expect(200);
    const login = await http.post("/api/session")
      .set("Origin", origin).set("Cookie", cookie(anonymous)).set("X-CSRF-Token", anonymous.body.csrfToken)
      .send({ login: "owner", password }).expect(200);

    const list = "/api/admin/kittens";
    const authenticate = (operation: request.Test) =>
      operation.set("Origin", origin).set("Cookie", cookie(login)).set("X-CSRF-Token", login.body.csrfToken);
    const fields = {
      name: "Test kitten", sex: "female", colour: "blue", status: "available", birthDate: "2024-02-29",
    };
    await http.post(list).send(fields).expect(401);
    await authenticate(http.post(list)).send({ ...fields, published: true }).expect(400);
    const draft = await authenticate(http.post(list)).send(fields).expect(201);
    expect(draft.body).toMatchObject({ ...fields, published: false, photos: [] });
    const id: string = draft.body.id;
    const adminUrl = `${list}/${id}`;
    const publicUrl = `/api/kittens/${id}`;
    await authenticate(http.get(list)).expect(200, [draft.body]);
    await http.get("/api/kittens").expect(200, []);
    await http.get(publicUrl).expect(404, { code: "NOT_FOUND" });

    await authenticate(http.patch(adminUrl)).send({ published: true })
      .expect(409, { code: "PHOTO_REQUIRED" });
    const photo = await pool.query<{ id: string }>(
      `INSERT INTO photos (kitten_id, storage_key, position, width, height, variants)
       VALUES ($1, 'draft-photo', 0, 480, 320, $2) RETURNING id`,
      [id, JSON.stringify([{ width: 480, height: 320, key: "draft-photo/480" }])],
    );
    const photoId = photo.rows[0]?.id;
    const edited = await authenticate(http.patch(adminUrl))
      .send({ published: true, name: "Renamed" }).expect(200);
    expect(edited.body.published).toBe(true);
    expect(edited.body.photos[0].variants[0].url).toBe(`/api/admin/photos/${photoId}/480`);
    const publicKitten = await http.get(publicUrl).expect(200);
    expect(publicKitten.body).toEqual({
      ...fields, name: "Renamed", id,
      photos: [{ id: photoId, variants: [{ width: 480, height: 320, url: `/api/photos/${photoId}/480` }] }],
    });

    await http.get("/api/kittens?status=reserved").expect(200, []);
    await http.get("/api/kittens?status=available").expect(200, [publicKitten.body]);
    await http.get("/api/kittens?status=invalid").expect(400);
    await authenticate(http.patch(adminUrl)).send({ status: "reserved" }).expect(200);
    await http.get("/api/kittens?status=available").expect(200, []);
    await http.get("/api/kittens?status=reserved").expect(200, [{ ...publicKitten.body, status: "reserved" }]);

    await authenticate(http.patch(adminUrl)).send({ published: false }).expect(200);
    await http.get(publicUrl).expect(404);
    await authenticate(http.delete(adminUrl)).expect(204);
    await authenticate(http.get(adminUrl)).expect(404);
    expect((await pool.query("SELECT id FROM photos WHERE kitten_id = $1", [id])).rows).toEqual([]);
  } finally {
    await pool.end();
    await database.stop();
  }
}, 60_000);
