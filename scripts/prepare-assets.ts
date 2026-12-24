import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const source = new URL("../assets/", import.meta.url);
const destination = new URL("../web/public/images/", import.meta.url);

const assets = [
  {
    input: "meidän valmistuneet/meidän valmistuneet/Liter B/KidNess Basilio4.jpg",
    output: "hero.webp",
    width: 900,
    height: 1125,
  },
  {
    input: "IMG_20261008_102918.jpg",
    output: "about.webp",
    width: 480,
    height: 600,
  },
];

await mkdir(destination, { recursive: true });

async function prepareLogo() {
  const { data, info } = await sharp(fileURLToPath(new URL("logo.jpg", source)))
    .toColourspace("srgb")
    .resize(480)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let pixel = 0; pixel < info.width * info.height; pixel++) {
    const sourceIndex = pixel * 3;
    const targetIndex = pixel * 4;
    const intensity = Math.max(data[sourceIndex]!, data[sourceIndex + 1]!, data[sourceIndex + 2]!);
    rgba[targetIndex] = 106;
    rgba[targetIndex + 1] = 76;
    rgba[targetIndex + 2] = 62;
    rgba[targetIndex + 3] = Math.min(255, Math.max(0, (intensity - 12) * 2.3));
  }

  await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ background: "#6a4c3e00", threshold: 22 })
    .resize({ width: 192 })
    .webp({ lossless: true })
    .toFile(fileURLToPath(new URL("logo.webp", destination)));
}

await Promise.all([
  prepareLogo(),
  ...assets.map(({ input, output, width, height }) =>
    sharp(fileURLToPath(new URL(input, source)))
      .autoOrient()
      .resize({ width, height, fit: "cover", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(fileURLToPath(new URL(output, destination))),
  ),
]);
