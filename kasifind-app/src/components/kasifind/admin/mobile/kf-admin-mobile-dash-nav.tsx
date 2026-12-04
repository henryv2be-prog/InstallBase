"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BadgeCheck, LayoutDashboard, MoreHorizontal, Users } from "lucide-react";

type Tab = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const TABS: Tab[] = [
  { href: "/admin/mobile", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/mobile/verification", label: "Verify", icon: BadgeCheck },
  { href: "/admin/mobile/providers", label: "Providers", icon: Users },
  { href: "/admin/mobile/growth", label: "Growth", icon: BarChart3 },
  { href: "/admin/mobile/more", label: "More", icon: MoreHorizontal },
];

export function KfAdminMobileDashNav() {
  const pathname = usePathname();

  return (
    <nav className="kf-mobile-dash-bottom-nav" aria-label="Mobile admin">
      {TABS.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`kf-mobile-dash-tab${active ? " kf-mobile-dash-tab--active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-5 w-5" aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}