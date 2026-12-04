import type { KfKasiVerifiedApplicationStatus } from "@/generated/prisma/enums";

export type KasiVerifiedHubState =
  | { kind: "verified" }
  | { kind: "pending"; applicationId: string; submittedAt: Date }
  | { kind: "declined"; applicationId: string; reviewedAt: Date | null; declineNote: string | null }
  | { kind: "eligible" };

export function resolveKasiVerifiedHubState(
  listing: { kasiVerified: boolean },
  latestApplication: {
    id: string;
    status: KfKasiVerifiedApplicationStatus;
    submittedAt: Date;
    reviewedAt: Date | null;
    declineNote: string | null;
  } | null
): KasiVerifiedHubState {
  if (listing.kasiVerified) return { kind: "verified" };
  if (!latestApplication) return { kind: "eligible" };
  if (latestApplication.status === "PENDING") {
    return {
      kind: "pending",
      applicationId: latestApplication.id,
      submittedAt: latestApplication.submittedAt,
    };
  }
  if (latestApplication.status === "DECLINED") {
    return {
      kind: "declined",
      applicationId: latestApplication.id,
      reviewedAt: latestApplication.reviewedAt,
      declineNote: latestApplication.declineNote,
    };
  }
  return { kind: "eligible" };
}

export function normalizeOptionalUrl(value: string | null | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) {
    return null;
  }
  let href = raw;
  if (!/^https?:\/\//i.test(href)) {
    href = `https://${href}`;
  }
  try {
    const u = new URL(href);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function normalizeReferencePhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return null;
  return phone.trim();
}