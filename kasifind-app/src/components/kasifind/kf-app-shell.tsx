"use client";

import type { ReactNode } from "react";
import { KfHelpTooltipProvider } from "@/components/kasifind/kf-help-tooltip";
import { KfToastProvider } from "@/components/kasifind/kf-toast";

export function KfAppShell({ children }: { children: ReactNode }) {
  return (
    <KfToastProvider>
      <KfHelpTooltipProvider>{children}</KfHelpTooltipProvider>
    </KfToastProvider>
  );
}
