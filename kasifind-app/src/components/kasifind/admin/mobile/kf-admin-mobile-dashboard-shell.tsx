"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { KfAdminMobileDashNav } from "@/components/kasifind/admin/mobile/kf-admin-mobile-dash-nav";

type Props = {
  children: ReactNode;
  unreadNotificationCount?: number;
};

export function KfAdminMobileDashboardShell({
  children,
  unreadNotificationCount = 0,
}: Props) {
  return (
    <div className="kf-mobile-dash-shell">
      <header className="kf-mobile-dash-header">
        <div>
          <p className="kf-mobile-dash-kicker">KasiFind admin</p>
          <h1 className="kf-mobile-dash-title">Mobile dashboard</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/admin/notifications" className="kf-btn kf-btn-ghost relative min-h-10 px-2 text-xs">
            Alerts
            {unreadNotificationCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--kf-accent)] px-1 text-[0.65rem] font-bold text-white">
                {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
              </span>
            ) : null}
          </Link>
          <Link href="/admin" className="kf-btn kf-btn-outline min-h-10 px-2 text-xs">
            Desktop
          </Link>
        </div>
      </header>
      <main className="kf-mobile-dash-main">{children}</main>
      <KfAdminMobileDashNav />
    </div>
  );
}