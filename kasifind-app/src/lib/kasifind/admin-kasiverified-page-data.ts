import type { KfKasiVerifiedApplicationStatus } from "@/generated/prisma/enums";
import { getKasiFindPrisma } from "@/lib/kasifind/prisma";

const DEFAULT_PAGE_SIZE = 25;

export type AdminKasiVerifiedListParams = {
  status: KfKasiVerifiedApplicationStatus | "ALL";
  page: number;
};

export function parseAdminKasiVerifiedListParams(
  sp: Record<string, string | string[] | undefined>
): AdminKasiVerifiedListParams {
  const rawStatus = typeof sp.status === "string" ? sp.status : "PENDING";
  const status: KfKasiVerifiedApplicationStatus | "ALL" =
    rawStatus === "APPROVED" || rawStatus === "DECLINED" || rawStatus === "ALL"
      ? rawStatus
      : "PENDING";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : "1") || 1);
  return { status, page };
}

export async function loadAdminKasiVerifiedApplications(params: AdminKasiVerifiedListParams) {
  const kf = getKasiFindPrisma();
  const where =
    params.status === "ALL"
      ? {}
      : { status: params.status as KfKasiVerifiedApplicationStatus };

  const [total, rows] = await Promise.all([
    kf.kfKasiVerifiedApplication.count({ where }),
    kf.kfKasiVerifiedApplication.findMany({
      where,
      orderBy: [{ status: "asc" }, { submittedAt: "desc" }],
      skip: (params.page - 1) * DEFAULT_PAGE_SIZE,
      take: DEFAULT_PAGE_SIZE,
      select: {
        id: true,
        status: true,
        submittedAt: true,
        reviewedAt: true,
        listing: { select: { id: true, displayName: true } },
        user: { select: { id: true, email: true, name: true } },
      },
    }),
  ]);

  const pendingCount = await kf.kfKasiVerifiedApplication.count({ where: { status: "PENDING" } });

  return {
    rows,
    total,
    page: params.page,
    pageSize: DEFAULT_PAGE_SIZE,
    pendingCount,
  };
}

export async function getAdminKasiVerifiedApplicationDetail(applicationId: string) {
  const kf = getKasiFindPrisma();
  return kf.kfKasiVerifiedApplication.findUnique({
    where: { id: applicationId },
    include: {
      listing: {
        select: {
          id: true,
          displayName: true,
          kasiVerified: true,
          status: true,
          moderationStatus: true,
        },
      },
      user: { select: { id: true, email: true, name: true } },
      references: { orderBy: { sortOrder: "asc" } },
      documents: { orderBy: { uploadedAt: "asc" } },
      reviewer: { select: { id: true, name: true, email: true } },
    },
  });
}