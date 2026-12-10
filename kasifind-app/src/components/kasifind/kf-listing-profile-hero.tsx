"use client";

import { useCallback, useEffect, useState, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { KfListingImage } from "@/components/kasifind/kf-listing-image";
import { bindPhotoLightboxPageLock } from "@/components/kasifind/kf-photo-lightbox-lock";
import { KfPhotoLightboxZoomImage } from "@/components/kasifind/kf-photo-lightbox-zoom-image";
import { fitModeForProfileHero } from "@/lib/kasifind/listing-profile-hero-fit";

type Props = {
  src: string;
  alt: string;
};

export function KfListingProfileHero({ src, alt }: Props) {
  const [fit, setFit] = useState<"cover" | "contain">("contain");
  const [open, setOpen] = useState(false);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    return bindPhotoLightboxPageLock();
  }, [open]);

  const onImageLoad = useCallback((event: SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    if (!img.naturalWidth || !img.naturalHeight) return;
    setFit(fitModeForProfileHero(img.naturalWidth / img.naturalHeight));
  }, []);

  return (
    <>
      <button
        type="button"
        className={`kf-listing-profile-hero kf-listing-profile-hero--zoomable kf-listing-profile-hero--${fit}`}
        aria-label={`View ${alt} full size`}
        onClick={() => setOpen(true)}
      >
        <KfListingImage
          src={src}
          alt=""
          widthIntent="hero"
          priority
          className="kf-listing-profile-hero-img"
          onLoad={onImageLoad}
        />
      </button>

      {open && portalReady
        ? createPortal(
            <div className="kf-photo-lightbox" role="presentation">
              <button
                type="button"
                className="kf-photo-lightbox-backdrop"
                aria-label="Close enlarged photo"
                onClick={() => setOpen(false)}
              />
              <div
                className="kf-photo-lightbox-panel"
                role="dialog"
                aria-modal="true"
                aria-label={`${alt} — enlarged`}
              >
                <button
                  type="button"
                  className="kf-photo-lightbox-close"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-6 w-6" aria-hidden />
                </button>
                <KfPhotoLightboxZoomImage src={src} alt={alt} resetKey={src} />
                <p className="kf-photo-lightbox-zoom-hint">Pinch or double-tap to zoom</p>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}