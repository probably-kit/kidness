import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { argon2id, hash } from 'argon2';
import type { Pool } from 'pg';
import { createPool, inTransaction } from './db.js';

export async function provisionOwner(pool: Pool, login: string, password: string): Promise<void> {
  const name = login.trim();
  if (name.length < 1 || name.length > 100) throw new Error('Login must contain 1–100 characters.');
  if (password.length < 12 || password.length > 1024) throw new Error('Password must contain 12–1024 characters.');

  const passwordHash = await hash(password, { type: argon2id });
  await inTransaction(pool, async (client) => {
    await client.query(
      `INSERT INTO owner (id, login, password_hash) VALUES (1, $1, $2)
       ON CONFLICT (id) DO UPDATE SET login = excluded.login, password_hash = excluded.password_hash`,
      [name, passwordHash],
    );
    await client.query('DELETE FROM sessions WHERE owner_id = 1');
  });
}

async function run(): Promise<void> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Run the owner CLI in an interactive terminal.');
  const output = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const reader = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  reader.on('SIGINT', () => reader.close());
  try {
    process.stdout.write('Login: ');
    const login = await reader.question('');
    process.stdout.write('\nPassword: ');
    const password = await reader.question('');
    process.stdout.write('\nRepeat password: ');
    const repeated = await reader.question('');
    process.stdout.write('\n');
    if (password !== repeated) throw new Error('Passwords do not match.');
    const pool = createPool();
    try {
      await provisionOwner(pool, login, password);
      process.stdout.write('Owner credentials saved. Previous sessions cleared.\n');
    } finally {
      await pool.end();
    }
  } finally {
    reader.close();
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await run();
}
