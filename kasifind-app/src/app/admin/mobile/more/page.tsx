import Link from "next/link";
import { requireAdminPage } from "@/lib/kasifind/admin-guard";
import {
  getAdminMobileActivityData,
  getAdminMobileCoverageData,
  getAdminMobileHealthData,
} from "@/lib/kasifind/admin-mobile-dashboard";
import {
  KfMobileDashActionLink,
  KfMobileDashEmpty,
  KfMobileDashMetric,
  KfMobileDashSection,
} from "@/components/kasifind/admin/mobile/kf-mobile-dash-ui";
import { formatKfDateTime } from "@/lib/kasifind/format-datetime";

export const dynamic = "force-dynamic";

export const metadata = { title: "More · Mobile admin" };

const n = (v: number) => new Intl.NumberFormat("en-ZA").format(v);

export default async function AdminMobileMorePage() {
  const user = await requireAdminPage();
  const [coverage, activity, health] = await Promise.all([
    getAdminMobileCoverageData(),
    getAdminMobileActivityData(7),
    getAdminMobileHealthData(user.id),
  ]);

  if (!coverage.configured || !activity.configured || !health.configured) {
    return <KfMobileDashEmpty>Database not configured.</KfMobileDashEmpty>;
  }

  return (
    <div className="kf-mobile-dash-stack">
      <KfMobileDashSection title="Market coverage" description="Where providers are listed today.">
        {coverage.topRegions.length === 0 && coverage.topCategories.length === 0 ? (
          <KfMobileDashEmpty>No published listings to summarise yet.</KfMobileDashEmpty>
        ) : (
          <>
            {coverage.topRegions.length > 0 ? (
              <ul className="kf-mobile-dash-simple-list">
                {coverage.topRegions.map((r) => (
                  <li key={r.region}>
                    <span>{r.region}</span>
                    <strong>{n(r.listings)}</strong>
                  </li>
                ))}
              </ul>
            ) : null}
            {coverage.topCategories.length > 0 ? (
              <>
                <p className="kf-mobile-dash-list-heading">Top categories</p>
                <ul className="kf-mobile-dash-simple-list">
                  {coverage.topCategories.map((c) => (
                    <li key={c.id}>
                      <span>{c.name}</span>
                      <strong>{n(c.listings)}</strong>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {coverage.emptyCategories.length > 0 ? (
              <p className="kf-mobile-dash-note mt-2">
                Categories with no published listings yet:{" "}
                {coverage.emptyCategories.map((c) => c.name).join(", ")}
              </p>
            ) : null}
          </>
        )}
      </KfMobileDashSection>

      <KfMobileDashSection title="Customer activity (7 days)">
        <p className="kf-mobile-dash-note">{activity.note}</p>
        <div className="kf-mobile-dash-metric-grid">
          <KfMobileDashMetric label="Impressions" value={n(activity.impressions)} />
          <KfMobileDashMetric label="Profile views" value={n(activity.profileViews)} />
          <KfMobileDashMetric label="Searches" value={n(activity.searches)} />
          <KfMobileDashMetric label="WhatsApp taps" value={n(activity.whatsappClicks)} />
          <KfMobileDashMetric label="Phone taps" value={n(activity.phoneClicks)} />
          <KfMobileDashMetric label="Directions" value={n(activity.directionsClicks)} />
        </div>
      </KfMobileDashSection>

      <KfMobileDashSection title="Platform health">
        <p className="kf-mobile-dash-note">
          Refreshed {formatKfDateTime(health.generatedAt)}
        </p>
        {health.uploads ? (
          <p className="kf-mobile-dash-note">
            Upload storage: {health.uploads.writable ? "writable" : "check required"}
            {health.uploads.configured ? "" : " · UPLOAD_DIR not set"}
          </p>
        ) : (
          <KfMobileDashEmpty>Upload status unavailable.</KfMobileDashEmpty>
        )}
        {health.recentAlerts.length > 0 ? (
          <ul className="kf-mobile-dash-list">
            {health.recentAlerts.map((alert) => (
              <li key={alert.id}>
                <Link href={alert.deepLink || "/admin/notifications"} className="kf-mobile-dash-list-link">
                  <span className="font-semibold">{alert.title}</span>
                  <span className="text-xs text-[var(--kf-muted)]">
                    {formatKfDateTime(alert.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <KfMobileDashEmpty>No recent admin alerts.</KfMobileDashEmpty>
        )}
      </KfMobileDashSection>

      <KfMobileDashSection title="Shortcuts">
        <div className="kf-mobile-dash-action-list">
          <KfMobileDashActionLink href="/admin/mobile/growth" label="Growth charts" />
          <KfMobileDashActionLink href="/admin/events" label="Analytics event log" />
          <KfMobileDashActionLink href="/admin/provider-performance" label="Provider performance" />
          <KfMobileDashActionLink href="/admin" label="Full desktop admin" />
        </div>
      </KfMobileDashSection>
    </div>
  );
}