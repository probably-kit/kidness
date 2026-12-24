import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { locales, type Locale } from '../shared/src/locale.js';
import fi from '../web/src/content/fi.json' with { type: 'json' };
import en from '../web/src/content/en.json' with { type: 'json' };
import ru from '../web/src/content/ru.json' with { type: 'json' };
import type { LocaleContent } from '../shared/src/sections.js';
import { homeMap, splitMap } from './split-map.js';

const storedContent = { fi, en, ru };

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
  await Promise.all(locales.map(async (locale) => {
    const source = await readFile(resolve(directory, `about.${locale}.txt`), 'utf8');
    verifyMappedContent(locale, source, storedContent[locale] as LocaleContent);
  }));
}

const blockKinds = {
  H: 'heading',
  S: 'subheading',
  P: 'paragraph',
  I: 'numberedItem',
  L: 'listItem',
} as const;

export function verifyMappedContent(locale: Locale, source: string, stored: LocaleContent): void {
  const lines = source.split(/\r?\n/);
  const map = splitMap[locale];
  let previousLine = 0;
  const mappedLines = new Set<number>();

  function textFor(first: number, last: number): string {
    const wrapped = lines.slice(first - 1, last).join(' ');
    return locale === 'en'
      ? wrapped.replace(/&#39;|&quot;/g, (entity) => entity === '&#39;' ? "'" : '"')
      : wrapped;
  }

  for (const [sectionIndex, [id, ranges]] of map.entries()) {
    const section = stored.sections[sectionIndex];
    if (section?.id !== id) {
      throw new Error(`${locale}: expected section ${id} at position ${sectionIndex + 1}`);
    }

    let blockIndex = 0;
    for (const range of ranges.split(', ')) {
      const match = /^(?<kind>[HSPIL])(?<first>[1-9]\d*)(?:-(?<last>[1-9]\d*))?$/.exec(range);
      const kind = match?.groups?.kind as keyof typeof blockKinds | undefined;
      const first = Number(match?.groups?.first);
      const last = Number(match?.groups?.last ?? first);
      if (!kind || first <= previousLine || last < first || last > lines.length) {
        throw new Error(`${locale}: invalid or out-of-order range ${range} in ${id}`);
      }

      for (let line = first; line <= last; line++) {
        if (!lines[line - 1]?.trim()) {
          throw new Error(`${locale}: blank or missing line ${line} in ${id}`);
        }
        mappedLines.add(line);
      }
      previousLine = last;

      for (let start = first; start <= last; start = kind === 'L' ? start + 1 : last + 1) {
        const end = kind === 'L' ? start : last;
        const block = section.blocks[blockIndex++];
        if (block?.kind !== blockKinds[kind] || block.text !== textFor(start, end)) {
          throw new Error(`${locale}: ${id} block ${blockIndex} differs from source lines ${start}–${end}`);
        }
      }
    }
    if (section.blocks.length !== blockIndex) {
      throw new Error(`${locale}: ${id} has an extra block at position ${blockIndex + 1}`);
    }
  }

  if (stored.sections.length !== map.length) {
    throw new Error(`${locale}: unexpected section at position ${map.length + 1}`);
  }
  for (const [index, line] of lines.entries()) {
    if (line.trim() && !mappedLines.has(index + 1)) {
      throw new Error(`${locale}: source line ${index + 1} is outside the split map`);
    }
  }

  const excerpt = homeMap[locale];
  let expected = textFor(excerpt.first, excerpt.last);
  if ('end' in excerpt) {
    const end = expected.indexOf(excerpt.end);
    if (end < 0) throw new Error(`${locale}: home excerpt ending is missing`);
    expected = expected.slice(0, end + excerpt.end.length);
  }
  if (stored.homeIntro !== expected) {
    throw new Error(`${locale}: home excerpt differs from source lines ${excerpt.first}–${excerpt.last}`);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await verifyContent(process.argv[2]);
    process.stdout.write('Source content matches the baseline and stored passages.\n');
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
