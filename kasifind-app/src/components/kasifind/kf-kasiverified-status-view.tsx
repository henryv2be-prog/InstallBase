import { formatKfDateTime } from "@/lib/kasifind/format-datetime";

type Props = {
  status: "PENDING" | "APPROVED" | "DECLINED";
  submittedAt: Date;
  reviewedAt: Date | null;
  declineNote: string | null;
  documentNames: string[];
  referenceCount: number;
};

export function KfKasiVerifiedStatusView({
  status,
  submittedAt,
  reviewedAt,
  declineNote,
  documentNames,
  referenceCount,
}: Props) {
  return (
    <div className="kf-card space-y-3 p-4">
      <h2 className="text-base font-semibold text-[var(--kf-charcoal)]">Your application</h2>
      <p className="text-sm text-[var(--kf-muted)]">
        Submitted {formatKfDateTime(submittedAt)} · <strong>{status}</strong>
      </p>
      {reviewedAt ? (
        <p className="text-sm text-[var(--kf-muted)]">Reviewed {formatKfDateTime(reviewedAt)}</p>
      ) : null}
      {status === "PENDING" ? (
        <p className="text-sm leading-relaxed text-[var(--kf-muted)]">
          Our team is reviewing your documents and {referenceCount} references. We&apos;ll update your
          Business hub when a decision is made.
        </p>
      ) : null}
      {declineNote ? (
        <p className="rounded-lg bg-[var(--kf-stone)]/50 p-3 text-sm text-[var(--kf-charcoal)]">
          {declineNote}
        </p>
      ) : null}
      <ul className="text-sm text-[var(--kf-muted)]">
        {documentNames.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  );
}