import Link from "next/link";
import { KfAdminMasterDetailWorkspace } from "@/components/kasifind/admin/kf-admin-master-detail-workspace";
import { KfAdminKasiVerifiedQueue } from "@/components/kasifind/admin/kf-admin-kasiverified-queue";
import {
  loadAdminKasiVerifiedApplications,
  parseAdminKasiVerifiedListParams,
} from "@/lib/kasifind/admin-kasiverified-page-data";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminKasiVerifiedPage({ searchParams }: Props) {
  const sp = await searchParams;
  const listParams = parseAdminKasiVerifiedListParams(sp);
  const data = await loadAdminKasiVerifiedApplications(listParams);
  const first = data.rows[0];

  return (
    <KfAdminMasterDetailWorkspace
      title="KasiVerified applications"
      description="Review provider identity, references and supporting documents. Approval enables the existing badge — it does not replace manual listing controls."
      activeId={null}
      queue={
        <KfAdminKasiVerifiedQueue
          rows={data.rows}
          listParams={listParams}
          selectedId={null}
          total={data.total}
          page={data.page}
          pageSize={data.pageSize}
          pendingCount={data.pendingCount}
        />
      }
    >
      <div className="kf-admin-master-detail-placeholder">
        <p className="kf-admin-master-detail-placeholder__title">Select an application</p>
        <p className="kf-admin-master-detail-placeholder__body">
          Open a pending application to verify references and documents, then approve or decline.
        </p>
        {first ? (
          <Link href={`/admin/kasiverified/${first.id}`} className="kf-btn kf-btn-primary text-sm">
            Open {first.status === "PENDING" ? "next pending" : "first in list"}
          </Link>
        ) : null}
      </div>
    </KfAdminMasterDetailWorkspace>
  );
}