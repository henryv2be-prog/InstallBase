import { getKasiFindPrisma } from "@/lib/kasifind/prisma";

export type { KasiVerifiedHubState } from "@/lib/kasifind/kasiverified-application-rules";
export {
  normalizeOptionalUrl,
  normalizeReferencePhone,
  resolveKasiVerifiedHubState,
} from "@/lib/kasifind/kasiverified-application-rules";

export async function getLatestKasiVerifiedApplicationForListing(listingId: string) {
  const kf = getKasiFindPrisma();
  return kf.kfKasiVerifiedApplication.findFirst({
    where: { listingId },
    orderBy: { submittedAt: "desc" },
    select: {
      id: true,
      status: true,
      submittedAt: true,
      reviewedAt: true,
      declineNote: true,
    },
  });
}