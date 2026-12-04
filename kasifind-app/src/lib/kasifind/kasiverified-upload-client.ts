"use client";

import { KASI_VERIFIED_MAX_FILE_BYTES } from "@/lib/kasifind/kasiverified-application-config";

export type KasiVerifiedStagedUpload = {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: "IDENTITY" | "SUPPORTING";
};

const ALLOWED_ACCEPT = "application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png";

export function kasiVerifiedFileAccept(): string {
  return ALLOWED_ACCEPT;
}

export function validateKasiVerifiedClientFile(file: File): string | null {
  const allowed =
    file.type === "application/pdf" ||
    file.type === "image/jpeg" ||
    file.type === "image/png" ||
    /\.(pdf|jpe?g|png)$/i.test(file.name);
  if (!allowed) return "Use PDF, JPG, or PNG.";
  if (file.size > KASI_VERIFIED_MAX_FILE_BYTES) return "File must be 10MB or smaller.";
  return null;
}

export function uploadKasiVerifiedDocument(
  file: File,
  kind: "IDENTITY" | "SUPPORTING",
  onProgress?: (pct: number) => void
): Promise<KasiVerifiedStagedUpload> {
  const clientErr = validateKasiVerifiedClientFile(file);
  if (clientErr) return Promise.reject(new Error(clientErr));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.set("file", file);
    formData.set("kind", kind);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as { error?: string } & KasiVerifiedStagedUpload;
        if (xhr.status < 200 || xhr.status >= 300 || body.error) {
          reject(new Error(body.error ?? "Upload failed"));
          return;
        }
        resolve({
          storageKey: body.storageKey,
          originalName: body.originalName,
          mimeType: body.mimeType,
          sizeBytes: body.sizeBytes,
          kind: body.kind,
        });
      } catch {
        reject(new Error("Upload failed"));
      }
    };

    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.open("POST", "/api/kasiverified/upload");
    xhr.send(formData);
  });
}