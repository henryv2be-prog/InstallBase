import { requireAdminPage } from "@/lib/kasifind/admin-guard";
import { getAdminMobileOverviewData } from "@/lib/kasifind/admin-mobile-dashboard";
import { KfAdminMobileOverview } from "@/components/kasifind/admin/mobile/kf-admin-mobile-overview";
import { KfMobileDashEmpty } from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mobile dashboard",
};

export default async function AdminMobileDashboardPage() {
  const user = await requireAdminPage();
  const data = await getAdminMobileOverviewData(user.id);

  if (!data.configured) {
    return (
      <KfMobileDashEmpty>Set KASIFIND_DATABASE_URL to load the mobile dashboard.</KfMobileDashEmpty>
    );
  }

  return <KfAdminMobileOverview data={data} />;
}