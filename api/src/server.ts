import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createPool } from './db.js';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const pool = createPool();
const origin = process.env.SITE_ORIGIN ?? 'http://localhost:5173';
const app = createApp({ pool, origin });

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const server = app.listen(port, host, () => process.stdout.write(`KidNess API listening on port ${port}\n`));

function shutdown(): void {
  server.close(() => {
    void pool.end();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

