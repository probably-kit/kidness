import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { expect, test } from 'vitest';
import { locales } from '@kidness/shared/locale';
import { adminTitles, metadataMessages } from '@kidness/shared/metadata';
import { createPool } from '../src/db.js';
import { createApp } from '../src/app.js';
import { migrate } from '../src/migrate.js';
import { startTestDatabase } from './postgres.js';

test('serves localized, escaped HTML metadata for published pages only', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'kidness-template-'));
  const database = await startTestDatabase();
  const pool = createPool(database.url);
  const base = 'https://kidness.test';
  try {
    await writeFile(join(directory, 'index.html'), '<!doctype html><html lang="fi"><head><title>KidNess</title></head><body></body></html>');
    await migrate(database.url);
    const insert = (name: string, published: boolean) => pool.query<{ id: string }>(
      `INSERT INTO kittens (name, sex, colour, birth_date, status, published)
       VALUES ($1, 'male', 'blue', '2025-01-01', 'available', $2) RETURNING id`,
      [name, published],
    );
    const name = '<script>& "$&"';
    const published = (await insert(name, true)).rows[0]?.id;
    const draft = (await insert('Private draft name', false)).rows[0]?.id;
    const app = request(createApp({ pool, origin: base, webDirectory: directory }));
    for (const locale of locales) {
      const about = await app.get(`/${locale}/about`).expect(200).expect('Content-Type', /html/);
      expect(about.text).toContain(`<html lang="${locale}"`);
      expect(about.text).toContain(`<title>${metadataMessages[locale].nav.about} — KidNess</title>`);
      expect(about.text).toContain(`name="description" content="${metadataMessages[locale].descriptions.about}"`);
      expect(about.text).toContain(`rel="canonical" href="${base}/${locale}/about"`);
      for (const alternate of [...locales, 'x-default']) {
        expect(about.text).toContain(`hreflang="${alternate}" href="${base}/${alternate === 'x-default' ? 'fi' : alternate}/about"`);
      }
      const detail = await app.get(`/${locale}/kittens/${published}`).expect(200);
      expect(detail.text).toContain('<title>&lt;script&gt;&amp; &quot;$&amp;&quot; — KidNess</title>');
      expect(detail.text).not.toContain(name);
      expect(detail.text).toContain(`hreflang="x-default" href="${base}/fi/kittens/${published}"`);
      for (const suffix of ['/missing', '/kittens/not-a-uuid', `/kittens/${draft}`]) {
        const missing = await app.get(`/${locale}${suffix}`).expect(404).expect('X-Robots-Tag', 'noindex');
        expect(missing.text).toContain(`<title>${metadataMessages[locale].notFound} — KidNess</title>`);
        expect(missing.text).not.toContain('Private draft name');
        expect(missing.text).not.toContain('rel="canonical"');
      }
    }
    await app.get('/api/unknown').expect(404, { code: 'NOT_FOUND' });
    const admin = await app.get('/admin/login').expect(200).expect('X-Robots-Tag', 'noindex').expect('Cache-Control', 'no-store');
    expect(admin.text).toContain('<html lang="ru"');
    expect(admin.text).toContain(`<title>${adminTitles.login} — KidNess</title>`);
    expect(admin.text).not.toContain('hreflang=');
  } finally {
    await pool.end();
    await database.stop();
    await rm(directory, { recursive: true, force: true });
  }
}, 60_000);



