import { notFound } from "next/navigation";
import { KfAdminMasterDetailWorkspace } from "@/components/kasifind/admin/kf-admin-master-detail-workspace";
import { KfAdminKasiVerifiedDetail } from "@/components/kasifind/admin/kf-admin-kasiverified-detail";
import { KfAdminKasiVerifiedQueue } from "@/components/kasifind/admin/kf-admin-kasiverified-queue";
import {
  getAdminKasiVerifiedApplicationDetail,
  loadAdminKasiVerifiedApplications,
  parseAdminKasiVerifiedListParams,
} from "@/lib/kasifind/admin-kasiverified-page-data";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminKasiVerifiedDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const listParams = parseAdminKasiVerifiedListParams(sp);

  const [data, application] = await Promise.all([
    loadAdminKasiVerifiedApplications(listParams),
    getAdminKasiVerifiedApplicationDetail(id),
  ]);

  if (!application) notFound();

  const backQuery =
    listParams.status !== "PENDING"
      ? `?status=${listParams.status}${listParams.page > 1 ? `&page=${listParams.page}` : ""}`
      : listParams.page > 1
        ? `?page=${listParams.page}`
        : "";

  return (
    <KfAdminMasterDetailWorkspace
      title="KasiVerified applications"
      description="Review provider applications and enable the badge when checks are complete."
      activeId={id}
      mobileBackHref={`/admin/kasiverified${backQuery}`}
      queue={
        <KfAdminKasiVerifiedQueue
          rows={data.rows}
          listParams={listParams}
          selectedId={id}
          total={data.total}
          page={data.page}
          pageSize={data.pageSize}
          pendingCount={data.pendingCount}
        />
      }
    >
      <KfAdminKasiVerifiedDetail application={application} />
    </KfAdminMasterDetailWorkspace>
  );
}