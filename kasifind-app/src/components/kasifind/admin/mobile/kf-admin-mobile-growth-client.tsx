"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { getAdminMobileGrowthData } from "@/lib/kasifind/admin-mobile-dashboard";
import { KfMobileDashMiniChart } from "@/components/kasifind/admin/mobile/kf-mobile-dash-mini-chart";
import { KfMobileDashMetric, KfMobileDashSection } from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";

type GrowthData = NonNullable<Awaited<ReturnType<typeof getAdminMobileGrowthData>>> & {
  configured: true;
};

const n = (v: number) => new Intl.NumberFormat("en-ZA").format(v);

export function KfAdminMobileGrowthClient({ initial }: { initial: GrowthData }) {
  const window = initial.window;

  const listingSeries = useMemo(
    () => initial.signups.map((s) => ({ date: s.date, value: s.count })),
    [initial.signups]
  );
  const viewSeries = useMemo(
    () => initial.daily.map((d) => ({ date: d.date, value: d.views })),
    [initial.daily]
  );

  return (
    <div className="kf-mobile-dash-stack">
      <div className="kf-mobile-dash-window-toggle" role="tablist" aria-label="Growth period">
        <Link
          href="/admin/mobile/growth?window=7"
          role="tab"
          aria-selected={window === 7}
          className={`kf-mobile-dash-window-btn${window === 7 ? " is-active" : ""}`}
        >
          7 days
        </Link>
        <Link
          href="/admin/mobile/growth?window=30"
          role="tab"
          aria-selected={window === 30}
          className={`kf-mobile-dash-window-btn${window === 30 ? " is-active" : ""}`}
        >
          30 days
        </Link>
      </div>

      <KfMobileDashSection title="Growth & traction">
        <div className="kf-mobile-dash-metric-grid">
          <KfMobileDashMetric label="New listings" value={n(initial.totals.newListings)} />
          <KfMobileDashMetric label="New providers" value={n(initial.totals.newProviders)} />
          <KfMobileDashMetric label="Profile views" value={n(initial.totals.profileViews)} />
          <KfMobileDashMetric label="Impressions" value={n(initial.totals.impressions)} />
          <KfMobileDashMetric label="Unique visitors" value={n(initial.totals.uniqueVisitors)} />
          <KfMobileDashMetric label="Contact clicks" value={n(initial.totals.contactClicks)} />
        </div>
      </KfMobileDashSection>

      <KfMobileDashSection title="Trends">
        <KfMobileDashMiniChart data={viewSeries} label="Profile views" color="#0F4D3A" />
        <KfMobileDashMiniChart data={listingSeries} label="New provider signups" color="#FF8A00" />
      </KfMobileDashSection>
    </div>
  );
}