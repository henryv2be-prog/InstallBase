"use client";

import type { ReactNode } from "react";
import { KfHelpTooltipProvider } from "@/components/kasifind/kf-help-tooltip";
import { KfPwaAnalytics } from "@/components/kasifind/kf-pwa-analytics";
import { KfToastProvider } from "@/components/kasifind/kf-toast";

export function KfAppShell({ children }: { children: ReactNode }) {
  return (
    <KfToastProvider>
      <KfHelpTooltipProvider>
        <KfPwaAnalytics />
        {children}
      </KfHelpTooltipProvider>
    </KfToastProvider>
  );
}
