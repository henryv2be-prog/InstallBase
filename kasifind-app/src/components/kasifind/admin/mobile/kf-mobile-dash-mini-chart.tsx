"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatAdminChartCount } from "@/lib/kasifind/admin-chart-numbers";
import { formatKfChartDay } from "@/lib/kasifind/format-datetime";

type Point = { date: string; value: number };

function MiniChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="kf-mobile-dash-chart-tooltip">
      <p className="kf-mobile-dash-chart-tooltip-label">{label}</p>
      <p className="kf-mobile-dash-chart-tooltip-value">
        {formatAdminChartCount(Number(payload[0]?.value ?? 0))}
      </p>
    </div>
  );
}

export function KfMobileDashMiniChart({
  data,
  label,
  color = "#0F4D3A",
  stats,
}: {
  data: Point[];
  label: string;
  color?: string;
  /** Shown under the chart title (e.g. peak / average). */
  stats?: string;
}) {
  if (data.length === 0) {
    return <p className="kf-mobile-dash-empty">No data for this period.</p>;
  }

  const chartData = data.map((d) => ({
    ...d,
    shortLabel: formatKfChartDay(d.date),
  }));

  return (
    <div className="kf-mobile-dash-chart">
      <p className="kf-mobile-dash-chart-label">
        {label}
        {stats ? <span className="kf-mobile-dash-chart-stats">{stats}</span> : null}
      </p>
      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(15,77,58,0.08)" />
          <XAxis dataKey="shortLabel" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 10 }} width={32} allowDecimals={false} />
          <Tooltip content={<MiniChartTooltip />} />
          <Area
            type="monotone"
            dataKey="value"
            name={label}
            stroke={color}
            fill={color}
            fillOpacity={0.12}
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}