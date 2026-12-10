/** Locale-aware integers for admin charts and tables. */
export function formatAdminChartCount(value: number): string {
  return new Intl.NumberFormat("en-ZA", { maximumFractionDigits: 0 }).format(value);
}

export type DailyActivityRow = {
  date: string;
  impressions: number;
  views: number;
  clicks: number;
  uniqueVisitors: number;
};

export function summarizeDailyUniqueVisitors(rows: DailyActivityRow[]) {
  if (rows.length === 0) {
    return { peak: 0, peakDate: null as string | null, average: 0, dayCount: 0 };
  }
  let peak = 0;
  let peakDate: string | null = null;
  let sum = 0;
  for (const row of rows) {
    sum += row.uniqueVisitors;
    if (row.uniqueVisitors > peak) {
      peak = row.uniqueVisitors;
      peakDate = row.date;
    }
  }
  const average = Math.round(sum / rows.length);
  return { peak, peakDate, average, dayCount: rows.length };
}