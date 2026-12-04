/** Maximum supporting documents per application. */
export const KASI_VERIFIED_MAX_SUPPORTING_DOCUMENTS = 5;

/** Per-file limit for verification uploads (PDF/images). */
export const KASI_VERIFIED_MAX_FILE_BYTES = 10 * 1024 * 1024;

export const KASI_VERIFIED_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export type KasiVerifiedAllowedMime = (typeof KASI_VERIFIED_ALLOWED_MIME_TYPES)[number];

export const KASI_VERIFIED_REFERENCE_MIN = 2;
export const KASI_VERIFIED_REFERENCE_MAX = 3;