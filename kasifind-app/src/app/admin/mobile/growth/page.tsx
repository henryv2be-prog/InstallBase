import { requireAdminPage } from "@/lib/kasifind/admin-guard";
import { getAdminMobileGrowthData } from "@/lib/kasifind/admin-mobile-dashboard";
import { KfAdminMobileGrowthClient } from "@/components/kasifind/admin/mobile/kf-admin-mobile-growth-client";
import { KfMobileDashEmpty } from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Growth · Mobile admin" };

type Props = { searchParams: Promise<{ window?: string }> };

export default async function AdminMobileGrowthPage({ searchParams }: Props) {
  await requireAdminPage();
  const sp = await searchParams;
  const window = sp.window === "30" ? 30 : 7;
  const data = await getAdminMobileGrowthData(window);

  if (!data.configured) {
    return <KfMobileDashEmpty>Database not configured.</KfMobileDashEmpty>;
  }

  return <KfAdminMobileGrowthClient initial={data} />;
}