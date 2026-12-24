import 'dotenv/config';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runner } from 'node-pg-migrate';

export async function migrate(databaseUrl: string, direction: 'up' | 'down' = 'up'): Promise<string[]> {
  const applied = await runner({
    databaseUrl,
    direction,
    count: direction === 'down' ? 1 : Infinity,
    dir: fileURLToPath(new URL('../migrations/', import.meta.url)),
    migrationsTable: 'pgmigrations',
    log: () => {},
  });
  return applied.map((migration) => migration.name);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required');
  await migrate(connectionString);
  process.stdout.write('Database migrations applied.\n');
}

