import "server-only";
import fs from "fs/promises";
import path from "path";
import { getUploadDir } from "@/lib/shared/uploads";
import {
  KASI_VERIFIED_MAX_FILE_BYTES,
} from "@/lib/kasifind/kasiverified-application-config";
import {
  isAllowedKasiVerifiedMime,
  sniffKasiVerifiedDocumentMime,
} from "@/lib/kasifind/kasiverified-document-mime";

const PRIVATE_ROOT = ".private/kasiverified";

export function getKasiVerifiedPrivateRoot(): string {
  return path.join(getUploadDir(), PRIVATE_ROOT);
}

export function kasiVerifiedStagingDir(userId: string): string {
  return path.join(getKasiVerifiedPrivateRoot(), "staging", userId);
}

export function kasiVerifiedApplicationDir(applicationId: string): string {
  return path.join(getKasiVerifiedPrivateRoot(), "applications", applicationId);
}

export function resolveKasiVerifiedStoragePath(storageKey: string): string {
  const normalized = storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..") || normalized.startsWith("/")) {
    throw new Error("Invalid storage key");
  }
  const root = path.resolve(getKasiVerifiedPrivateRoot());
  const abs = path.resolve(getKasiVerifiedPrivateRoot(), normalized);
  if (!abs.startsWith(root + path.sep) && abs !== root) {
    throw new Error("Invalid storage key");
  }
  return abs;
}

function safeOriginalName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "") || "document";
  return base.slice(0, 120);
}

export type StagedKasiVerifiedFile = {
  stagingId: string;
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

export async function saveKasiVerifiedStagingFile(
  userId: string,
  file: File
): Promise<{ ok: StagedKasiVerifiedFile } | { error: string }> {
  if (file.size > KASI_VERIFIED_MAX_FILE_BYTES) {
    return { error: "File must be 10MB or smaller." };
  }

  const buffer = await file.arrayBuffer();
  const sniffed = sniffKasiVerifiedDocumentMime(buffer);
  if (!sniffed || !isAllowedKasiVerifiedMime(sniffed)) {
    return { error: "Use PDF, JPG, or PNG only." };
  }

  const stagingId = crypto.randomUUID();
  const safeName = safeOriginalName(file.name);
  const storageKey = `staging/${userId}/${stagingId}-${safeName}`;
  const dir = kasiVerifiedStagingDir(userId);
  await fs.mkdir(dir, { recursive: true });
  const dest = resolveKasiVerifiedStoragePath(storageKey);
  await fs.writeFile(dest, Buffer.from(buffer));

  return {
    ok: {
      stagingId,
      storageKey,
      originalName: safeName,
      mimeType: sniffed,
      sizeBytes: file.size,
    },
  };
}

export async function moveStagingToApplication(
  stagingStorageKey: string,
  applicationId: string,
  originalName: string
): Promise<string> {
  const from = resolveKasiVerifiedStoragePath(stagingStorageKey);
  const filename = `${crypto.randomUUID().slice(0, 8)}-${safeOriginalName(originalName)}`;
  const storageKey = `applications/${applicationId}/${filename}`;
  const dest = resolveKasiVerifiedStoragePath(storageKey);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.rename(from, dest);
  return storageKey;
}

export async function deleteKasiVerifiedStorageKey(storageKey: string): Promise<void> {
  const abs = resolveKasiVerifiedStoragePath(storageKey);
  await fs.unlink(abs).catch(() => undefined);
}