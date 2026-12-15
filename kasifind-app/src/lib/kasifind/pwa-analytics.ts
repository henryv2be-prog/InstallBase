/** Product PWA install / standalone usage analytics (no PII, coarse platform only). */

export const KF_PWA_STANDALONE_SESSION_KEY = "kf_pwa_standalone_session_v1";

export type CoarsePlatform = "android" | "ios" | "desktop" | "other";

export function formatPwaPlatformRegionLabel(platform: CoarsePlatform): string {
  return `platform:${platform}`;
}

/** Customer routes only — never record PWA metrics under /admin. */
export function isCustomerPwaAnalyticsPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  if (pathname === "/admin") return false;
  if (pathname.startsWith("/admin/")) return false;
  return true;
}

/** Coarse OS family from a UA string; pass a short stub in tests, not full production UAs in storage. */
export function classifyCoarsePlatform(userAgent: string | null | undefined): CoarsePlatform {
  const ua = userAgent?.trim() ?? "";
  if (!ua) return "other";
  if (/iPad|iPhone|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return "desktop";
  return "other";
}

export type StandaloneDetectionInput = {
  displayModeStandalone: boolean;
  navigatorStandalone?: boolean;
};

export function isPwaStandaloneMode(input: StandaloneDetectionInput): boolean {
  if (input.displayModeStandalone) return true;
  return input.navigatorStandalone === true;
}

/** True when this browser tab/app session has not yet emitted PWA_STANDALONE_SESSION. */
export function shouldRecordStandaloneSession(sessionStorageValue: string | null): boolean {
  return sessionStorageValue !== "1";
}

export function standaloneSessionMarkerAfterRecord(): string {
  return "1";
}

export type PwaSessionRow = {
  visitorId: string;
  createdAt: Date;
};

export type PwaUsageAggregates = {
  confirmedInstalls: number;
  standaloneSessions: number;
  uniqueStandaloneVisitors: number;
  returningStandaloneVisitors: number;
};

const PWA_INSTALL_CONFIRMED = "PWA_INSTALL_CONFIRMED" as const;
const PWA_STANDALONE_SESSION = "PWA_STANDALONE_SESSION" as const;

export function aggregatePwaUsageFromEvents(
  rows: { eventType: string; visitorId: string; createdAt: Date }[]
): PwaUsageAggregates {
  let confirmedInstalls = 0;
  let standaloneSessions = 0;
  const standaloneByVisitor = new Map<string, number>();

  for (const row of rows) {
    if (row.eventType === PWA_INSTALL_CONFIRMED) {
      confirmedInstalls += 1;
      continue;
    }
    if (row.eventType !== PWA_STANDALONE_SESSION) continue;
    standaloneSessions += 1;
    standaloneByVisitor.set(row.visitorId, (standaloneByVisitor.get(row.visitorId) ?? 0) + 1);
  }

  const uniqueStandaloneVisitors = standaloneByVisitor.size;
  /** Visitors with ≥2 standalone session events in the filtered window (not separate calendar days). */
  let returningStandaloneVisitors = 0;
  for (const count of standaloneByVisitor.values()) {
    if (count >= 2) returningStandaloneVisitors += 1;
  }

  return {
    confirmedInstalls,
    standaloneSessions,
    uniqueStandaloneVisitors,
    returningStandaloneVisitors,
  };
}