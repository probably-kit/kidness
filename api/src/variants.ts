import sharp from "sharp";
import { ApiError } from "./errors.js";
import type { PhotoBytes } from "./photo-store.js";

export const photoLimit = 12 * 1024 * 1024;
const maxPixels = 50_000_000;
const targetWidths = [480, 960, 1600];

export interface ProcessedVariant extends PhotoBytes {
  height: number;
}

export async function photoVariants(bytes: Buffer): Promise<ProcessedVariant[]> {
  if (bytes.length > photoLimit) throw new ApiError(413, "TOO_LARGE");

  try {
    const source = sharp(bytes, { limitInputPixels: maxPixels, failOn: "warning" });
    const metadata = await source.metadata();
    const { width, height } = metadata.autoOrient;
    if (
      !["jpeg", "png", "webp"].includes(metadata.format ?? "")
      || (metadata.pages ?? 1) !== 1
      || !width || !height || width * height > maxPixels
    ) {
      throw new ApiError(415, "INVALID_IMAGE");
    }

    const widths = [...new Set(targetWidths.map((target) => Math.min(target, width)))];
    const variants: ProcessedVariant[] = [];
    for (const target of widths) {
      const { data, info } = await source.clone()
        .autoOrient().resize({ width: target, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true });
      variants.push({ bytes: data, width: info.width, height: info.height });
    }
    return variants;
  } catch {
    throw new ApiError(415, "INVALID_IMAGE");
  }
}
