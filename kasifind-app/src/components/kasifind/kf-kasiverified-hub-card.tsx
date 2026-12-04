import Link from "next/link";
import { BadgeCheck, Clock, FileWarning, Shield } from "lucide-react";
import { KfKasiVerifiedBadge } from "@/components/kasifind/kf-kasiverified-badge";
import type { KasiVerifiedHubState } from "@/lib/kasifind/kasiverified-application";
import { KASI_VERIFIED_EXPLANATION } from "@/lib/kasifind/kasi-verified-copy";

type Props = {
  state: KasiVerifiedHubState;
};

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function KfKasiVerifiedHubCard({ state }: Props) {
  if (state.kind === "verified") {
    return (
      <section className="kf-card p-4 sm:p-5" aria-labelledby="kf-hub-kasiverified-title">
        <div className="flex flex-wrap items-start gap-3">
          <span className="rounded-xl bg-[var(--kf-mint)]/30 p-2 text-[var(--kf-forest)]" aria-hidden>
            <BadgeCheck className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="kf-hub-kasiverified-title" className="text-base font-semibold text-[var(--kf-charcoal)]">
              KasiVerified
            </h2>
            <p className="mt-1 text-sm text-[var(--kf-muted)]">{KASI_VERIFIED_EXPLANATION}</p>
            <div className="mt-3">
              <KfKasiVerifiedBadge />
            </div>
            <p className="mt-2 text-xs text-[var(--kf-muted)]">
              Your listing shows the KasiVerified badge. Admin may adjust verification at any time.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (state.kind === "pending") {
    return (
      <section className="kf-card p-4 sm:p-5" aria-labelledby="kf-hub-kasiverified-title">
        <div className="flex flex-wrap items-start gap-3">
          <span className="rounded-xl bg-amber-100 p-2 text-amber-800" aria-hidden>
            <Clock className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="kf-hub-kasiverified-title" className="text-base font-semibold text-[var(--kf-charcoal)]">
              KasiVerified application
            </h2>
            <p className="mt-1 text-sm text-[var(--kf-muted)]">
              Submitted {formatDate(state.submittedAt)}. Our team will review your documents and references.
              Approval is not guaranteed.
            </p>
            <p className="mt-2 text-sm font-semibold text-amber-800">Status: Pending review</p>
            <Link
              href="/account/kasiverified"
              className="kf-btn kf-btn-secondary mt-4 inline-flex text-sm"
            >
              View application
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const declinedNote =
    state.kind === "declined" ? (
      <>
        <p className="mt-2 text-sm font-semibold text-[var(--kf-charcoal)]">Previous application: Declined</p>
        {state.declineNote ? (
          <p className="mt-1 text-sm text-[var(--kf-muted)]">{state.declineNote}</p>
        ) : null}
        <p className="mt-2 text-sm text-[var(--kf-muted)]">
          You may submit a new application with updated information.
        </p>
      </>
    ) : null;

  return (
    <section className="kf-card p-4 sm:p-5" aria-labelledby="kf-hub-kasiverified-title">
      <div className="flex flex-wrap items-start gap-3">
        <span className="rounded-xl bg-[var(--kf-stone)] p-2 text-[var(--kf-forest)]" aria-hidden>
          {state.kind === "declined" ? (
            <FileWarning className="h-6 w-6" />
          ) : (
            <Shield className="h-6 w-6" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="kf-hub-kasiverified-title" className="text-base font-semibold text-[var(--kf-charcoal)]">
            Apply for KasiVerified
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--kf-muted)]">
            Free during our pilot. We verify identity, contact details and genuine client references case
            by case. This is not a guarantee of workmanship or future conduct.
          </p>
          {declinedNote}
          <Link href="/account/kasiverified" className="kf-btn kf-btn-primary mt-4 inline-flex text-sm">
            Apply for KasiVerified
          </Link>
        </div>
      </div>
    </section>
  );
}