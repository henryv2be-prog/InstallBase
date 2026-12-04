"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { formatKfDateTime } from "@/lib/kasifind/format-datetime";
import { kfAdminDecideKasiVerifiedApplication } from "@/lib/kasifind/kasiverified-admin-actions";

export type AdminKasiVerifiedDetailView = {
  id: string;
  status: string;
  submittedAt: Date;
  reviewedAt: Date | null;
  declineNote: string | null;
  socialFacebook: string | null;
  socialInstagram: string | null;
  socialWebsite: string | null;
  socialOther: string | null;
  listing: {
    id: string;
    displayName: string;
    kasiVerified: boolean;
    status: string;
    moderationStatus: string;
  };
  user: { id: string; email: string; name: string | null };
  references: { id: string; fullName: string; phone: string; sortOrder: number }[];
  documents: {
    id: string;
    kind: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
  }[];
  reviewer: { id: string; name: string | null; email: string } | null;
};

function docHref(documentId: string) {
  return `/api/admin/kasiverified/document?documentId=${encodeURIComponent(documentId)}`;
}

function SocialRow({ label, url }: { label: string; url: string | null }) {
  if (!url) return null;
  return (
    <p className="text-sm">
      <span className="font-semibold text-[var(--kf-charcoal)]">{label}: </span>
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-[var(--kf-forest)] underline">
        {url}
      </a>
    </p>
  );
}

export function KfAdminKasiVerifiedDetail({ application }: { application: AdminKasiVerifiedDetailView }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [declineNote, setDeclineNote] = useState("");
  const [pending, startTransition] = useTransition();

  const identity = application.documents.filter((d) => d.kind === "IDENTITY");
  const supporting = application.documents.filter((d) => d.kind === "SUPPORTING");
  const isPending = application.status === "PENDING";

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--kf-muted)]">
          KasiVerified application
        </p>
        <h1 className="mt-1 text-xl font-bold text-[var(--kf-charcoal)]">{application.listing.displayName}</h1>
        <p className="mt-1 text-sm text-[var(--kf-muted)]">
          Submitted {formatKfDateTime(application.submittedAt)} · Status:{" "}
          <strong>{application.status}</strong>
        </p>
        {application.reviewedAt ? (
          <p className="text-sm text-[var(--kf-muted)]">
            Reviewed {formatKfDateTime(application.reviewedAt)}
            {application.reviewer?.email ? ` by ${application.reviewer.email}` : ""}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link href={`/admin/listings/${application.listing.id}`} className="font-semibold text-[var(--kf-forest)] underline">
            Open listing
          </Link>
          <Link href={`/admin/users/${application.user.id}`} className="font-semibold text-[var(--kf-muted)] underline">
            Provider account
          </Link>
        </div>
      </header>

      <section className="kf-card space-y-2 p-4">
        <h2 className="text-sm font-semibold text-[var(--kf-charcoal)]">Provider</h2>
        <p className="text-sm text-[var(--kf-muted)]">
          {application.user.name ?? "—"} · {application.user.email}
        </p>
        <p className="text-xs text-[var(--kf-muted)]">
          Listing badge: {application.listing.kasiVerified ? "KasiVerified on" : "Not verified on listing"}
        </p>
      </section>

      <section className="kf-card space-y-3 p-4">
        <h2 className="text-sm font-semibold text-[var(--kf-charcoal)]">Client references</h2>
        <ul className="space-y-2">
          {application.references.map((ref, i) => (
            <li key={ref.id} className="rounded-lg bg-[var(--kf-stone)]/40 px-3 py-2 text-sm">
              <p className="font-semibold">Reference {i + 1}</p>
              <p>{ref.fullName}</p>
              <p className="tabular-nums text-[var(--kf-muted)]">{ref.phone}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="kf-card space-y-2 p-4">
        <h2 className="text-sm font-semibold text-[var(--kf-charcoal)]">Online presence</h2>
        <SocialRow label="Facebook" url={application.socialFacebook} />
        <SocialRow label="Instagram" url={application.socialInstagram} />
        <SocialRow label="Website" url={application.socialWebsite} />
        <SocialRow label="Other" url={application.socialOther} />
        {!application.socialFacebook &&
        !application.socialInstagram &&
        !application.socialWebsite &&
        !application.socialOther ? (
          <p className="text-sm text-[var(--kf-muted)]">None provided.</p>
        ) : null}
      </section>

      <section className="kf-card space-y-3 p-4">
        <h2 className="text-sm font-semibold text-[var(--kf-charcoal)]">Documents</h2>
        <p className="text-xs text-[var(--kf-muted)]">Admin-only secure download. Never share publicly.</p>
        <span className="text-xs font-semibold uppercase text-[var(--kf-muted)]">Identity</span>
        <ul className="space-y-1">
          {identity.map((d) => (
            <li key={d.id}>
              <a href={docHref(d.id)} className="text-sm font-medium text-[var(--kf-forest)] underline" target="_blank" rel="noopener noreferrer">
                {d.originalName}
              </a>
            </li>
          ))}
        </ul>
        {supporting.length > 0 ? (
          <>
            <span className="text-xs font-semibold uppercase text-[var(--kf-muted)]">Supporting</span>
            <ul className="space-y-1">
              {supporting.map((d) => (
                <li key={d.id}>
                  <a href={docHref(d.id)} className="text-sm font-medium text-[var(--kf-forest)] underline" target="_blank" rel="noopener noreferrer">
                    {d.originalName}
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-[var(--kf-muted)]">No supporting documents.</p>
        )}
      </section>

      {application.declineNote ? (
        <section className="kf-card p-4">
          <h2 className="text-sm font-semibold text-[var(--kf-charcoal)]">Decline note</h2>
          <p className="mt-2 text-sm text-[var(--kf-muted)]">{application.declineNote}</p>
        </section>
      ) : null}

      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      {isPending ? (
        <section className="kf-card space-y-3 p-4">
          <h2 className="text-sm font-semibold text-[var(--kf-charcoal)]">Decision</h2>
          <p className="text-sm text-[var(--kf-muted)]">
            Approving enables the existing KasiVerified badge on the listing. You can still toggle verification
            manually on the listing later.
          </p>
          <label className="kf-label block text-sm">
            Decline note <span className="font-normal">(optional, shown to provider)</span>
            <textarea
              className="kf-input mt-1 min-h-[4rem] w-full"
              value={declineNote}
              onChange={(e) => setDeclineNote(e.target.value)}
              maxLength={2000}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="kf-btn kf-btn-primary text-sm"
              disabled={pending}
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  const fd = new FormData();
                  fd.set("applicationId", application.id);
                  fd.set("decision", "APPROVED");
                  const result = await kfAdminDecideKasiVerifiedApplication(fd);
                  if ("error" in result && result.error) {
                    setError(result.error);
                    return;
                  }
                  router.refresh();
                });
              }}
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Approve & enable badge
            </button>
            <button
              type="button"
              className="kf-btn kf-btn-secondary text-sm"
              disabled={pending}
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  const fd = new FormData();
                  fd.set("applicationId", application.id);
                  fd.set("decision", "DECLINED");
                  fd.set("declineNote", declineNote);
                  const result = await kfAdminDecideKasiVerifiedApplication(fd);
                  if ("error" in result && result.error) {
                    setError(result.error);
                    return;
                  }
                  router.refresh();
                });
              }}
            >
              Decline
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}