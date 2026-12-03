import { resolveListingImageSrc } from "@/lib/kasifind/resolve-listing-image-src";

const MAX_SHARE_IMAGE_BYTES = 5 * 1024 * 1024;

export function pickListingShareImageUrl(
  photos: readonly string[],
  profileImageUrl: string | null | undefined
): string | null {
  const cover = photos[0]?.trim();
  if (cover) return cover;
  const profile = profileImageUrl?.trim();
  return profile || null;
}

/** Fetch cover/profile image for Web Share `files` (same-origin / reachable URLs only). */
export async function fetchListingShareImageFile(
  imageSrc: string,
  displayName: string
): Promise<File | null> {
  const resolved = resolveListingImageSrc(imageSrc.trim());
  if (!resolved) return null;

  try {
    const response = await fetch(resolved, {
      credentials: "same-origin",
      cache: "force-cache",
    });
    if (!response.ok) return null;

    const blob = await response.blob();
    if (!blob.type.startsWith("image/") || blob.size === 0 || blob.size > MAX_SHARE_IMAGE_BYTES) {
      return null;
    }

    const ext =
      blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
    const safeBase =
      displayName
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .slice(0, 36) || "listing";

    return new File([blob], `kasifind-${safeBase}.${ext}`, { type: blob.type });
  } catch {
    return null;
  }
}