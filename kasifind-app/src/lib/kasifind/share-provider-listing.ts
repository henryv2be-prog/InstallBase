import {
  fetchListingShareImageFile,
  pickListingShareImageUrl,
} from "@/lib/kasifind/listing-share-image";

export { pickListingShareImageUrl };

export function listingPublicPath(listingId: string): string {
  return `/providers/${listingId}`;
}

export function listingPublicUrl(listingId: string, origin: string): string {
  const base = origin.replace(/\/$/, "");
  return `${base}${listingPublicPath(listingId)}`;
}

export type ListingShareAudience = "provider" | "customer";

export function buildListingShareMessage(
  displayName: string,
  audience: ListingShareAudience = "customer"
): string {
  const name = displayName.trim() || (audience === "provider" ? "my business" : "this listing");
  if (audience === "provider") {
    return `Hi — find ${name} on KasiFind (local services near you):`;
  }
  return `Check out ${name} on KasiFind (local services near you):`;
}

/** Clipboard / paste targets: one block with a single link line */
export function buildListingShareText(
  displayName: string,
  publicUrl: string,
  audience: ListingShareAudience = "customer"
): string {
  return `${buildListingShareMessage(displayName, audience)}\n${publicUrl}`;
}

export type ShareProviderListingResult =
  | { mode: "native_share"; imageAttached: boolean }
  | { mode: "clipboard" }
  | { mode: "cancelled" };

function shareTitle(displayName: string): string {
  return displayName.trim() || "KasiFind listing";
}

async function tryNativeShare(
  shareMessage: string,
  url: string,
  displayName: string,
  file: File | null
): Promise<"shared" | "cancelled" | "unsupported"> {
  if (typeof navigator === "undefined" || !navigator.share) {
    return "unsupported";
  }

  if (file) {
    const textWithLink = `${shareMessage}\n${url}`;
    const withImage: ShareData = {
      title: shareTitle(displayName),
      text: textWithLink,
      files: [file],
    };
    const canAttach =
      typeof navigator.canShare !== "function" || navigator.canShare(withImage);
    if (canAttach) {
      try {
        await navigator.share(withImage);
        return "shared";
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return "cancelled";
        }
      }
    }
  }

  try {
    /* Separate `url` field — do not repeat link inside `text` (WhatsApp duplicates otherwise). */
    await navigator.share({
      title: shareTitle(displayName),
      text: shareMessage,
      url,
    });
    return "shared";
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return "cancelled";
    }
    return "unsupported";
  }
}

export async function shareProviderListing(input: {
  listingId: string;
  displayName: string;
  origin: string;
  audience?: ListingShareAudience;
  /** Cover photo, else profile — attached on supported mobile share targets. */
  shareImageUrl?: string | null;
}): Promise<ShareProviderListingResult> {
  const audience = input.audience ?? "provider";
  const url = listingPublicUrl(input.listingId, input.origin);
  const text = buildListingShareText(input.displayName, url, audience);
  const shareMessage = buildListingShareMessage(input.displayName, audience);

  const file = input.shareImageUrl
    ? await fetchListingShareImageFile(input.shareImageUrl, input.displayName)
    : null;

  const native = await tryNativeShare(shareMessage, url, input.displayName, file);
  if (native === "shared") {
    return { mode: "native_share", imageAttached: Boolean(file) };
  }
  if (native === "cancelled") {
    return { mode: "cancelled" };
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return { mode: "clipboard" };
  }

  const fallback = document.createElement("textarea");
  fallback.value = text;
  fallback.setAttribute("readonly", "");
  fallback.style.position = "fixed";
  fallback.style.left = "-9999px";
  document.body.appendChild(fallback);
  fallback.select();
  document.execCommand("copy");
  document.body.removeChild(fallback);
  return { mode: "clipboard" };
}