import Link from "next/link";
import type { KfKasiVerifiedApplicationStatus } from "@/generated/prisma/enums";
import { formatKfDateTime } from "@/lib/kasifind/format-datetime";
import type { AdminKasiVerifiedListParams } from "@/lib/kasifind/admin-kasiverified-page-data";

type Row = {
  id: string;
  status: KfKasiVerifiedApplicationStatus;
  submittedAt: Date;
  reviewedAt: Date | null;
  listing: { id: string; displayName: string };
  user: { id: string; email: string; name: string | null };
};

type Props = {
  rows: Row[];
  listParams: AdminKasiVerifiedListParams;
  selectedId: string | null;
  total: number;
  page: number;
  pageSize: number;
  pendingCount: number;
};

const TABS: { status: AdminKasiVerifiedListParams["status"]; label: string }[] = [
  { status: "PENDING", label: "Pending" },
  { status: "APPROVED", label: "Approved" },
  { status: "DECLINED", label: "Declined" },
  { status: "ALL", label: "All" },
];

function buildHref(status: AdminKasiVerifiedListParams["status"], page = 1) {
  const q = new URLSearchParams();
  if (status !== "PENDING") q.set("status", status);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/admin/kasiverified?${s}` : "/admin/kasiverified";
}

export function KfAdminKasiVerifiedQueue({
  rows,
  listParams,
  selectedId,
  total,
  page,
  pageSize,
  pendingCount,
}: Props) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Application status">
        {TABS.map((tab) => {
          const active = listParams.status === tab.status;
          return (
            <Link
              key={tab.status}
              href={buildHref(tab.status)}
              role="tab"
              aria-selected={active}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                active
                  ? "bg-[var(--kf-forest)] text-white"
                  : "bg-[var(--kf-stone)] text-[var(--kf-charcoal)]"
              }`}
            >
              {tab.label}
              {tab.status === "PENDING" && pendingCount > 0 ? ` (${pendingCount})` : ""}
            </Link>
          );
        })}
      </div>

      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {rows.length === 0 ? (
          <li className="kf-card p-4 text-sm text-[var(--kf-muted)]">No applications in this view.</li>
        ) : (
          rows.map((row) => {
            const active = selectedId === row.id;
            return (
              <li key={row.id}>
                <Link
                  href={`/admin/kasiverified/${row.id}${listParams.status !== "PENDING" ? `?status=${listParams.status}` : ""}`}
                  className={`block rounded-xl border px-3 py-2 text-sm transition-colors ${
                    active
                      ? "border-[var(--kf-forest)] bg-[var(--kf-mint)]/20"
                      : "border-transparent bg-white hover:bg-[var(--kf-stone)]/50"
                  }`}
                >
                  <p className="font-semibold text-[var(--kf-charcoal)]">{row.listing.displayName}</p>
                  <p className="text-xs text-[var(--kf-muted)]">
                    {row.status} · {formatKfDateTime(row.submittedAt)}
                  </p>
                </Link>
              </li>
            );
          })
        )}
      </ul>

      {pageCount > 1 ? (
        <div className="flex items-center justify-between text-xs text-[var(--kf-muted)]">
          <span>
            Page {page} of {pageCount}
          </span>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={buildHref(listParams.status, page - 1)} className="underline">
                Previous
              </Link>
            ) : null}
            {page < pageCount ? (
              <Link href={buildHref(listParams.status, page + 1)} className="underline">
                Next
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}