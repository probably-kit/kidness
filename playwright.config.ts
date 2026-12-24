import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices, test as base } from "@playwright/test";
import { createApp } from "./api/src/app.js";
import { createPool } from "./api/src/db.js";
import { localPhotoStore } from "./api/src/photo-store.js";
import { startTestDatabase } from "./api/test/postgres.js";

interface TestSite {
  origin: string;
  login: string;
  password: string;
}

export const test = base.extend<object, { site: TestSite }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires an object pattern for dependencies.
  site: [async ({}, use) => {
    process.env.DOTENV_CONFIG_PATH = fileURLToPath(new URL("./.local/browser-test.env", import.meta.url));
    const [{ migrate }, { provisionOwner }] = await Promise.all([
      import("./api/src/migrate.js"),
      import("./api/src/owner.js"),
    ]);
    const directory = fileURLToPath(new URL("./.local/", import.meta.url));
    await mkdir(directory, { recursive: true });
    const uploads = await mkdtemp(join(directory, "browser-photos-"));
    const database = await startTestDatabase();
    const pool = createPool(database.url);
    const server = createServer();

    try {
      await migrate(database.url);
      const login = "acceptance-owner";
      const password = randomBytes(24).toString("base64url");
      await provisionOwner(pool, login, password);
      await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
      });
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Missing browser test port");
      const origin = `http://127.0.0.1:${address.port}`;
      const webDirectory = fileURLToPath(new URL("./web/dist/", import.meta.url));
      server.on("request", createApp({ pool, origin, photoStore: localPhotoStore(uploads), webDirectory }));
      await use({ origin, login, password });
    } finally {
      if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
      await pool.end();
      await database.stop();
      await rm(uploads, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
    }
  }, { scope: "worker", timeout: 60_000 }],
  baseURL: async ({ site }, use) => { await use(site.origin); },
});

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Edge"],
    channel: "msedge",
    trace: "off",
  },
});
