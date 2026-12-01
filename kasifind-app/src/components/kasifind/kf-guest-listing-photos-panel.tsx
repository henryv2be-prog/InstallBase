"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { Building2, X } from "lucide-react";
import {
  MAX_LISTING_WORK_PHOTOS,
  planWorkPhotoUploads,
} from "@/lib/kasifind/listing-photo-limits";
import { KfHelpLabel, KfHelpTooltip } from "@/components/kasifind/kf-help-tooltip";
import { useKfToast } from "@/components/kasifind/kf-toast";
import { LISTING_WIZARD_HELP } from "@/lib/kasifind/listing-wizard-help-copy";
import type { GuestPendingPhotos } from "@/lib/kasifind/guest-listing-pending-photos";

type WorkPreview = { id: string; file: File; previewUrl: string };

function revokeObjectUrl(url: string) {
  if (url.startsWith("blob:")) URL.revokeObjectURL(url);
}

export function KfGuestListingPhotosPanel({
  pending,
  onChange,
}: {
  pending: GuestPendingPhotos;
  onChange: (next: GuestPendingPhotos) => void;
}) {
  const toast = useKfToast();
  const profileInputId = useId();
  const workInputId = useId();
  const workPreviewsRef = useRef<WorkPreview[]>([]);

  const workPreviews = useMemo(() => {
    for (const row of workPreviewsRef.current) {
      if (!pending.workFiles.includes(row.file)) revokeObjectUrl(row.previewUrl);
    }
    const next: WorkPreview[] = pending.workFiles.map((file) => {
      const existing = workPreviewsRef.current.find((r) => r.file === file);
      if (existing) return existing;
      return { id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file) };
    });
    workPreviewsRef.current = next;
    return next;
  }, [pending.workFiles]);

  const profilePreviewUrl = useMemo(() => {
    if (!pending.profileFile) return null;
    return URL.createObjectURL(pending.profileFile);
  }, [pending.profileFile]);

  useEffect(() => {
    return () => {
      if (profilePreviewUrl) revokeObjectUrl(profilePreviewUrl);
    };
  }, [profilePreviewUrl]);

  useEffect(() => {
    return () => {
      for (const row of workPreviewsRef.current) revokeObjectUrl(row.previewUrl);
    };
  }, []);

  const workCount = pending.workFiles.length;
  const atWorkLimit = workCount >= MAX_LISTING_WORK_PHOTOS;

  const onProfilePick = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") && !/\.(jpe?g|png|gif|webp)$/i.test(file.name)) {
      toast.error("Please choose a photo (JPG, PNG, WebP).");
      return;
    }
    onChange({ ...pending, profileFile: file });
  };

  const onWorkPick = (files: FileList | null) => {
    if (!files?.length) return;
    const { accepted, skippedNonImage, skippedOverLimit } = planWorkPhotoUploads(
      Array.from(files),
      workCount,
      0
    );
    if (skippedNonImage > 0) toast.error("Only image files (JPG, PNG, WebP) can be added as work photos.");
    if (skippedOverLimit > 0) toast.error("Maximum 12 work photos — extra files were not added.");
    if (accepted.length === 0) return;
    onChange({ ...pending, workFiles: [...pending.workFiles, ...accepted] });
  };

  return (
    <div className="kf-guest-listing-photos--wizard space-y-3">
      <p className="text-xs leading-snug text-[var(--kf-muted)]">
        Photos are saved when you create your free account on the last step.
      </p>

      <div className="kf-wizard-photos-card">
        <div className="kf-wizard-photos-card-section kf-wizard-photos-card-section--profile">
      <div className="kf-profile-photo-field--flow">
      <div className="kf-profile-photo-field">
        <div className="kf-profile-photo-preview">
          {profilePreviewUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profilePreviewUrl}
                alt=""
                className="kf-profile-photo-thumb"
              />
              <button
                type="button"
                className="kf-profile-photo-remove"
                aria-label="Remove company logo or profile photo"
                onClick={() => onChange({ ...pending, profileFile: null })}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </>
          ) : (
            <div className="kf-profile-photo-placeholder">
              <Building2 className="h-8 w-8 text-[var(--kf-sage)]" aria-hidden />
              <span className="text-xs text-[var(--kf-muted-soft)]">No photo yet</span>
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="kf-label mb-1">
            <KfHelpLabel
              title={LISTING_WIZARD_HELP.profilePhoto.title}
              content={LISTING_WIZARD_HELP.profilePhoto.content}
            >
              Company logo / profile photo
            </KfHelpLabel>
          </p>
          <p className="text-xs leading-relaxed text-[var(--kf-muted)]">
            Shown at the top of your listing — your logo, storefront, or a clear photo of you at work.
          </p>
          <label htmlFor={profileInputId} className="relative mt-3 block">
            <span className="kf-file-input">
              <input
                id={profileInputId}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  onProfilePick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {pending.profileFile ? "Replace logo or profile photo" : "Add logo or profile photo"}
            </span>
          </label>
        </div>
      </div>
      </div>
        </div>

        {workCount === 0 ? (
          <div className="kf-wizard-photos-card-section kf-wizard-photos-card-section--work">
            <p className="kf-wizard-photos-work-title">
              <span className="kf-wizard-photos-help-row">
                <span>Photos of your work</span>
                <KfHelpTooltip
                  title={LISTING_WIZARD_HELP.workPhotos.title}
                  content={LISTING_WIZARD_HELP.workPhotos.content}
                />
              </span>
            </p>
            <p className="kf-wizard-photos-work-hint">
              Pick several at once from your phone — finished jobs, team on site, or before &amp; after.
            </p>
            <div className="kf-work-photo-upload kf-work-photo-upload--wizard kf-wizard-work-upload-cta">
              <label htmlFor={workInputId} className="relative mt-0 block">
                <span className="kf-file-input">
                  <input
                    id={workInputId}
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={atWorkLimit}
                    onChange={(e) => {
                      onWorkPick(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  {atWorkLimit ? "Maximum work photos reached" : "Add work photos from your gallery"}
                </span>
              </label>
            </div>
          </div>
        ) : null}
      </div>

      {workCount > 0 ? (
        <>
          <p className="kf-wizard-cover-hint text-xs text-[var(--kf-muted)]">
            First work photo is your <strong>cover</strong> on search — tap <strong>Set cover</strong> to change it.
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {workPreviews.map((row, index) => {
              const isCover = index === 0;
              return (
                <li
                  key={row.id}
                  className={`kf-photo-thumb relative aspect-square overflow-hidden rounded-xl ring-1 ring-black/5${isCover ? " kf-photo-thumb--cover" : ""}`}
                >
                  {isCover ? <span className="kf-photo-cover-badge">Cover</span> : (
                    <button
                      type="button"
                      className="kf-photo-cover-set"
                      onClick={() => {
                        const files = [...pending.workFiles];
                        const from = files.indexOf(row.file);
                        if (from <= 0) return;
                        const [picked] = files.splice(from, 1);
                        if (!picked) return;
                        files.unshift(picked);
                        onChange({ ...pending, workFiles: files });
                      }}
                    >
                      Set cover
                    </button>
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={row.previewUrl} alt={`Work photo ${index + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    className="absolute right-1 top-1 z-[2] rounded-full bg-black/55 p-1 text-white"
                    aria-label={`Remove work photo ${index + 1}`}
                    onClick={() =>
                      onChange({
                        ...pending,
                        workFiles: pending.workFiles.filter((f) => f !== row.file),
                      })
                    }
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {workCount > 0 ? (
        <div className="kf-work-photo-upload kf-work-photo-upload--wizard">
          <label htmlFor={`${workInputId}-more`} className="relative mt-2 block">
            <span className="kf-file-input">
              <input
                id={`${workInputId}-more`}
                type="file"
                accept="image/*"
                multiple
                disabled={atWorkLimit}
                onChange={(e) => {
                  onWorkPick(e.target.files);
                  e.target.value = "";
                }}
              />
              {atWorkLimit ? "Maximum work photos reached" : "Add more work photos"}
            </span>
          </label>
        </div>
      ) : null}
    </div>
  );
}