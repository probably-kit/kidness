import { appendFile, cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { sourceDirectory, verifyContent, verifyMappedContent } from '../scripts/check-content.js';
import en from '../web/src/content/en.json' with { type: 'json' };
import type { ContentBlock, LocaleContent } from '../shared/src/sections.js';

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

const fixture = await readFile(new URL('../content/about.en.txt', import.meta.url), 'utf8');

function englishCopy(): LocaleContent {
  return structuredClone(en) as LocaleContent;
}

test('rejects altered punctuation', () => {
  const copy = englishCopy();
  const sections = copy.sections.map((section) => section.id === 'about'
    ? { ...section, blocks: section.blocks.map((block, index) => index === 1
      ? { ...block, text: block.text + '.' } : block) }
    : section);
  expect(() => verifyMappedContent('en', fixture, { ...copy, sections })).toThrow(/en: about block 2/);
});

test.each([
  ['omitted', (blocks: readonly ContentBlock[]) => blocks.slice(0, -1)],
  ['duplicated', (blocks: readonly ContentBlock[]) => [...blocks, ...blocks]],
  ['reordered', (blocks: readonly ContentBlock[]) => [...blocks].reverse()],
] as const)('rejects %s source blocks', (_case, change) => {
  const copy = englishCopy();
  const sections = copy.sections.map((section) => section.id === 'ourKittens'
    ? { ...section, blocks: change(section.blocks) }
    : section);
  expect(() => verifyMappedContent('en', fixture, { ...copy, sections })).toThrow(/en: ourKittens/);
});

test('rejects an altered homepage excerpt', () => {
  const copy = englishCopy();
  expect(() => verifyMappedContent('en', fixture, { ...copy, homeIntro: copy.homeIntro + ' ' }))
    .toThrow(/en: home excerpt/);
});

test('decodes supported English entities once', () => {
  const lines = fixture.split(/\r?\n/);
  const position = lines.findIndex((line) => line.includes('&#39;'));
  const line = lines[position];
  if (!line) throw new Error('Missing fixture entity');
  const raw = line.replace('&#39;', '&quot;&#39;');
  lines[position] = raw;
  const copy = englishCopy();
  const visible = line.replace('&#39;', "'");
  const visibleWithQuote = raw.replace('&quot;&#39;', '"\'');
  const sections = copy.sections.map((section) => ({
    ...section,
    blocks: section.blocks.map((block) => ({ ...block, text: block.text.replace(visible, visibleWithQuote) })),
  }));
  expect(() => verifyMappedContent('en', lines.join('\n'), { ...copy, sections })).not.toThrow();
  expect(() => verifyMappedContent('en', lines.join('\n'), copy)).toThrow(/differs from source lines/);
});
