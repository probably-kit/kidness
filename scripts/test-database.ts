import { startTestDatabase } from '../api/test/postgres.js';

const database = await startTestDatabase();
try {
  const client = database.client();
  try {
    await client.connect();
    const result = await client.query<{ healthy: number }>('SELECT 1 AS healthy');
    if (result.rows[0]?.healthy !== 1) throw new Error('PostgreSQL health query failed');
    process.stdout.write('PostgreSQL is healthy.\n');
  } finally {
    await client.end();
  }
} finally {
  await database.stop();
}
