import "server-only";
import { kfDateKeyInSast } from "@/lib/kasifind/format-datetime";
import { getAdminInboxQueueCounts, getAdminInboxGrowthKpis } from "@/lib/kasifind/admin-inbox";
import { getAdminDashboardStats } from "@/lib/kasifind/admin-stats";
import { getAdminUnreadNotificationCount } from "@/lib/kasifind/admin-notifications";
import { listAdminNotifications } from "@/lib/kasifind/admin-notifications";
import { withAnalyticsAudience } from "@/lib/kasifind/analytics-audience";
import { getKasiFindPrisma, isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { getUploadStorageStatus } from "@/lib/kasifind/upload-storage-status";

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function startOfTodayUtc() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export type AdminMobileGrowthWindow = 7 | 30;

function dbGuard() {
  if (!isKasiFindDbConfigured()) {
    return { configured: false as const };
  }
  return { configured: true as const };
}

export async function getAdminMobileOverviewData(adminId: string) {
  const guard = dbGuard();
  if (!guard.configured) {
    return { configured: false as const };
  }

  const kf = getKasiFindPrisma();
  const weekAgo = daysAgo(7);
  const monthAgo = daysAgo(30);
  const todayStart = startOfTodayUtc();

  const [
    queues,
    growth,
    publishedListings,
    totalProviders,
    newListingsToday,
    newListings7,
    newListings30,
    kasiVerifiedProviders,
    pendingKasiVerified,
    viewsLast7,
    uniqueVisitors7,
    unreadAlerts,
  ] = await Promise.all([
    getAdminInboxQueueCounts(),
    getAdminInboxGrowthKpis(),
    kf.kfProviderListing.count({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    }),
    kf.kfUser.count({ where: { role: "PROVIDER" } }),
    kf.kfProviderListing.count({ where: { createdAt: { gte: todayStart } } }),
    kf.kfProviderListing.count({ where: { createdAt: { gte: weekAgo } } }),
    kf.kfProviderListing.count({ where: { createdAt: { gte: monthAgo } } }),
    kf.kfProviderListing.count({
      where: { kasiVerified: true, status: "PUBLISHED", moderationStatus: "APPROVED" },
    }),
    kf.kfKasiVerifiedApplication.count({ where: { status: "PENDING" } }),
    kf.kfAnalyticsEvent.count({
      where: withAnalyticsAudience({ eventType: "LISTING_VIEW", createdAt: { gte: weekAgo } }),
    }),
    kf.kfAnalyticsEvent.findMany({
      where: withAnalyticsAudience({ createdAt: { gte: weekAgo } }),
      select: { visitorId: true },
      distinct: ["visitorId"],
    }),
    getAdminUnreadNotificationCount(adminId),
  ]);

  const attentionTotal =
    pendingKasiVerified +
    queues.pendingModeration +
    queues.openReports +
    queues.assistance.pending +
    queues.assistance.inProgress +
    unreadAlerts;

  return {
    configured: true as const,
    generatedAt: new Date().toISOString(),
    overview: {
      publishedListings,
      totalProviders,
      newListingsToday,
      newListings7,
      newListings30,
      kasiVerifiedProviders,
      uniqueVisitors7: uniqueVisitors7.length,
      profileViews7: viewsLast7,
    },
    attention: {
      total: attentionTotal,
      kasiVerifiedPending: pendingKasiVerified,
      pendingModeration: queues.pendingModeration,
      openReports: queues.openReports,
      assistancePending: queues.assistance.pending,
      assistanceInProgress: queues.assistance.inProgress,
      draftListings: queues.draftListings,
      unreadAlerts,
    },
    growthWeek: growth,
  };
}

export async function getAdminMobileGrowthData(window: AdminMobileGrowthWindow) {
  const guard = dbGuard();
  if (!guard.configured) return { configured: false as const };

  const stats = await getAdminDashboardStats();
  const cutoff = window === 7 ? daysAgo(7) : daysAgo(30);
  const cutoffKey = kfDateKeyInSast(cutoff);

  const daily = stats.charts.dailySeries.filter((d) => d.date >= cutoffKey);
  const signups = stats.charts.signupSeries.filter((d) => d.date >= cutoffKey);

  const kf = getKasiFindPrisma();
  const [newProviders, newListings] = await Promise.all([
    kf.kfUser.count({
      where: { role: "PROVIDER", createdAt: { gte: cutoff } },
    }),
    kf.kfProviderListing.count({ where: { createdAt: { gte: cutoff } } }),
  ]);

  return {
    configured: true as const,
    window,
    generatedAt: stats.generatedAt,
    totals: {
      newProviders,
      newListings,
      profileViews: daily.reduce((s, d) => s + d.views, 0),
      impressions: daily.reduce((s, d) => s + d.impressions, 0),
      uniqueVisitors: daily.reduce((s, d) => s + d.uniqueVisitors, 0),
      contactClicks: daily.reduce((s, d) => s + d.clicks, 0),
    },
    daily,
    signups,
  };
}

export async function getAdminMobileCoverageData() {
  const guard = dbGuard();
  if (!guard.configured) return { configured: false as const };

  const kf = getKasiFindPrisma();
  const publishedWhere = { status: "PUBLISHED" as const, moderationStatus: "APPROVED" as const };

  const publishedListingIds = await kf.kfProviderListing.findMany({
    where: publishedWhere,
    select: { id: true },
  });
  const listingIds = publishedListingIds.map((l) => l.id);

  const [byRegion, categoryLinks, allCategories] = await Promise.all([
    kf.kfProviderListing.groupBy({
      by: ["locationLabel"],
      _count: { _all: true },
      where: publishedWhere,
      orderBy: { _count: { locationLabel: "desc" } },
      take: 12,
    }),
    listingIds.length > 0
      ? kf.kfListingCategory.groupBy({
          by: ["categoryId"],
          _count: { _all: true },
          where: { listingId: { in: listingIds } },
          orderBy: { _count: { categoryId: "desc" } },
          take: 12,
        })
      : Promise.resolve([]),
    kf.kfCategory.findMany({ select: { id: true, name: true, slug: true }, orderBy: { name: "asc" } }),
  ]);

  const catIds = categoryLinks.map((c) => c.categoryId);
  const cats =
    catIds.length > 0
      ? await kf.kfCategory.findMany({ where: { id: { in: catIds } }, select: { id: true, name: true } })
      : [];
  const catName = new Map(cats.map((c) => [c.id, c.name]));

  const categoriesWithListings = new Set(catIds);
  const emptyCategories = allCategories.filter((c) => !categoriesWithListings.has(c.id)).slice(0, 12);

  return {
    configured: true as const,
    generatedAt: new Date().toISOString(),
    topRegions: byRegion.map((r) => ({
      region: r.locationLabel || "Unknown",
      listings: r._count._all,
    })),
    topCategories: categoryLinks.map((c) => ({
      id: c.categoryId,
      name: catName.get(c.categoryId) ?? "Category",
      listings: c._count._all,
    })),
    emptyCategories,
  };
}

export async function getAdminMobileActivityData(window: AdminMobileGrowthWindow) {
  const guard = dbGuard();
  if (!guard.configured) return { configured: false as const };

  const kf = getKasiFindPrisma();
  const since = window === 7 ? daysAgo(7) : daysAgo(30);
  const audience = { createdAt: { gte: since } };

  const byType = await kf.kfAnalyticsEvent.groupBy({
    by: ["eventType"],
    _count: { _all: true },
    where: withAnalyticsAudience(audience),
  });

  const countFor = (type: string) => byType.find((r) => r.eventType === type)?._count._all ?? 0;

  return {
    configured: true as const,
    window,
    generatedAt: new Date().toISOString(),
    impressions: countFor("LISTING_IMPRESSION"),
    profileViews: countFor("LISTING_VIEW"),
    searches: countFor("SEARCH"),
    categoryBrowse: countFor("CATEGORY_BROWSE"),
    discoveryClicks: countFor("LISTING_DISCOVERY_CLICK"),
    nearbySectionViews: countFor("LISTING_NEARBY_SECTION_VIEW"),
    whatsappClicks: countFor("LISTING_CLICK_WHATSAPP"),
    phoneClicks: countFor("LISTING_CLICK_CALL"),
    directionsClicks: countFor("LISTING_CLICK_DIRECTIONS"),
    note: "Profile views are tracked opens; they are not the same as contact attempts.",
  };
}

export async function getAdminMobileHealthData(adminId: string) {
  const guard = dbGuard();
  if (!guard.configured) return { configured: false as const };

  const [uploads, notifications] = await Promise.all([
    getUploadStorageStatus().catch(() => null),
    listAdminNotifications({ adminId, limit: 8 }),
  ]);

  return {
    configured: true as const,
    generatedAt: new Date().toISOString(),
    uploads,
    recentAlerts: notifications.items,
  };
}

export async function getAdminMobileVerificationData() {
  const guard = dbGuard();
  if (!guard.configured) return { configured: false as const };

  const kf = getKasiFindPrisma();
  const [pending, approved, declined] = await Promise.all([
    kf.kfKasiVerifiedApplication.count({ where: { status: "PENDING" } }),
    kf.kfKasiVerifiedApplication.count({ where: { status: "APPROVED" } }),
    kf.kfKasiVerifiedApplication.count({ where: { status: "DECLINED" } }),
  ]);

  const recentPending = await kf.kfKasiVerifiedApplication.findMany({
    where: { status: "PENDING" },
    orderBy: { submittedAt: "desc" },
    take: 8,
    select: {
      id: true,
      submittedAt: true,
      listing: { select: { displayName: true } },
    },
  });

  return {
    configured: true as const,
    generatedAt: new Date().toISOString(),
    counts: { pending, approved, declined },
    recentPending: recentPending.map((r) => ({
      id: r.id,
      submittedAt: r.submittedAt.toISOString(),
      listingName: r.listing.displayName,
    })),
  };
}

export async function getAdminMobileProvidersData() {
  const guard = dbGuard();
  if (!guard.configured) return { configured: false as const };

  const kf = getKasiFindPrisma();
  const weekAgo = daysAgo(7);

  const [total, newWeek, withPublished, suspended] = await Promise.all([
    kf.kfUser.count({ where: { role: "PROVIDER" } }),
    kf.kfUser.count({ where: { role: "PROVIDER", createdAt: { gte: weekAgo } } }),
    kf.kfUser.count({ where: { role: "PROVIDER", listing: { isNot: null } } }),
    kf.kfUser.count({ where: { role: "PROVIDER", suspended: true } }),
  ]);

  return {
    configured: true as const,
    generatedAt: new Date().toISOString(),
    total,
    newWeek,
    withPublished,
    suspended,
  };
}