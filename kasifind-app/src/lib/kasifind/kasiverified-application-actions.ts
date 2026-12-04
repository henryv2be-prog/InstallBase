"use server";

import { revalidatePath } from "next/cache";
import { KfKasiVerifiedDocumentKind } from "@/generated/prisma/enums";
import {
  KASI_VERIFIED_MAX_SUPPORTING_DOCUMENTS,
  KASI_VERIFIED_REFERENCE_MAX,
  KASI_VERIFIED_REFERENCE_MIN,
} from "@/lib/kasifind/kasiverified-application-config";
import {
  getLatestKasiVerifiedApplicationForListing,
  normalizeOptionalUrl,
  normalizeReferencePhone,
  resolveKasiVerifiedHubState,
} from "@/lib/kasifind/kasiverified-application";
import {
  moveStagingToApplication,
  resolveKasiVerifiedStoragePath,
} from "@/lib/kasifind/kasiverified-private-storage";
import { getKasiFindPrisma, isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { requireKasiFindProvider } from "@/lib/kasifind/session";
import { safeRecordPlatformEvent } from "@/lib/kasifind/platform-events";
import fs from "fs/promises";

function dbGuard() {
  if (!isKasiFindDbConfigured()) {
    return { error: "KasiFind database is not configured (KASIFIND_DATABASE_URL)." };
  }
  return null;
}

type StagedDocPayload = {
  storageKey: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: "IDENTITY" | "SUPPORTING";
};

function parseStagedDocs(json: string | null): StagedDocPayload[] | { error: string } {
  if (!json?.trim()) return { error: "Missing upload data." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { error: "Invalid upload payload." };
  }
  if (!Array.isArray(parsed)) return { error: "Invalid upload payload." };
  const docs: StagedDocPayload[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== "object") return { error: "Invalid upload payload." };
    const o = item as Record<string, unknown>;
    if (
      typeof o.storageKey !== "string" ||
      typeof o.originalName !== "string" ||
      typeof o.mimeType !== "string" ||
      typeof o.sizeBytes !== "number" ||
      (o.kind !== "IDENTITY" && o.kind !== "SUPPORTING")
    ) {
      return { error: "Invalid upload payload." };
    }
    docs.push({
      storageKey: o.storageKey,
      originalName: o.originalName,
      mimeType: o.mimeType,
      sizeBytes: o.sizeBytes,
      kind: o.kind,
    });
  }
  return docs;
}

function assertStagingKeyOwnedByUser(storageKey: string, userId: string): boolean {
  const prefix = `staging/${userId}/`;
  return storageKey.replace(/\\/g, "/").startsWith(prefix);
}

