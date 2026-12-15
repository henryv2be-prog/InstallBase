import "server-only";
import { kfDateKeyInSast } from "@/lib/kasifind/format-datetime";
import { getKasiFindPrisma } from "@/lib/kasifind/prisma";
import { isListingClickEvent } from "@/lib/kasifind/analytics";
import { withAnalyticsAudience } from "@/lib/kasifind/analytics-audience";
import { aggregatePwaUsageFromEvents } from "@/lib/kasifind/pwa-analytics";

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export async function getAdminDashboardStats() {
  const kf = getKasiFindPrisma();
  const now = new Date();
  const weekAgo = daysAgo(7);
  const monthAgo = daysAgo(30);

  const [
    totalUsers,
    totalProviders,
    publishedListings,
    pendingListings,
    draftListings,
    featuredListings,
    signupsWeek,
    signupsMonth,
    openReports,
  ] = await Promise.all([
    kf.kfUser.count(),
    kf.kfUser.count({ where: { role: "PROVIDER" } }),
    kf.kfProviderListing.count({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    }),
    kf.kfProviderListing.count({ where: { moderationStatus: "PENDING" } }),
    kf.kfProviderListing.count({ where: { status: "DRAFT" } }),
    kf.kfProviderListing.count({ where: { featured: true } }),
    kf.kfUser.count({ where: { createdAt: { gte: weekAgo } } }),
    kf.kfUser.count({ where: { createdAt: { gte: monthAgo } } }),
    kf.kfReport.count({ where: { resolved: false } }),
  ]);

  const [impressionEvents, viewEvents] = await Promise.all([
    kf.kfAnalyticsEvent.groupBy({
      by: ["eventType"],
      _count: { _all: true },
      where: withAnalyticsAudience({ eventType: "LISTING_IMPRESSION" }),
    }),
    kf.kfAnalyticsEvent.groupBy({
      by: ["eventType"],
      _count: { _all: true },
      where: withAnalyticsAudience({ eventType: "LISTING_VIEW" }),
    }),
  ]);
  const totalImpressions = impressionEvents[0]?._count._all ?? 0;
  const totalViews = viewEvents[0]?._count._all ?? 0;

  const clicks = await kf.kfAnalyticsEvent.findMany({
    where: withAnalyticsAudience({
      eventType: {
        in: ["LISTING_CLICK_WHATSAPP", "LISTING_CLICK_CALL", "LISTING_CLICK_DIRECTIONS"],
      },
    }),
    select: { eventType: true, createdAt: true, userId: true },
  });
  const totalClicks = clicks.length;

  const impressionsLast7 = await kf.kfAnalyticsEvent.count({
    where: withAnalyticsAudience({ eventType: "LISTING_IMPRESSION", createdAt: { gte: weekAgo } }),
  });
  const impressionsLast30 = await kf.kfAnalyticsEvent.count({
    where: withAnalyticsAudience({ eventType: "LISTING_IMPRESSION", createdAt: { gte: monthAgo } }),
  });
  const viewsLast7 = await kf.kfAnalyticsEvent.count({
    where: withAnalyticsAudience({ eventType: "LISTING_VIEW", createdAt: { gte: weekAgo } }),
  });
  const viewsLast30 = await kf.kfAnalyticsEvent.count({
    where: withAnalyticsAudience({ eventType: "LISTING_VIEW", createdAt: { gte: monthAgo } }),
  });
  const clicksLast7 = clicks.filter((c) => c.createdAt >= weekAgo).length;
  const clicksLast30 = clicks.filter((c) => c.createdAt >= monthAgo).length;

  const registeredViews = await kf.kfAnalyticsEvent.count({
    where: withAnalyticsAudience({ eventType: "LISTING_VIEW", userId: { not: null } }),
  });
  const anonymousViews = totalViews - registeredViews;

  const registeredClicks = clicks.filter((c) => c.userId).length;
  const anonymousClicks = totalClicks - registeredClicks;

  const dailyActivity = await kf.kfAnalyticsEvent.findMany({
    where: withAnalyticsAudience({ createdAt: { gte: daysAgo(14) } }),
    select: { eventType: true, createdAt: true, visitorId: true },
    orderBy: { createdAt: "asc" },
  });

  const dailyMap = new Map<
    string,
    { impressions: number; views: number; clicks: number; visitors: Set<string> }
  >();
  for (const row of dailyActivity) {
    const key = kfDateKeyInSast(row.createdAt);
    const bucket = dailyMap.get(key) ?? {
      impressions: 0,
      views: 0,
      clicks: 0,
      visitors: new Set<string>(),
    };
    if (row.visitorId) bucket.visitors.add(row.visitorId);
    if (row.eventType === "LISTING_IMPRESSION") bucket.impressions += 1;
    else if (row.eventType === "LISTING_VIEW") bucket.views += 1;
    else if (isListingClickEvent(row.eventType)) bucket.clicks += 1;
    dailyMap.set(key, bucket);
  }
  const dailySeries = [...dailyMap.entries()].map(([date, v]) => ({
    date,
    impressions: v.impressions,
    views: v.views,
    clicks: v.clicks,
    uniqueVisitors: v.visitors.size,
  }));

  const signups = await kf.kfUser.findMany({
    where: { createdAt: { gte: daysAgo(30) } },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  const signupMap = new Map<string, number>();
  for (const u of signups) {
    const key = kfDateKeyInSast(u.createdAt);
    signupMap.set(key, (signupMap.get(key) ?? 0) + 1);
  }
  const signupSeries = [...signupMap.entries()].map(([date, count]) => ({ date, count }));

  const topListingsRaw = await kf.kfAnalyticsEvent.groupBy({
    by: ["listingId"],
    _count: { _all: true },
    where: withAnalyticsAudience({ eventType: "LISTING_IMPRESSION", listingId: { not: null } }),
    orderBy: { _count: { listingId: "desc" } },
    take: 8,
  });
  const listingIds = topListingsRaw
    .map((r) => r.listingId)
    .filter((id): id is string => Boolean(id));
  const listingNames = listingIds.length
    ? await kf.kfProviderListing.findMany({
        where: { id: { in: listingIds } },
        select: { id: true, displayName: true },
      })
    : [];
  const nameById = new Map(listingNames.map((l) => [l.id, l.displayName]));
  const topListings = topListingsRaw.map((r) => ({
    id: r.listingId!,
    name: nameById.get(r.listingId!) ?? "Unknown",
    impressions: r._count._all,
  }));

  const categoryClicks = await kf.kfAnalyticsEvent.groupBy({
    by: ["categoryId"],
    _count: { _all: true },
    where: withAnalyticsAudience({
      categoryId: { not: null },
      eventType: { in: ["CATEGORY_BROWSE", "SEARCH"] },
    }),
    orderBy: { _count: { categoryId: "desc" } },
    take: 8,
  });
  const catIds = categoryClicks
    .map((c) => c.categoryId)
    .filter((id): id is string => Boolean(id));
  const cats = catIds.length
    ? await kf.kfCategory.findMany({ where: { id: { in: catIds } }, select: { id: true, name: true } })
    : [];
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const clicksByCategory = categoryClicks.map((c) => ({
    id: c.categoryId!,
    name: catName.get(c.categoryId!) ?? "Other",
    count: c._count._all,
  }));

  const regionRows = await kf.kfAnalyticsEvent.groupBy({
    by: ["regionLabel"],
    _count: { _all: true },
    where: withAnalyticsAudience({ regionLabel: { not: null }, createdAt: { gte: monthAgo } }),
    orderBy: { _count: { regionLabel: "desc" } },
    take: 6,
  });
  const geoActivity = regionRows.map((r) => ({
    region: r.regionLabel ?? "Unknown",
    events: r._count._all,
  }));

  const recentActivity = await kf.kfAnalyticsEvent.findMany({
    where: withAnalyticsAudience(),
    orderBy: { createdAt: "desc" },
    take: 25,
    include: {
      listing: { select: { displayName: true } },
      user: { select: { email: true } },
    },
  });

  const profileOpenRate =
    totalImpressions > 0 ? Math.round((totalViews / totalImpressions) * 1000) / 10 : 0;
  const contactRate =
    totalViews > 0 ? Math.round((totalClicks / totalViews) * 1000) / 10 : 0;

  const pwaEventSelect = {
    eventType: true as const,
    visitorId: true as const,
    createdAt: true as const,
  };

  const [pwaEvents7, pwaEvents30, pwaEventsAll] = await Promise.all([
    kf.kfAnalyticsEvent.findMany({
      where: withAnalyticsAudience({
        eventType: { in: ["PWA_INSTALL_CONFIRMED", "PWA_STANDALONE_SESSION"] },
        createdAt: { gte: weekAgo },
      }),
      select: pwaEventSelect,
    }),
    kf.kfAnalyticsEvent.findMany({
      where: withAnalyticsAudience({
        eventType: { in: ["PWA_INSTALL_CONFIRMED", "PWA_STANDALONE_SESSION"] },
        createdAt: { gte: monthAgo },
      }),
      select: pwaEventSelect,
    }),
    kf.kfAnalyticsEvent.findMany({
      where: withAnalyticsAudience({
        eventType: { in: ["PWA_INSTALL_CONFIRMED", "PWA_STANDALONE_SESSION"] },
      }),
      select: pwaEventSelect,
    }),
  ]);

  const pwaUsage7 = aggregatePwaUsageFromEvents(pwaEvents7);
  const pwaUsage30 = aggregatePwaUsageFromEvents(pwaEvents30);
  const pwaUsageAll = aggregatePwaUsageFromEvents(pwaEventsAll);

  return {
    generatedAt: now.toISOString(),
    cards: {
      totalUsers,
      totalProviders,
      publishedListings,
      pendingListings,
      draftListings,
      featuredListings,
      signupsWeek,
      signupsMonth,
      openReports,
      totalImpressions,
      impressionsLast7,
      impressionsLast30,
      totalViews,
      totalClicks,
      viewsLast7,
      viewsLast30,
      clicksLast7,
      clicksLast30,
      registeredViews,
      anonymousViews,
      registeredClicks,
      anonymousClicks,
      profileOpenRate,
      contactRate,
      pwa: {
        confirmedInstalls7: pwaUsage7.confirmedInstalls,
        confirmedInstalls30: pwaUsage30.confirmedInstalls,
        confirmedInstallsAll: pwaUsageAll.confirmedInstalls,
        standaloneSessions7: pwaUsage7.standaloneSessions,
        standaloneSessions30: pwaUsage30.standaloneSessions,
        uniqueStandaloneVisitors7: pwaUsage7.uniqueStandaloneVisitors,
        returningStandaloneVisitors7: pwaUsage7.returningStandaloneVisitors,
        uniqueStandaloneVisitors30: pwaUsage30.uniqueStandaloneVisitors,
        returningStandaloneVisitors30: pwaUsage30.returningStandaloneVisitors,
      },
    },
    charts: {
      dailySeries,
      signupSeries,
      topListings,
      clicksByCategory,
      geoActivity,
    },
    recentActivity: recentActivity.map((e) => ({
      id: e.id,
      eventType: e.eventType,
      listingName: e.listing?.displayName ?? null,
      userEmail: e.user?.email ?? null,
      visitorId: e.visitorId.slice(0, 8),
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

export type AdminDashboardStats = Awaited<ReturnType<typeof getAdminDashboardStats>>;
