import { appendFile, cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { sourceDirectory, verifyContent } from '../scripts/check-content.js';

test('provided content matches its byte-for-byte baseline', async () => {
  await expect(verifyContent()).resolves.toBeUndefined();
});

test('rejects any changed source fixture', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'kidness-content-'));
  try {
    await cp(sourceDirectory, fixture, { recursive: true });
    await appendFile(join(fixture, 'about.fi.txt'), ' ');
    await expect(verifyContent(fixture)).rejects.toThrow('about.fi.txt');
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});