export async function kfSubmitKasiVerifiedApplication(formData: FormData) {
  const guard = dbGuard();
  if (guard) return guard;
  const auth = await requireKasiFindProvider();
  if ("error" in auth) return auth;

  const kf = getKasiFindPrisma();
  const listing = await kf.kfProviderListing.findUnique({ where: { userId: auth.user.id } });
  if (!listing) return { error: "Create your listing before applying for KasiVerified." };

  const latest = await getLatestKasiVerifiedApplicationForListing(listing.id);
  const hub = resolveKasiVerifiedHubState(listing, latest);
  if (hub.kind === "verified") return { error: "Your listing is already KasiVerified." };
  if (hub.kind === "pending") return { error: "You already have a pending application." };

  const refs: { fullName: string; phone: string }[] = [];
  for (let i = 1; i <= KASI_VERIFIED_REFERENCE_MAX; i++) {
    const name = (formData.get(`refName${i}`) as string | null)?.trim() ?? "";
    const phone = (formData.get(`refPhone${i}`) as string | null)?.trim() ?? "";
    if (!name && !phone) continue;
    if (!name || !phone) {
      return { error: `Reference ${i}: enter both full name and contact number.` };
    }
    const normalizedPhone = normalizeReferencePhone(phone);
    if (!normalizedPhone) {
      return { error: `Reference ${i}: enter a valid contact telephone number.` };
    }
    refs.push({ fullName: name.slice(0, 120), phone: normalizedPhone });
  }

  if (refs.length < KASI_VERIFIED_REFERENCE_MIN) {
    return { error: `Add at least ${KASI_VERIFIED_REFERENCE_MIN} previous client references.` };
  }
  if (refs.length > KASI_VERIFIED_REFERENCE_MAX) {
    return { error: `At most ${KASI_VERIFIED_REFERENCE_MAX} references are allowed.` };
  }

  const socialFacebook = normalizeOptionalUrl(formData.get("socialFacebook") as string | null);
  const socialInstagram = normalizeOptionalUrl(formData.get("socialInstagram") as string | null);
  const socialWebsite = normalizeOptionalUrl(formData.get("socialWebsite") as string | null);
  const socialOther = normalizeOptionalUrl(formData.get("socialOther") as string | null);

  for (const [label, url] of [
    ["Facebook", formData.get("socialFacebook")],
    ["Instagram", formData.get("socialInstagram")],
    ["Website", formData.get("socialWebsite")],
    ["Other link", formData.get("socialOther")],
  ] as const) {
    const raw = (url as string | null)?.trim();
    if (raw && !normalizeOptionalUrl(raw)) {
      return { error: `${label}: enter a valid URL (https://…).` };
    }
  }

  const stagedParsed = parseStagedDocs(formData.get("stagedDocuments") as string | null);
  if ("error" in stagedParsed) return stagedParsed;

  const identityDocs = stagedParsed.filter((d) => d.kind === "IDENTITY");
  const supportingDocs = stagedParsed.filter((d) => d.kind === "SUPPORTING");
  if (identityDocs.length !== 1) {
    return { error: "Upload one identity document (PDF, JPG, or PNG)." };
  }
  if (supportingDocs.length > KASI_VERIFIED_MAX_SUPPORTING_DOCUMENTS) {
    return { error: `At most ${KASI_VERIFIED_MAX_SUPPORTING_DOCUMENTS} supporting documents.` };
  }

  for (const doc of stagedParsed) {
    if (!assertStagingKeyOwnedByUser(doc.storageKey, auth.user.id)) {
      return { error: "Invalid document upload." };
    }
    try {
      await fs.access(resolveKasiVerifiedStoragePath(doc.storageKey));
    } catch {
      return { error: "A document upload expired or is missing. Please upload again." };
    }
  }

  let applicationId: string;
  try {
    const created = await kf.$transaction(async (tx) => {
      const pending = await tx.kfKasiVerifiedApplication.findFirst({
        where: { listingId: listing.id, status: "PENDING" },
      });
      if (pending) throw new Error("PENDING_EXISTS");

      return tx.kfKasiVerifiedApplication.create({
        data: {
          listingId: listing.id,
          userId: auth.user.id,
          status: "PENDING",
          socialFacebook,
          socialInstagram,
          socialWebsite,
          socialOther,
          references: {
            create: refs.map((r, i) => ({
              fullName: r.fullName,
              phone: r.phone,
              sortOrder: i,
            })),
          },
        },
        select: { id: true },
      });
    });
    applicationId = created.id;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "PENDING_EXISTS") {
      return { error: "You already have a pending application." };
    }
    const code =
      typeof err === "object" && err && "code" in err ? String((err as { code?: string }).code) : "";
    if (code === "P2002") return { error: "You already have a pending application." };
    return { error: "Could not submit application. Try again." };
  }

  try {
    for (const doc of stagedParsed) {
      const finalKey = await moveStagingToApplication(
        doc.storageKey,
        applicationId!,
        doc.originalName
      );
      await kf.kfKasiVerifiedApplicationDocument.create({
        data: {
          applicationId: applicationId!,
          kind: doc.kind as KfKasiVerifiedDocumentKind,
          storageKey: finalKey,
          originalName: doc.originalName,
          mimeType: doc.mimeType,
          sizeBytes: doc.sizeBytes,
        },
      });
    }
  } catch {
    await kf.kfKasiVerifiedApplication.delete({ where: { id: applicationId! } }).catch(() => undefined);
    return { error: "Could not save documents. Try again." };
  }

  safeRecordPlatformEvent({
    eventType: "provider.kasiverified_application_submitted",
    entityType: "kasiverified_application",
    entityId: applicationId!,
    metadata: {
      listingId: listing.id,
      listingName: listing.displayName,
      applicationId: applicationId!,
    },
    idempotencyKey: `provider.kasiverified_application_submitted:${applicationId!}`,
  });

  revalidatePath("/account");
  revalidatePath("/account/insights");
  revalidatePath("/account/kasiverified");
  revalidatePath("/admin/kasiverified");

  return { success: true as const, applicationId: applicationId! };
}