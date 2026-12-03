import { ShieldCheck } from "lucide-react";
import {
  KASI_VERIFIED_BADGE_LABEL,
  KASI_VERIFIED_EXPLANATION,
} from "@/lib/kasifind/kasi-verified-copy";

type Props = {
  compact?: boolean;
  /** Pin on listing/card media (top-right), like the distance chip on the opposite corner. */
  overlay?: boolean;
};

export function KfKasiVerifiedBadge({ compact = false, overlay = false }: Props) {
  const className = [
    "kf-kasiverified-badge",
    compact ? "kf-kasiverified-badge--compact" : "",
    overlay ? "kf-kasiverified-badge--overlay" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      className={className}
      title={KASI_VERIFIED_EXPLANATION}
      aria-label={`${KASI_VERIFIED_BADGE_LABEL}. ${KASI_VERIFIED_EXPLANATION}`}
    >
      <ShieldCheck className="kf-kasiverified-badge-icon" aria-hidden />
      <span aria-hidden>{KASI_VERIFIED_BADGE_LABEL}</span>
    </span>
  );
}