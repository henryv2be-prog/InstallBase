import Link from "next/link";
import { requireAdminPage } from "@/lib/kasifind/admin-guard";
import { getAdminMobileVerificationData } from "@/lib/kasifind/admin-mobile-dashboard";
import {
  KfMobileDashEmpty,
  KfMobileDashMetric,
  KfMobileDashSection,
} from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";
import { formatKfDateTime } from "@/lib/kasifind/format-datetime";

export const dynamic = "force-dynamic";

export const metadata = { title: "Verification · Mobile admin" };

const n = (v: number) => new Intl.NumberFormat("en-ZA").format(v);

export default async function AdminMobileVerificationPage() {
  await requireAdminPage();
  const data = await getAdminMobileVerificationData();

  if (!data.configured) {
    return <KfMobileDashEmpty>Database not configured.</KfMobileDashEmpty>;
  }

  return (
    <div className="kf-mobile-dash-stack">
      <KfMobileDashSection
        title="KasiVerified"
        description="Uses the same review workflow as desktop — no duplicate queue."
      >
        <div className="kf-mobile-dash-metric-grid kf-mobile-dash-metric-grid--three">
          <KfMobileDashMetric label="Pending" value={n(data.counts.pending)} />
          <KfMobileDashMetric label="Approved" value={n(data.counts.approved)} />
          <KfMobileDashMetric label="Declined" value={n(data.counts.declined)} />
        </div>
        <Link href="/admin/kasiverified" className="kf-btn kf-btn-primary mt-3 w-full text-sm">
          Open verification queue
        </Link>
      </KfMobileDashSection>

      <KfMobileDashSection title="Pending applications">
        {data.recentPending.length === 0 ? (
          <KfMobileDashEmpty>No pending applications right now.</KfMobileDashEmpty>
        ) : (
          <ul className="kf-mobile-dash-list">
            {data.recentPending.map((row) => (
              <li key={row.id}>
                <Link href={`/admin/kasiverified/${row.id}`} className="kf-mobile-dash-list-link">
                  <span className="font-semibold">{row.listingName}</span>
                  <span className="text-xs text-[var(--kf-muted)]">
                    {formatKfDateTime(row.submittedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </KfMobileDashSection>
    </div>
  );
}