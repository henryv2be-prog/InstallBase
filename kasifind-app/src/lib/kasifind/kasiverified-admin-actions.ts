"use server";

import { revalidatePath } from "next/cache";
import { getKasiFindPrisma, isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { requireKasiFindAdmin } from "@/lib/kasifind/session";
import { safeRecordPlatformEvent } from "@/lib/kasifind/platform-events";

function dbGuard() {
  if (!isKasiFindDbConfigured()) {
    return { error: "KasiFind database is not configured (KASIFIND_DATABASE_URL)." };
  }
  return null;
}

async function audit(adminId: string, action: string, targetId: string | null, detail?: string) {
  const kf = getKasiFindPrisma();
  await kf.kfAdminAudit.create({
    data: { adminId, action, targetId, detail: detail ?? null },
  });
}

export async function kfAdminDecideKasiVerifiedApplication(formData: FormData) {
  const guard = dbGuard();
  if (guard) return guard;
  const auth = await requireKasiFindAdmin();
  if ("error" in auth) return auth;

  const applicationId = (formData.get("applicationId") as string | null)?.trim();
  const decision = (formData.get("decision") as string | null)?.trim();
  const declineNote = (formData.get("declineNote") as string | null)?.trim() || null;

  if (!applicationId) return { error: "Application id required." };
  if (decision !== "APPROVED" && decision !== "DECLINED") {
    return { error: "Invalid decision." };
  }

  const kf = getKasiFindPrisma();
  const application = await kf.kfKasiVerifiedApplication.findUnique({
    where: { id: applicationId },
    include: { listing: { select: { id: true, displayName: true } } },
  });
  if (!application) return { error: "Application not found." };
  if (application.status !== "PENDING") {
    return { error: "This application was already reviewed." };
  }

  const now = new Date();

  if (decision === "APPROVED") {
    await kf.$transaction([
      kf.kfKasiVerifiedApplication.update({
        where: { id: applicationId },
        data: {
          status: "APPROVED",
          reviewedAt: now,
          reviewedByAdminId: auth.user.id,
          declineNote: null,
        },
      }),
      kf.kfProviderListing.update({
        where: { id: application.listingId },
        data: { kasiVerified: true },
      }),
    ]);
    await audit(auth.user.id, "kasiverified.application_approved", applicationId);
    await audit(auth.user.id, "listing.kasi_verified", application.listingId);
  } else {
    await kf.kfKasiVerifiedApplication.update({
      where: { id: applicationId },
      data: {
        status: "DECLINED",
        reviewedAt: now,
        reviewedByAdminId: auth.user.id,
        declineNote: declineNote?.slice(0, 2000) ?? null,
      },
    });
    await audit(auth.user.id, "kasiverified.application_declined", applicationId);
  }

  safeRecordPlatformEvent({
    eventType:
      decision === "APPROVED"
        ? "admin.kasiverified_application_approved"
        : "admin.kasiverified_application_declined",
    entityType: "kasiverified_application",
    entityId: applicationId,
    metadata: {
      listingId: application.listingId,
      listingName: application.listing.displayName,
    },
  });

  revalidatePath("/admin/kasiverified");
  revalidatePath(`/admin/kasiverified/${applicationId}`);
  revalidatePath("/admin/listings");
  revalidatePath(`/admin/listings/${application.listingId}`);
  revalidatePath(`/providers/${application.listingId}`);
  revalidatePath("/account/insights");
  revalidatePath("/account/kasiverified");
  revalidatePath("/");

  return { success: true as const };
}

export async function kfAdminDecideKasiVerifiedApplicationAction(formData: FormData): Promise<void> {
  await kfAdminDecideKasiVerifiedApplication(formData);
}