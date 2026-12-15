import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { analyticsExcludeAdminWhere, withAnalyticsAudience } from "@/lib/kasifind/analytics-audience";
import {
  aggregatePwaUsageFromEvents,
  classifyCoarsePlatform,
  formatPwaPlatformRegionLabel,
  isCustomerPwaAnalyticsPath,
  isPwaStandaloneMode,
  shouldRecordStandaloneSession,
  standaloneSessionMarkerAfterRecord,
} from "@/lib/kasifind/pwa-analytics";

describe("isCustomerPwaAnalyticsPath", () => {
  it("excludes admin routes", () => {
    assert.equal(isCustomerPwaAnalyticsPath("/admin"), false);
    assert.equal(isCustomerPwaAnalyticsPath("/admin/analytics"), false);
    assert.equal(isCustomerPwaAnalyticsPath("/admin/listings"), false);
  });

  it("includes product routes", () => {
    assert.equal(isCustomerPwaAnalyticsPath("/"), true);
    assert.equal(isCustomerPwaAnalyticsPath("/listing/abc"), true);
    assert.equal(isCustomerPwaAnalyticsPath("/account"), true);
  });
});

describe("classifyCoarsePlatform", () => {
  it("classifies iOS, Android and desktop without storing full UA", () => {
    assert.equal(classifyCoarsePlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), "ios");
    assert.equal(classifyCoarsePlatform("Mozilla/5.0 (Linux; Android 14)"), "android");
    assert.equal(classifyCoarsePlatform("Mozilla/5.0 (Windows NT 10.0)"), "desktop");
    assert.equal(classifyCoarsePlatform(""), "other");
  });

  it("formats platform region label", () => {
    assert.equal(formatPwaPlatformRegionLabel("android"), "platform:android");
  });
});

describe("isPwaStandaloneMode", () => {
  it("detects display-mode standalone", () => {
    assert.equal(isPwaStandaloneMode({ displayModeStandalone: true }), true);
  });

  it("uses iOS navigator.standalone fallback", () => {
    assert.equal(
      isPwaStandaloneMode({ displayModeStandalone: false, navigatorStandalone: true }),
      true
    );
    assert.equal(
      isPwaStandaloneMode({ displayModeStandalone: false, navigatorStandalone: false }),
      false
    );
  });
});

describe("standalone session deduplication marker", () => {
  it("records at most once per session storage slot", () => {
    assert.equal(shouldRecordStandaloneSession(null), true);
    assert.equal(shouldRecordStandaloneSession(standaloneSessionMarkerAfterRecord()), false);
  });
});

describe("aggregatePwaUsageFromEvents", () => {
  it("counts confirmed installs and standalone sessions", () => {
    const now = new Date("2026-01-10T12:00:00Z");
    const agg = aggregatePwaUsageFromEvents([
      { eventType: "PWA_INSTALL_CONFIRMED", visitorId: "a", createdAt: now },
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "a", createdAt: now },
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "a", createdAt: now },
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "b", createdAt: now },
    ]);
    assert.equal(agg.confirmedInstalls, 1);
    assert.equal(agg.standaloneSessions, 3);
    assert.equal(agg.uniqueStandaloneVisitors, 2);
    assert.equal(agg.returningStandaloneVisitors, 1);
  });

  it("measures returning standalone visitors with two or more session events in the window", () => {
    const t = new Date("2026-01-10T12:00:00Z");
    const agg = aggregatePwaUsageFromEvents([
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "v1", createdAt: t },
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "v1", createdAt: t },
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "v2", createdAt: t },
    ]);
    assert.equal(agg.returningStandaloneVisitors, 1);
    assert.equal(agg.uniqueStandaloneVisitors, 2);
  });

  it("counts returning visitors from same-day sessions (not separate calendar days)", () => {
    const morning = new Date("2026-01-10T08:00:00Z");
    const afternoon = new Date("2026-01-10T16:00:00Z");
    const agg = aggregatePwaUsageFromEvents([
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "same-day", createdAt: morning },
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "same-day", createdAt: afternoon },
    ]);
    assert.equal(agg.returningStandaloneVisitors, 1);
    assert.equal(agg.standaloneSessions, 2);
  });

  it("does not count a single-session visitor as returning", () => {
    const t = new Date("2026-01-10T12:00:00Z");
    const agg = aggregatePwaUsageFromEvents([
      { eventType: "PWA_STANDALONE_SESSION", visitorId: "once", createdAt: t },
    ]);
    assert.equal(agg.returningStandaloneVisitors, 0);
    assert.equal(agg.uniqueStandaloneVisitors, 1);
  });

  it("ignores unknown event types in aggregation", () => {
    const t = new Date("2026-01-10T12:00:00Z");
    const agg = aggregatePwaUsageFromEvents([
      { eventType: "LISTING_VIEW", visitorId: "x", createdAt: t },
      { eventType: "PWA_INSTALL_CONFIRMED", visitorId: "x", createdAt: t },
    ]);
    assert.equal(agg.confirmedInstalls, 1);
    assert.equal(agg.standaloneSessions, 0);
    assert.equal(agg.uniqueStandaloneVisitors, 0);
  });
});

describe("admin exclusion for analytics audience", () => {
  it("filters admin-linked events in dashboard queries", () => {
    const wrapped = withAnalyticsAudience({ eventType: "PWA_STANDALONE_SESSION" });
    assert.deepEqual(wrapped, {
      AND: [{ eventType: "PWA_STANDALONE_SESSION" }, analyticsExcludeAdminWhere],
    });
  });
});