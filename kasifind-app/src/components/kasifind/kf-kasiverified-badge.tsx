import { ShieldCheck } from "lucide-react";
import {
  KASI_VERIFIED_BADGE_LABEL,
  KASI_VERIFIED_EXPLANATION,
} from "@/lib/kasifind/kasi-verified-copy";

type Props = {
  compact?: boolean;
};

export function KfKasiVerifiedBadge({ compact = false }: Props) {
  const className = compact
    ? "kf-kasiverified-badge kf-kasiverified-badge--compact"
    : "kf-kasiverified-badge";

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