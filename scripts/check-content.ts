import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { locales, type Locale } from '../shared/src/locale.js';

const baseline: Record<Locale, string> = {
  fi: '00a7767bcad689a70497799044a655d15e0e384e63dcf2d0a9be9cac53ed213e',
  en: '32629e7ff97de693e1115705447558ca07b42f085c78af8f221fca4ffe0538bf',
  ru: '5ad217b898c3600f1d141459a9023df42d361eb38da001de38170f83c333b0e6',
};

export const sourceDirectory = fileURLToPath(new URL('../content/', import.meta.url));

export async function verifyContent(directory = sourceDirectory): Promise<void> {
  const changed = await Promise.all(locales.map(async (locale) => {
    const filename = `about.${locale}.txt`;
    const bytes = await readFile(resolve(directory, filename));
    const hash = createHash('sha256').update(bytes).digest('hex');
    return hash === baseline[locale] ? [] : [filename];
  }));

  if (changed.flat().length > 0) {
    throw new Error(`Source content differs from the baseline: ${changed.flat().join(', ')}`);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await verifyContent(process.argv[2]);
    process.stdout.write('Source content matches the baseline.\n');
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
