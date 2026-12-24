import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { defaultLocale, locales } from "../shared/src/locale.js";
import {
  missingMetadata, pagePaths, publicMetadata, renderMetadata, type Page,
} from "../shared/src/metadata.js";

const previewUrl = new URL("https://probably-kit.github.io/kidness/");
const webRoot = fileURLToPath(new URL("../web/", import.meta.url));
const outDir = fileURLToPath(new URL("../.local/pages/", import.meta.url));

process.env.VITE_PAGES = "true";
await build({ root: webRoot, base: previewUrl.pathname, build: { outDir, emptyOutDir: true } });

const indexPath = join(outDir, "index.html");
const template = await readFile(indexPath, "utf8");

await Promise.all([
  writeFile(indexPath, renderMetadata(template, publicMetadata(defaultLocale, "home", previewUrl, { preview: true }), previewUrl)),
  writeFile(join(outDir, "404.html"), renderMetadata(template, missingMetadata(defaultLocale), previewUrl)),
  writeFile(join(outDir, ".nojekyll"), ""),
]);

for (const locale of locales) {
  for (const page of Object.keys(pagePaths) as Page[]) {
    const directory = join(outDir, locale, pagePaths[page]);
    const metadata = publicMetadata(locale, page, previewUrl, { preview: true });
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, "index.html"), renderMetadata(template, metadata, previewUrl));
  }
}
