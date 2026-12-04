import { formatKfDateTime } from "@/lib/kasifind/format-datetime";
import type { getAdminMobileOverviewData } from "@/lib/kasifind/admin-mobile-dashboard";
import {
  KfMobileDashActionLink,
  KfMobileDashMetric,
  KfMobileDashSection,
} from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";

const n = (v: number) => new Intl.NumberFormat("en-ZA").format(v);

type Data = NonNullable<Awaited<ReturnType<typeof getAdminMobileOverviewData>>> & {
  configured: true;
};

export function KfAdminMobileOverview({ data }: { data: Data }) {
  const { overview, attention, generatedAt } = data;

  return (
    <div className="kf-mobile-dash-stack">
      <p className="kf-mobile-dash-updated">Updated {formatKfDateTime(generatedAt)}</p>

      <KfMobileDashSection
        title="Needs attention"
        description={
          attention.total > 0
            ? `${n(attention.total)} items waiting for you`
            : "You are up to date on the queues we track."
        }
      >
        <div className="kf-mobile-dash-action-list">
          <KfMobileDashActionLink
            href="/admin/kasiverified"
            label="KasiVerified applications"
            detail="Pending review"
            badge={attention.kasiVerifiedPending}
            urgent={attention.kasiVerifiedPending > 0}
          />
          <KfMobileDashActionLink
            href="/admin/reports"
            label="Listing moderation"
            detail="Awaiting approval"
            badge={attention.pendingModeration}
            urgent={attention.pendingModeration > 0}
          />
          <KfMobileDashActionLink
            href="/admin/reports?tab=reports"
            label="Open reports"
            detail="Flagged listings"
            badge={attention.openReports}
            urgent={attention.openReports > 0}
          />
          <KfMobileDashActionLink
            href="/admin/listing-assistance"
            label="Listing assistance"
            detail="Provider support queue"
            badge={attention.assistancePending + attention.assistanceInProgress}
          />
          <KfMobileDashActionLink
            href="/admin/notifications"
            label="Admin alerts"
            detail="Unread notifications"
            badge={attention.unreadAlerts}
          />
        </div>
      </KfMobileDashSection>

      <KfMobileDashSection title="Platform overview" description="Live counts from KasiFind data.">
        <div className="kf-mobile-dash-metric-grid">
          <KfMobileDashMetric label="Active listings" value={n(overview.publishedListings)} />
          <KfMobileDashMetric label="Providers" value={n(overview.totalProviders)} />
          <KfMobileDashMetric label="New today" value={n(overview.newListingsToday)} />
          <KfMobileDashMetric label="New (7 days)" value={n(overview.newListings7)} />
          <KfMobileDashMetric label="New (30 days)" value={n(overview.newListings30)} />
          <KfMobileDashMetric label="KasiVerified" value={n(overview.kasiVerifiedProviders)} />
          <KfMobileDashMetric
            label="Unique visitors (7d)"
            value={n(overview.uniqueVisitors7)}
            hint="Excludes admin browsing"
          />
          <KfMobileDashMetric
            label="Profile views (7d)"
            value={n(overview.profileViews7)}
            hint="Tracked opens, not contacts"
          />
        </div>
      </KfMobileDashSection>

      <KfMobileDashSection title="Quick actions">
        <div className="kf-mobile-dash-action-list">
          <KfMobileDashActionLink href="/admin/users" label="Manage providers" />
          <KfMobileDashActionLink href="/admin/kasiverified" label="Review KasiVerified" />
          <KfMobileDashActionLink href="/admin/notifications" label="View alerts" />
          <KfMobileDashActionLink href="/admin/categories" label="Manage categories" />
          <KfMobileDashActionLink href="/admin/analytics" label="Open analytics" />
          <KfMobileDashActionLink href="/admin" label="Full desktop admin" />
        </div>
      </KfMobileDashSection>
    </div>
  );
}