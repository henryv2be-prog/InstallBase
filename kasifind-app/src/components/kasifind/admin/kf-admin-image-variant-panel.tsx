"use client";

import { useCallback, useState, useTransition } from "react";
import { ImageIcon, Loader2 } from "lucide-react";
import type { ListingImageVariantHealth } from "@/lib/kasifind/listing-image-backfill";
import {
  kfAdminBackfillListingImageVariants,
  kfAdminGetListingImageVariantHealth,
} from "@/lib/kasifind/admin-listing-image-backfill-actions";

type Props = {
  initialHealth: ListingImageVariantHealth | null;
  disabled?: boolean;
};

export function KfAdminImageVariantPanel({ initialHealth, disabled }: Props) {
  const [health, setHealth] = useState<ListingImageVariantHealth | null>(initialHealth);
  const [afterPath, setAfterPath] = useState<string | null>(null);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const [errorSamples, setErrorSamples] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const refreshHealth = useCallback(() => {
    startTransition(async () => {
      const res = await kfAdminGetListingImageVariantHealth();
      if ("health" in res && res.health) setHealth(res.health);
    });
  }, []);

  const runBatch = (formData: FormData) => {
    if (afterPath) formData.set("afterPath", afterPath);
    startTransition(async () => {
      setLastMessage(null);
      setErrorSamples([]);
      const res = await kfAdminBackfillListingImageVariants(formData);
      if ("error" in res && res.error) {
        setLastMessage(res.error);
        return;
      }
      if (!("result" in res) || !res.result) return;
      const r = res.result;
      setAfterPath(r.hasMore ? r.lastPath : null);
      const parts = [
        `Processed ${r.processed} listing photos.`,
        `${r.generatedVariantFiles} new variant files written.`,
      ];
      if (r.skippedVariantFiles > 0) parts.push(`${r.skippedVariantFiles} already existed.`);
      if (r.errors > 0) parts.push(`${r.errors} photo(s) still missing w400/w800.`);
      if (r.hasMore) parts.push("Run again to continue.");
      else if (!r.hasMore && r.errors > 0) {
        parts.push("Batch finished — re-upload or replace the files listed below.");
      } else if (!r.hasMore && r.errors === 0) {
        parts.push("Backfill queue complete for referenced uploads.");
      }
      setLastMessage(parts.join(" "));
      setErrorSamples(r.errorSamples ?? []);
      refreshHealth();
    });
  };

  if (!health) {
    return (
      <section className="kf-admin-inbox-section" aria-labelledby="admin-image-variants">
        <h3 id="admin-image-variants" className="kf-admin-inbox-section__title">
          Listing image variants
        </h3>
        <p className="text-sm text-[var(--kf-muted)]">Could not load variant stats. Try refresh when the database is available.</p>
      </section>
    );
  }

  const pct =
    health.originalsOnDisk > 0
      ? Math.round((health.withRequiredVariants / health.originalsOnDisk) * 100)
      : 100;

  return (
    <section className="kf-admin-inbox-section" aria-labelledby="admin-image-variants">
      <div className="kf-admin-inbox-section__head">
        <h3 id="admin-image-variants" className="kf-admin-inbox-section__title">
          <ImageIcon className="inline h-4 w-4 mr-1.5 opacity-80" aria-hidden />
          Listing image variants
        </h3>
        <p className="kf-admin-inbox-section__hint">
          Each listing photo needs <strong>.w400.webp</strong> and <strong>.w800.webp</strong> on disk.
          Run batches until &quot;need variants&quot; is zero (includes missing .w800 after rule updates).
        </p>
      </div>
      <div className="kf-admin-inbox-alert" role="status">
        <div className="grid gap-1 text-sm">
          <p>
            <strong>{health.withRequiredVariants}</strong> of <strong>{health.originalsOnDisk}</strong> on-disk
            originals have w400 + w800 ({pct}%).
          </p>
          <p className="text-[var(--kf-muted)]">
            {health.referencedOriginals} unique paths in the database · {health.withoutVariants} need
            variants · {health.originalsMissing} missing originals on disk
          </p>
          {health.needingVariantPaths.length > 0 ? (
            <details className="mt-2 text-xs text-[var(--kf-muted)]">
              <summary className="cursor-pointer font-medium text-[var(--kf-charcoal)]">
                Paths still missing w400/w800 ({health.withoutVariants})
              </summary>
              <ul className="mt-1 max-h-28 overflow-auto pl-4 list-disc">
                {health.needingVariantPaths.map((p) => (
                  <li key={p} className="break-all">
                    {p}
                  </li>
                ))}
              </ul>
              {health.withoutVariants > health.needingVariantPaths.length ? (
                <p className="mt-1">…and {health.withoutVariants - health.needingVariantPaths.length} more.</p>
              ) : null}
            </details>
          ) : null}
          {!health.variantsEnabled ? (
            <p className="text-[var(--kf-muted)]">
              Upload-time variants are disabled (KASIFIND_IMAGE_VARIANTS). New uploads will not get WebP
              files until re-enabled.
            </p>
          ) : null}
        </div>
      </div>
      <form
        className="mt-3 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          runBatch(new FormData(e.currentTarget));
        }}
      >
        <label className="text-sm">
          <span className="block font-medium mb-1">Batch size</span>
          <input
            name="limit"
            type="number"
            min={1}
            max={100}
            defaultValue={25}
            className="kf-input w-24"
            disabled={disabled || pending || !health.variantsEnabled}
          />
        </label>
        <button
          type="submit"
          className="kf-btn kf-btn-primary text-sm"
          disabled={disabled || pending || !health.variantsEnabled || health.withoutVariants === 0}
        >
          {pending ? (
            <>
              <Loader2 className="inline h-4 w-4 animate-spin mr-1" aria-hidden />
              Running…
            </>
          ) : (
            "Generate missing WebP batch"
          )}
        </button>
        <button
          type="button"
          className="kf-btn kf-btn-ghost text-sm"
          onClick={refreshHealth}
          disabled={pending}
        >
          Refresh stats
        </button>
      </form>
      {lastMessage ? (
        <p className="mt-2 text-sm text-[var(--kf-muted)]" role="status">
          {lastMessage}
        </p>
      ) : null}
      {errorSamples.length > 0 ? (
        <ul className="mt-2 space-y-1 text-xs text-[var(--kf-muted)]" aria-label="Backfill errors">
          {errorSamples.map((line) => (
            <li key={line} className="break-all rounded-md bg-[var(--kf-stone)] px-2 py-1">
              {line}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}