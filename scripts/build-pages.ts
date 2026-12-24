import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { defaultLocale, locales, type Locale } from "../shared/src/locale.js";
import { brandedTitle, type PublicDictionaries } from "../shared/src/messages.js";
import { en } from "../web/src/i18n/en.js";
import { fi } from "../web/src/i18n/fi.js";
import { ru } from "../web/src/i18n/ru.js";

const base = "/kidness/";
const previewUrl = new URL("https://probably-kit.github.io/kidness/");
const webRoot = fileURLToPath(new URL("../web/", import.meta.url));
const outDir = fileURLToPath(new URL("../.local/pages/", import.meta.url));
const dictionaries = { en, fi, ru } satisfies PublicDictionaries;

const pages = {
  home: "",
  about: "about/",
  kittens: "kittens/",
  breed: "breed/",
  whyUs: "why-us/",
  contact: "contact/",
} as const;
type Page = keyof typeof pages;

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function pageUrl(locale: Locale, page: Page): string {
  return new URL(`${locale}/${pages[page]}`, previewUrl).href;
}

function render(template: string, locale: Locale, page?: Page): string {
  const messages = dictionaries[locale];
  const title = page === "home"
    ? messages.homeTitle
    : brandedTitle(page ? messages.nav[page] : messages.request.notFound);
  const tags = [`<title>${escapeHtml(title)}</title>`, '<meta name="robots" content="noindex">'];

  if (page) {
    tags.push(`<meta name="description" content="${escapeHtml(messages.descriptions[page])}">`);
    tags.push(`<link rel="canonical" href="${escapeHtml(pageUrl(locale, page))}">`);
    for (const alternate of [...locales, "x-default"] as const) {
      const language = alternate === "x-default" ? defaultLocale : alternate;
      tags.push(`<link rel="alternate" hreflang="${alternate}" href="${escapeHtml(pageUrl(language, page))}">`);
    }
  }

  return template
    .replace(/<html lang="[^"]+">/, `<html lang="${locale}">`)
    .replace(/<title>[^<]*<\/title>/, () => tags.join("\n    "));
}

process.env.VITE_PAGES = "true";
await build({ root: webRoot, base, build: { outDir, emptyOutDir: true } });

const indexPath = join(outDir, "index.html");
const template = await readFile(indexPath, "utf8");

await Promise.all([
  writeFile(indexPath, render(template, defaultLocale, "home")),
  writeFile(join(outDir, "404.html"), render(template, defaultLocale)),
  writeFile(join(outDir, ".nojekyll"), ""),
]);

for (const locale of locales) {
  for (const page of Object.keys(pages) as Page[]) {
    const directory = join(outDir, locale, pages[page]);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "index.html"), render(template, locale, page));
  }
}
