"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  classifyCoarsePlatform,
  formatPwaPlatformRegionLabel,
  isCustomerPwaAnalyticsPath,
  isPwaStandaloneMode,
  KF_PWA_STANDALONE_SESSION_KEY,
  shouldRecordStandaloneSession,
  standaloneSessionMarkerAfterRecord,
} from "@/lib/kasifind/pwa-analytics";
import { trackKfEvent } from "@/lib/kasifind/track-client";

function readStandaloneDisplayMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}

function readNavigatorStandalone(): boolean | undefined {
  if (typeof navigator === "undefined") return undefined;
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone;
  return standalone === true ? true : undefined;
}

function markStandaloneSessionRecorded(): void {
  try {
    sessionStorage.setItem(KF_PWA_STANDALONE_SESSION_KEY, standaloneSessionMarkerAfterRecord());
  } catch {
    /* ignore */
  }
}

function hasRecordedStandaloneSession(): boolean {
  try {
    return !shouldRecordStandaloneSession(sessionStorage.getItem(KF_PWA_STANDALONE_SESSION_KEY));
  } catch {
    return false;
  }
}

export function KfPwaAnalytics() {
  const pathname = usePathname();
  const installListenerAttached = useRef(false);
  const standaloneChecked = useRef(false);

  const enabled = isCustomerPwaAnalyticsPath(pathname);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const regionLabel = formatPwaPlatformRegionLabel(
      classifyCoarsePlatform(navigator.userAgent)
    );

    if (!installListenerAttached.current) {
      installListenerAttached.current = true;
      const onInstalled = () => {
        trackKfEvent("PWA_INSTALL_CONFIRMED", { regionLabel });
      };
      window.addEventListener("appinstalled", onInstalled);
      return () => {
        window.removeEventListener("appinstalled", onInstalled);
        installListenerAttached.current = false;
      };
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (standaloneChecked.current) return;
    if (hasRecordedStandaloneSession()) {
      standaloneChecked.current = true;
      return;
    }

    const standalone = isPwaStandaloneMode({
      displayModeStandalone: readStandaloneDisplayMode(),
      navigatorStandalone: readNavigatorStandalone(),
    });
    standaloneChecked.current = true;
    if (!standalone) return;

    const regionLabel = formatPwaPlatformRegionLabel(
      classifyCoarsePlatform(navigator.userAgent)
    );
    markStandaloneSessionRecorded();
    trackKfEvent("PWA_STANDALONE_SESSION", { regionLabel });
  }, [enabled]);

  return null;
}