import type { KasiVerifiedAllowedMime } from "@/lib/kasifind/kasiverified-application-config";

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46]); // %PDF
const JPEG = new Uint8Array([0xff, 0xd8, 0xff]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function startsWith(buf: Uint8Array, prefix: Uint8Array): boolean {
  if (buf.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (buf[i] !== prefix[i]) return false;
  }
  return true;
}

/** Sniff allowed MIME from file header (not from client-declared type). */
export function sniffKasiVerifiedDocumentMime(buffer: ArrayBuffer): KasiVerifiedAllowedMime | null {
  const buf = new Uint8Array(buffer);
  if (startsWith(buf, PDF)) return "application/pdf";
  if (startsWith(buf, JPEG)) return "image/jpeg";
  if (startsWith(buf, PNG)) return "image/png";
  return null;
}

export function isAllowedKasiVerifiedMime(mime: string): mime is KasiVerifiedAllowedMime {
  return mime === "application/pdf" || mime === "image/jpeg" || mime === "image/png";
}