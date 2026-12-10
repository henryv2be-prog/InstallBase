"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyActivityRow } from "@/lib/kasifind/admin-chart-numbers";
import {
  formatAdminChartCount,
  summarizeDailyUniqueVisitors,
} from "@/lib/kasifind/admin-chart-numbers";
import { formatKfChartDay } from "@/lib/kasifind/format-datetime";

function VisitorsBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: { label?: string; uniqueVisitors?: number } }[];
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="kf-admin-chart-tooltip">
      <p className="kf-admin-chart-tooltip-title">{row.label}</p>
      <p className="kf-admin-chart-tooltip-value">
        {formatAdminChartCount(row.uniqueVisitors ?? 0)} unique visitors
      </p>
    </div>
  );
}

export function KfAdminUniqueVisitorsPanel({ rows }: { rows: DailyActivityRow[] }) {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const summary = summarizeDailyUniqueVisitors(sorted);
  const barData = sorted.map((d) => ({
    ...d,
    label: formatKfChartDay(d.date),
  }));
  const tableRows = [...sorted].reverse();

  return (
    <div className="kf-admin-chart-card kf-admin-chart-card--wide">
      <h3 className="kf-admin-chart-title">Unique visitors by day</h3>
      <p className="kf-admin-chart-subtitle">
        One count per day (same person on two days appears on both days). Peak{" "}
        <strong>{formatAdminChartCount(summary.peak)}</strong>
        {summary.peakDate ? <> on {formatKfChartDay(summary.peakDate)}</> : null}
        {" · "}
        Daily average <strong>{formatAdminChartCount(summary.average)}</strong>
      </p>
      {barData.length === 0 ? (
        <p className="kf-admin-empty-chart">No visitor activity recorded yet.</p>
      ) : (
        <>
          <div className="kf-admin-chart-plot">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} margin={{ top: 16, right: 8, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15, 77, 58, 0.12)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={36} />
                <Tooltip content={<VisitorsBarTooltip />} />
                <Bar
                  dataKey="uniqueVisitors"
                  name="Unique visitors"
                  fill="#5B6EAE"
                  radius={[4, 4, 0, 0]}
                >
                  <LabelList
                    dataKey="uniqueVisitors"
                    position="top"
                    formatter={(v) => formatAdminChartCount(Number(v ?? 0))}
                    className="kf-admin-chart-bar-label"
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="kf-admin-daily-table-wrap">
            <table className="kf-admin-daily-table">
              <caption className="sr-only">Daily unique visitors</caption>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col" className="kf-admin-daily-table-num">
                    Visitors
                  </th>
                  <th scope="col" className="kf-admin-daily-table-num">
                    Profile views
                  </th>
                  <th scope="col" className="kf-admin-daily-table-num">
                    Impressions
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.date}>
                    <td>{formatKfChartDay(row.date)}</td>
                    <td className="kf-admin-daily-table-num">{formatAdminChartCount(row.uniqueVisitors)}</td>
                    <td className="kf-admin-daily-table-num">{formatAdminChartCount(row.views)}</td>
                    <td className="kf-admin-daily-table-num">{formatAdminChartCount(row.impressions)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}