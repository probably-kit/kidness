import 'dotenv/config';
import { access, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const directory = fileURLToPath(new URL('../.local/postgres/', import.meta.url));
const user = process.env.POSTGRES_USER || 'kidness';
const password = process.env.POSTGRES_PASSWORD;
const name = process.env.POSTGRES_DB || 'kidness';
const port = Number(process.env.POSTGRES_PORT || 5432);
if (!password) throw new Error('Set POSTGRES_PASSWORD in .env');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid POSTGRES_PORT');

await mkdir(directory, { recursive: true });
const postgres = new EmbeddedPostgres({
  databaseDir: directory,
  user,
  password,
  port,
  initdbFlags: ['--locale=C', '--encoding=UTF8'],
  postgresFlags: ['-h', '127.0.0.1'],
});
const initialized = await access(join(directory, 'PG_VERSION')).then(() => true, () => false);
if (!initialized) await postgres.initialise();
await postgres.start();

try {
  const client = postgres.getPgClient('postgres', '127.0.0.1');
  try {
    await client.connect();
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (existing.rowCount === 0) await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
  } finally {
    await client.end();
  }
  process.stdout.write(`Local PostgreSQL is available on port ${port}. Press Ctrl+C to stop.\n`);
} catch (error) {
  await postgres.stop();
  throw error;
}
