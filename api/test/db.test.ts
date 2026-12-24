import { expect, test } from 'vitest';
import { createPool, inTransaction } from '../src/db.js';
import { migrate } from '../src/migrate.js';
import { startTestDatabase } from './postgres.js';

test('migrates an empty PostgreSQL database, enforces constraints, and rolls back', async () => {
  const database = await startTestDatabase();
  const pool = createPool(database.url);
  try {
    expect(await migrate(database.url)).toHaveLength(1);
    expect(await migrate(database.url)).toHaveLength(0);

    const addKitten = (name = 'Misu', sex = 'female', colour = 'blue', birthDate = '2024-01-01', status = 'available') =>
      pool.query<{ id: string; published: boolean }>(
        'INSERT INTO kittens (name, sex, colour, birth_date, status) VALUES ($1, $2, $3, $4, $5) RETURNING id, published',
        [name, sex, colour, birthDate, status],
      );

    await expect(addKitten('')).rejects.toMatchObject({ code: '23514' });
    await expect(addKitten('Misu', 'unknown')).rejects.toMatchObject({ code: '23514' });
    await expect(addKitten('Misu', 'female', 'unknown')).rejects.toMatchObject({ code: '23514' });
    await expect(addKitten('Misu', 'female', 'blue', '2999-01-01')).rejects.toMatchObject({ code: '23514' });
    await expect(addKitten('Misu', 'female', 'blue', '2024-01-01', 'unknown')).rejects.toMatchObject({ code: '23514' });
    const kitten = (await addKitten()).rows[0];
    expect(kitten?.published).toBe(false);

    await pool.query("INSERT INTO owner (login, password_hash) VALUES ('owner', 'test-hash')");
    await expect(pool.query("INSERT INTO owner (id, login, password_hash) VALUES (2, 'other', 'test-hash')"))
      .rejects.toMatchObject({ code: '23514' });
    await pool.query("INSERT INTO sessions VALUES ('anonymous', NULL, 'csrf', now())");
    await expect(pool.query("INSERT INTO sessions VALUES ('invalid', 2, 'csrf', now())"))
      .rejects.toMatchObject({ code: '23503' });

    const addPhoto = (key: string, position: number, width = 480) =>
      pool.query(
        'INSERT INTO photos (kitten_id, storage_key, position, width, height, variants) VALUES ($1, $2, $3, $4, 320, $5)',
        [kitten?.id, key, position, width, JSON.stringify([{ width: 480, height: 320, key: key + '/480' }])],
      );
    await addPhoto('cover', 0);
    await addPhoto('next', 1);
    await expect(addPhoto('duplicate-position', 0)).rejects.toMatchObject({ code: '23505' });
    await expect(addPhoto('cover', 2)).rejects.toMatchObject({ code: '23505' });
    await expect(addPhoto('negative-position', -1)).rejects.toMatchObject({ code: '23514' });
    await expect(addPhoto('zero-width', 2, 0)).rejects.toMatchObject({ code: '23514' });
    await inTransaction(pool, async (client) => {
      await client.query('SET CONSTRAINTS photos_kitten_position DEFERRED');
      await client.query('UPDATE photos SET position = 1 - position WHERE kitten_id = $1', [kitten?.id]);
    });
    const cover = await pool.query("SELECT storage_key FROM photos WHERE position = 0");
    expect(cover.rows).toEqual([{ storage_key: 'next' }]);
    await pool.query('DELETE FROM kittens WHERE id = $1', [kitten?.id]);
    expect((await pool.query('SELECT id FROM photos')).rows).toEqual([]);

    expect(await migrate(database.url, 'down')).toHaveLength(1);
    expect(await migrate(database.url, 'down')).toHaveLength(0);
    const tables = await pool.query(`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public' AND tablename IN ('owner', 'sessions', 'kittens', 'photos')
    `);
    expect(tables.rows).toEqual([]);
  } finally {
    await pool.end();
    await database.stop();
  }
}, 60_000);
