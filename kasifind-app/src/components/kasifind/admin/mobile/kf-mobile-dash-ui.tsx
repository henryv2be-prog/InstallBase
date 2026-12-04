import Link from "next/link";
import type { ReactNode } from "react";

export function KfMobileDashSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="kf-mobile-dash-section">
      <div className="kf-mobile-dash-section-head">
        <h2 className="kf-mobile-dash-section-title">{title}</h2>
        {description ? <p className="kf-mobile-dash-section-sub">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function KfMobileDashMetric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <h3 className="kf-mobile-dash-metric">
      <span className="kf-mobile-dash-metric-label">{label}</span>
      <span className="kf-mobile-dash-metric-value">{value}</span>
      {hint ? <span className="kf-mobile-dash-metric-hint">{hint}</span> : null}
    </h3>
  );
}

export function KfMobileDashActionLink({
  href,
  label,
  detail,
  badge,
  urgent,
}: {
  href: string;
  label: string;
  detail?: string;
  badge?: number;
  urgent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`kf-mobile-dash-action${urgent ? " kf-mobile-dash-action--urgent" : ""}`}
    >
      <span className="kf-mobile-dash-action-label">{label}</span>
      {detail ? <span className="kf-mobile-dash-action-detail">{detail}</span> : null}
      {badge !== undefined && badge > 0 ? (
        <span className="kf-mobile-dash-action-badge">{badge > 99 ? "99+" : badge}</span>
      ) : null}
    </Link>
  );
}

export function KfMobileDashEmpty({ children }: { children: ReactNode }) {
  return <p className="kf-mobile-dash-empty">{children}</p>;
}