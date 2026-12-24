import 'dotenv/config';
import { createApp } from './app.js';
import { createPool } from './db.js';

const pool = createPool();
const origin = process.env.SITE_ORIGIN ?? 'http://localhost:5173';
const app = createApp({ pool, origin });

const port = Number(process.env.PORT ?? 3000);
const server = app.listen(port, () => process.stdout.write(`KidNess API listening on port ${port}\n`));

function shutdown(): void {
  server.close(() => {
    void pool.end();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
