import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import {
  LISTING_IMAGE_VARIANT_WIDTHS,
  listingImageVariantFilename,
} from "@/lib/kasifind/listing-image-variants";

const WEBP_QUALITY = 82;
/** ~16k × 16k — avoids sharp abort on huge uploads while supporting normal photos. */
const SHARP_MAX_INPUT_PIXELS = 268_402_689;

function openListingSource(sourcePath: string) {
  return sharp(sourcePath, {
    limitInputPixels: SHARP_MAX_INPUT_PIXELS,
    failOn: "none",
    animated: false,
  });
}

export type GenerateListingImageVariantsResult = {
  generated: string[];
  skipped: string[];
  errors: { variant: string; message: string }[];
};

/**
 * Create WebP derivatives beside the original file in the upload directory.
 * Safe to call on failure paths: does not remove the original.
 */
export type GenerateListingImageVariantsOptions = {
  /** When true, keep existing variant files and record them as skipped. */
  skipExisting?: boolean;
};

export async function generateListingImageVariants(
  uploadDir: string,
  originalFilename: string,
  options?: GenerateListingImageVariantsOptions
): Promise<GenerateListingImageVariantsResult> {
  const sourcePath = path.join(uploadDir, originalFilename);
  const generated: string[] = [];
  const skipped: string[] = [];
  const errors: { variant: string; message: string }[] = [];

  let metadata: sharp.Metadata;
  try {
    metadata = await openListingSource(sourcePath).metadata();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not read image";
    errors.push({ variant: originalFilename, message });
    return { generated, skipped, errors };
  }

  const naturalWidth = metadata.width ?? 0;

  for (const width of LISTING_IMAGE_VARIANT_WIDTHS) {
    const variantName = listingImageVariantFilename(originalFilename, width);
    const destPath = path.join(uploadDir, variantName);

    if (options?.skipExisting) {
      try {
        await fs.access(destPath);
        skipped.push(variantName);
        continue;
      } catch {
        /* create */
      }
    }

    // Always write w400 + w800 (w800 uses native width when smaller) so srcset never 404s.
    // Skip w1400 only when the source is not wider than the 800px tier.
    if (width === 1400 && naturalWidth > 0 && naturalWidth <= 800) {
      skipped.push(variantName);
      continue;
    }

    try {
      await openListingSource(sourcePath)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, effort: 4 })
        .toFile(destPath);
      generated.push(variantName);
    } catch (err) {
      await fs.unlink(destPath).catch(() => undefined);
      const message = err instanceof Error ? err.message : "Variant encode failed";
      errors.push({ variant: variantName, message });
    }
  }

  return { generated, skipped, errors };
}