"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { CircleHelp, X } from "lucide-react";

type HelpTooltipContextValue = {
  openId: string | null;
  setOpenId: (id: string | null) => void;
};

const HelpTooltipContext = createContext<HelpTooltipContextValue | null>(null);

export function KfHelpTooltipProvider({ children }: { children: ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const value = useMemo(() => ({ openId, setOpenId }), [openId]);

  return <HelpTooltipContext.Provider value={value}>{children}</HelpTooltipContext.Provider>;
}

export type KfHelpTooltipProps = {
  title: string;
  content: ReactNode;
  /** Optional link to /privacy or other trust page — shown below the body copy. */
  policyHref?: string;
  policyLabel?: string;
};

export function KfHelpTooltip({ title, content, policyHref, policyLabel = "Privacy Policy" }: KfHelpTooltipProps) {
  const tooltipId = useId();
  const ctx = useContext(HelpTooltipContext);
  const [localOpen, setLocalOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const managed = ctx != null;
  const open = managed ? ctx.openId === tooltipId : localOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (managed) {
        ctx.setOpenId(next ? tooltipId : null);
      } else {
        setLocalOpen(next);
      }
    },
    [ctx, managed, tooltipId]
  );

  const close = useCallback(() => setOpen(false), [setOpen]);

  const toggle = useCallback(() => {
    setOpen(!open);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, open]);

  useEffect(() => {
    if (!open) return undefined;
    const t = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>(".kf-help-tooltip-close")?.focus();
    }, 0);
    return () => window.clearTimeout(t);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="kf-help-tooltip-trigger"
        aria-label="More information"
        aria-expanded={open}
        aria-controls={open ? `${tooltipId}-panel` : undefined}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle();
        }}
      >
        <CircleHelp className="kf-help-tooltip-icon" aria-hidden />
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div className="kf-help-tooltip-root kf-dialog-root" role="presentation">
              <button
                type="button"
                className="kf-dialog-backdrop kf-dialog-backdrop--solid"
                aria-label="Close"
                onClick={close}
              />
              <div
                ref={panelRef}
                id={`${tooltipId}-panel`}
                className="kf-help-tooltip-panel kf-dialog-panel kf-dialog-panel--solid kf-animate-in"
                role="dialog"
                aria-modal="true"
                aria-labelledby={`${tooltipId}-title`}
              >
                <button
                  type="button"
                  className="kf-dialog-close kf-help-tooltip-close"
                  aria-label="Close"
                  onClick={close}
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
                <p id={`${tooltipId}-title`} className="kf-dialog-title">
                  {title}
                </p>
                <div className="kf-dialog-body kf-help-tooltip-body">
                  {typeof content === "string" && content.includes("\n\n")
                    ? content.split("\n\n").map((paragraph) => (
                        <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                      ))
                    : content}
                </div>
                {policyHref ? (
                  <p className="kf-help-tooltip-policy">
                    <Link href={policyHref} className="kf-link underline" onClick={close}>
                      {policyLabel}
                    </Link>
                  </p>
                ) : null}
                <div className="kf-dialog-actions">
                  <button type="button" className="kf-btn kf-btn-primary w-full" onClick={close}>
                    Got it
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

export function KfHelpLabel({
  children,
  ...tooltip
}: { children: ReactNode } & KfHelpTooltipProps) {
  return (
    <span className="kf-help-label">
      <span className="kf-help-label-text">{children}</span>
      <KfHelpTooltip {...tooltip} />
    </span>
  );
}

export function KfHelpLegend({
  children,
  ...tooltip
}: { children: ReactNode } & KfHelpTooltipProps) {
  return (
    <legend className="kf-label kf-help-legend">
      <span className="kf-help-legend-text">{children}</span>
      <KfHelpTooltip {...tooltip} />
    </legend>
  );
}

/** Alias for documentation that refers to HelpTooltip. */
export const HelpTooltip = KfHelpTooltip;