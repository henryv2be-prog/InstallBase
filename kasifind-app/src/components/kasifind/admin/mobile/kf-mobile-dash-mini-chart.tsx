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
import { formatKfChartDay } from "@/lib/kasifind/format-datetime";

type Point = { date: string; value: number };

export function KfMobileDashMiniChart({
  data,
  label,
  color = "#0F4D3A",
}: {
  data: Point[];
  label: string;
  color?: string;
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
      <p className="kf-mobile-dash-chart-label">{label}</p>
      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(15,77,58,0.08)" />
          <XAxis dataKey="shortLabel" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 10 }} width={32} allowDecimals={false} />
          <Tooltip />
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