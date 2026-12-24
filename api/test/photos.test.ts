import { mkdtemp, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import argon2 from "argon2";
import sharp from "sharp";
import request from "supertest";
import { expect, test } from "vitest";
import { createApp } from "../src/app.js";
import { createPool } from "../src/db.js";
import { migrate } from "../src/migrate.js";
import { localPhotoStore } from "../src/photo-store.js";
import { photoLimit } from "../src/variants.js";
import { startTestDatabase } from "./postgres.js";

function sessionCookie(response: request.Response): string {
  const values: string | string[] | undefined = response.headers["set-cookie"];
  const first = typeof values === "string" ? values : values?.[0];
  const cookie = first?.split(";")[0];
  if (!cookie) throw new Error("Missing session cookie");
  return cookie;
}

test("validates uploads, strips metadata, orders covers and retires files", async () => {
  const database = await startTestDatabase();
  const pool = createPool(database.url);
  const local = fileURLToPath(new URL("../../.local/", import.meta.url));
  const directory = await mkdtemp(join(local, "photos-"));
  const store = localPhotoStore(directory);

  try {
    await migrate(database.url);
    const origin = "https://kidness.test";
    const password = "test credentials for photo operations";
    await pool.query("INSERT INTO owner (login, password_hash) VALUES ($1, $2)", [
      "owner", await argon2.hash(password),
    ]);

    let failAfterWrite = false;
    const http = request(createApp({
      pool, origin,
      photoStore: {
        ...store,
        async put(key, variants) {
          await store.put(key, variants);
          if (failAfterWrite) throw new Error("Simulated storage failure");
        },
      },
    }));
    const anonymous = await http.get("/api/session").expect(200);
    const loggedIn = await http.post("/api/session")
      .set("Origin", origin).set("Cookie", sessionCookie(anonymous)).set("X-CSRF-Token", anonymous.body.csrfToken)
      .send({ login: "owner", password }).expect(200);
    const auth = (operation: request.Test) =>
      operation.set("Origin", origin).set("Cookie", sessionCookie(loggedIn)).set("X-CSRF-Token", loggedIn.body.csrfToken);

    const draft = await auth(http.post("/api/admin/kittens")).send({
      name: "Test", sex: "female", colour: "blue", status: "available", birthDate: "2024-02-29",
    }).expect(201);
    const kitten = `/api/admin/kittens/${draft.body.id}`;
    const photos = `${kitten}/photos`;
    const bytes = await sharp({ create: { width: 800, height: 600, channels: 3, background: "blue" } })
      .withMetadata({ orientation: 6 }).jpeg().toBuffer();

    await auth(http.post(photos)).attach("photo", Buffer.from("fake JPEG"), "fake.jpg")
      .expect(415, { code: "INVALID_IMAGE" });
    await auth(http.post(photos)).attach("photo", Buffer.alloc(photoLimit + 1), "large.jpg")
      .expect(413, { code: "TOO_LARGE" });
    await auth(http.post(photos)).attach("invalid", bytes, "test.jpg").expect(400);
    expect(await readdir(directory)).toEqual([]);

    failAfterWrite = true;
    await auth(http.post(photos)).attach("photo", bytes, "test.jpg").expect(500);
    expect(await readdir(directory)).toEqual([]);
    await auth(http.get(kitten)).expect(200, draft.body);
    failAfterWrite = false;

    const first = await auth(http.post(photos)).attach("photo", bytes, "test.jpg").expect(201);
    const firstId: string = first.body.photos[0].id;
    const privatePath: string = first.body.photos[0].variants[0].url;
    const publicPath = `/api/photos/${firstId}/480`;
    expect(first.body.photos[0].variants.map((variant: { width: number }) => variant.width)).toEqual([480, 600]);
    await http.get(publicPath).expect(404);
    await http.get(privatePath).expect(401);
    const preview = await auth(http.get(privatePath)).expect(200)
      .expect("Content-Type", "image/webp").expect("Cache-Control", "no-store");
    const metadata = await sharp(preview.body).metadata();
    expect(metadata).toMatchObject({ width: 480, height: 640, format: "webp" });
    expect(metadata.exif).toBeUndefined();
    expect(metadata.orientation).toBeUndefined();

    const added = await auth(http.post(photos)).attach("photo", bytes, "test.jpg").expect(201);
    const secondId: string = added.body.photos[1].id;
    await auth(http.put(`${photos}/order`)).send({ photoIds: [firstId] }).expect(409, { code: "ORDER_CONFLICT" });
    await auth(http.put(`${photos}/order`)).send({ photoIds: [firstId, firstId] }).expect(400);
    const reordered = await auth(http.put(`${photos}/order`)).send({ photoIds: [secondId, firstId] }).expect(200);
    expect(reordered.body.photos[0].id).toBe(secondId);
    await auth(http.patch(kitten)).send({ published: true }).expect(200);
    await http.get(publicPath).expect(200).expect("Cache-Control", "public, max-age=0, must-revalidate");

    const promoted = await auth(http.delete(`${photos}/${secondId}`)).expect(200);
    expect(promoted.body.photos.map((photo: { id: string }) => photo.id)).toEqual([firstId]);
    expect(await readdir(directory)).toHaveLength(1);
    await auth(http.delete(`${photos}/${firstId}`)).expect(409, { code: "PHOTO_REQUIRED" });
    await auth(http.patch(kitten)).send({ published: false }).expect(200);
    await http.get(publicPath).expect(404);
    await auth(http.delete(kitten)).expect(204);
    expect(await readdir(directory)).toEqual([]);
    await auth(http.get(privatePath)).expect(404);
  } finally {
    await pool.end();
    await database.stop();
    await rm(directory, { recursive: true, force: true });
  }
}, 60_000);
