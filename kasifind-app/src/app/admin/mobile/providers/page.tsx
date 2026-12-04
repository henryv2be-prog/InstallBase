import Link from "next/link";
import { requireAdminPage } from "@/lib/kasifind/admin-guard";
import { getAdminMobileProvidersData } from "@/lib/kasifind/admin-mobile-dashboard";
import {
  KfMobileDashEmpty,
  KfMobileDashMetric,
  KfMobileDashSection,
} from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Providers · Mobile admin" };

const n = (v: number) => new Intl.NumberFormat("en-ZA").format(v);

export default async function AdminMobileProvidersPage() {
  await requireAdminPage();
  const data = await getAdminMobileProvidersData();

  if (!data.configured) {
    return <KfMobileDashEmpty>Database not configured.</KfMobileDashEmpty>;
  }

  return (
    <div className="kf-mobile-dash-stack">
      <KfMobileDashSection title="Provider accounts">
        <div className="kf-mobile-dash-metric-grid">
          <KfMobileDashMetric label="Total providers" value={n(data.total)} />
          <KfMobileDashMetric label="New this week" value={n(data.newWeek)} />
          <KfMobileDashMetric label="With a listing" value={n(data.withPublished)} />
          <KfMobileDashMetric label="Suspended" value={n(data.suspended)} />
        </div>
        <Link href="/admin/users" className="kf-btn kf-btn-primary mt-3 w-full text-sm">
          Manage providers (desktop workspace)
        </Link>
        <Link href="/admin/listings" className="kf-btn kf-btn-secondary mt-2 w-full text-sm">
          Browse listings
        </Link>
      </KfMobileDashSection>
    </div>
  );
}