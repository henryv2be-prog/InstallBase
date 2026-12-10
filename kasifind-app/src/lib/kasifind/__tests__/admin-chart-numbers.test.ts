import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { summarizeDailyUniqueVisitors } from "@/lib/kasifind/admin-chart-numbers";

describe("summarizeDailyUniqueVisitors", () => {
  it("computes peak and average", () => {
    const summary = summarizeDailyUniqueVisitors([
      { date: "2026-01-01", uniqueVisitors: 10, views: 0, clicks: 0, impressions: 0 },
      { date: "2026-01-02", uniqueVisitors: 4, views: 0, clicks: 0, impressions: 0 },
      { date: "2026-01-03", uniqueVisitors: 8, views: 0, clicks: 0, impressions: 0 },
    ]);
    assert.equal(summary.peak, 10);
    assert.equal(summary.peakDate, "2026-01-01");
    assert.equal(summary.average, 7);
    assert.equal(summary.dayCount, 3);
  });
});