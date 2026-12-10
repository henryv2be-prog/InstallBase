"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { getAdminMobileGrowthData } from "@/lib/kasifind/admin-mobile-dashboard";
import { KfMobileDashMiniChart } from "@/components/kasifind/admin/mobile/kf-mobile-dash-mini-chart";
import { KfMobileDashMetric, KfMobileDashSection } from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";
import {
  formatAdminChartCount,
  summarizeDailyUniqueVisitors,
} from "@/lib/kasifind/admin-chart-numbers";
import { formatKfChartDay } from "@/lib/kasifind/format-datetime";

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
  const visitorSeries = useMemo(
    () => initial.daily.map((d) => ({ date: d.date, value: d.uniqueVisitors })),
    [initial.daily]
  );
  const impressionSeries = useMemo(
    () => initial.daily.map((d) => ({ date: d.date, value: d.impressions })),
    [initial.daily]
  );
  const clickSeries = useMemo(
    () => initial.daily.map((d) => ({ date: d.date, value: d.clicks })),
    [initial.daily]
  );

  const visitorSummary = useMemo(
    () => summarizeDailyUniqueVisitors(initial.daily),
    [initial.daily]
  );

  const dailyTable = useMemo(
    () =>
      [...initial.daily]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((d) => ({
          ...d,
          label: formatKfChartDay(d.date),
        })),
    [initial.daily]
  );

  const visitorStatsLine =
    visitorSummary.dayCount > 0
      ? `Peak ${formatAdminChartCount(visitorSummary.peak)} · Avg ${formatAdminChartCount(visitorSummary.average)}/day`
      : undefined;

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
          <KfMobileDashMetric
            label="Unique visitors (daily sum)"
            value={n(initial.totals.uniqueVisitors)}
            hint="Adds each day’s distinct visitors (not deduped across the period)."
          />
          <KfMobileDashMetric label="Contact clicks" value={n(initial.totals.contactClicks)} />
        </div>
      </KfMobileDashSection>

      <KfMobileDashSection title="Trends">
        <KfMobileDashMiniChart
          data={visitorSeries}
          label="Unique visitors per day"
          color="#5B6EAE"
          stats={visitorStatsLine}
        />
        <KfMobileDashMiniChart data={viewSeries} label="Profile views" color="#0F4D3A" />
        <KfMobileDashMiniChart data={impressionSeries} label="Search impressions" color="#95d5b2" />
        <KfMobileDashMiniChart data={clickSeries} label="Contact clicks" color="#FF8A00" />
        <KfMobileDashMiniChart data={listingSeries} label="New provider signups" color="#2d6a4f" />
      </KfMobileDashSection>

      <KfMobileDashSection
        title="Daily numbers"
        description="Tap-friendly list with exact counts for each day in this window."
      >
        {dailyTable.length === 0 ? (
          <p className="kf-mobile-dash-empty">No activity in this period.</p>
        ) : (
          <ul className="kf-mobile-dash-simple-list" aria-label="Daily activity breakdown">
            {dailyTable.map((row) => (
              <li key={row.date}>
                <span className="kf-mobile-dash-daily-day">{row.label}</span>
                <span className="kf-mobile-dash-daily-metrics">
                  <strong>{formatAdminChartCount(row.uniqueVisitors)}</strong> visitors
                  <span aria-hidden> · </span>
                  {formatAdminChartCount(row.views)} views
                  <span aria-hidden> · </span>
                  {formatAdminChartCount(row.impressions)} impr.
                </span>
              </li>
            ))}
          </ul>
        )}
      </KfMobileDashSection>
    </div>
  );
}