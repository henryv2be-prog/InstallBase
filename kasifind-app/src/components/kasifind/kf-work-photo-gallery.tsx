"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Loader2, X, ZoomIn } from "lucide-react";
import { KfListingImage } from "@/components/kasifind/kf-listing-image";
import { bindPhotoLightboxPageLock } from "@/components/kasifind/kf-photo-lightbox-lock";
import { KfPhotoLightboxZoomImage } from "@/components/kasifind/kf-photo-lightbox-zoom-image";

export type KfWorkPhotoItem = {
  id?: string;
  src: string;
  alt?: string;
};

type Props = {
  photos: KfWorkPhotoItem[];
  className?: string;
  priorityFirst?: boolean;
  coverPhotoKey?: string | null;
  onSetCoverPhoto?: (photoKey: string) => void;
  settingCoverPhotoKey?: string | null;
  onRemovePhoto?: (photoId: string) => void;
  removingPhotoId?: string | null;
  removeDisabled?: boolean;
};

export function KfWorkPhotoGallery({
  photos,
  className = "",
  priorityFirst = false,
  coverPhotoKey = null,
  onSetCoverPhoto,
  settingCoverPhotoKey = null,
  onRemovePhoto,
  removingPhotoId = null,
  removeDisabled = false,
}: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  const close = useCallback(() => setOpenIndex(null), []);

  const goPrev = useCallback(() => {
    setOpenIndex((i) => {
      if (i === null || photos.length < 2) return i;
      return (i - 1 + photos.length) % photos.length;
    });
  }, [photos.length]);

  const goNext = useCallback(() => {
    setOpenIndex((i) => {
      if (i === null || photos.length < 2) return i;
      return (i + 1) % photos.length;
    });
  }, [photos.length]);

  useEffect(() => {
    if (openIndex === null) return;
    return bindPhotoLightboxPageLock();
  }, [openIndex]);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIndex, close, goPrev, goNext]);

  if (photos.length === 0) return null;

  const active = openIndex !== null ? photos[openIndex] : null;

  return (
    <>
      <ul className={`kf-work-photo-grid ${className}`.trim()}>
        {photos.map((photo, index) => {
          const key = photo.id ?? photo.src;
          const isCover = coverPhotoKey != null ? key === coverPhotoKey : index === 0;
          return (
          <li key={key} className={`kf-photo-thumb${isCover ? " kf-photo-thumb--cover" : ""}`}>
            {isCover ? (
              <span className="kf-photo-cover-badge">Cover</span>
            ) : onSetCoverPhoto && key ? (
              <button
                type="button"
                className="kf-photo-cover-set"
                disabled={removeDisabled || settingCoverPhotoKey === key}
                onClick={(e) => {
                  e.stopPropagation();
                  onSetCoverPhoto(key);
                }}
              >
                {settingCoverPhotoKey === key ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                ) : (
                  "Set cover"
                )}
              </button>
            ) : null}
            <button
              type="button"
              className="kf-work-photo-open"
              aria-label={`View work photo ${index + 1} of ${photos.length} full size`}
              onClick={() => setOpenIndex(index)}
            >
              <KfListingImage
                src={photo.src}
                alt={photo.alt ?? ""}
                widthIntent="thumb"
                className="aspect-square w-full object-cover"
                priority={priorityFirst && index === 0}
              />
              <span className="kf-work-photo-zoom-hint" aria-hidden>
                <ZoomIn className="h-4 w-4" />
              </span>
            </button>
            {onRemovePhoto && photo.id ? (
              <button
                type="button"
                className="kf-photo-remove"
                aria-label="Remove photo"
                disabled={removeDisabled || removingPhotoId === photo.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemovePhoto(photo.id!);
                }}
              >
                {removingPhotoId === photo.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <X className="h-4 w-4" aria-hidden />
                )}
              </button>
            ) : null}
          </li>
        );
        })}
      </ul>

      {active && openIndex !== null && portalReady
        ? createPortal(
            <div className="kf-photo-lightbox" role="presentation">
              <button
                type="button"
                className="kf-photo-lightbox-backdrop"
                aria-label="Close enlarged photo"
                onClick={close}
              />
              <div
                className="kf-photo-lightbox-panel"
                role="dialog"
                aria-modal="true"
                aria-label="Enlarged work photo"
              >
                <button type="button" className="kf-photo-lightbox-close" aria-label="Close" onClick={close}>
                  <X className="h-6 w-6" aria-hidden />
                </button>
                {photos.length > 1 ? (
                  <>
                    <button
                      type="button"
                      className="kf-photo-lightbox-nav kf-photo-lightbox-nav--prev"
                      aria-label="Previous photo"
                      onClick={goPrev}
                    >
                      <ChevronLeft className="h-7 w-7" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="kf-photo-lightbox-nav kf-photo-lightbox-nav--next"
                      aria-label="Next photo"
                      onClick={goNext}
                    >
                      <ChevronRight className="h-7 w-7" aria-hidden />
                    </button>
                    <p className="kf-photo-lightbox-counter">
                      {openIndex + 1} / {photos.length}
                    </p>
                  </>
                ) : null}
                <KfPhotoLightboxZoomImage
                  src={active.src}
                  alt={active.alt ?? "Work photo"}
                  resetKey={`${openIndex}:${active.src}`}
                />
                <p className="kf-photo-lightbox-zoom-hint">Pinch or double-tap to zoom</p>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
