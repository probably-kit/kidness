import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

async function availablePort(): Promise<number> {
  const socket = createServer();
  await new Promise<void>((resolve, reject) => {
    socket.once('error', reject);
    socket.listen(0, '127.0.0.1', resolve);
  });
  const address = socket.address();
  await new Promise<void>((resolve, reject) => {
    socket.close((error) => error ? reject(error) : resolve());
  });
  if (!address || typeof address === 'string') throw new Error('No PostgreSQL test port available');
  return address.port;
}

export async function startTestDatabase() {
  const port = await availablePort();
  const localDirectory = fileURLToPath(new URL('../../.local/', import.meta.url));
  await mkdir(localDirectory, { recursive: true });
  const directory = await mkdtemp(join(localDirectory, 'postgres-'));
  const password = randomBytes(24).toString('hex');
  const postgres = new EmbeddedPostgres({
    databaseDir: join(directory, 'db'),
    user: 'kidness',
    password,
    port,
    initdbFlags: ['--locale=C', '--encoding=UTF8'],
    postgresFlags: ['-h', '127.0.0.1'],
    onLog: () => {},
  });

  try {
    await postgres.initialise();
    await postgres.start();
  } catch (error) {
    await rm(directory, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
    throw error;
  }

  return {
    url: `postgresql://kidness:${password}@127.0.0.1:${port}/postgres`,
    client: () => postgres.getPgClient('postgres', '127.0.0.1'),
    async stop() {
      await postgres.stop();
      await rm(directory, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
    },
  };
}
