"use client";

import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import { Building2, MapPin } from "lucide-react";
import { KfListingImage } from "@/components/kasifind/kf-listing-image";
import { KfListingNoPhotoPlaceholder } from "@/components/kasifind/kf-listing-no-photo-placeholder";
import type { KfCategory } from "@/components/kasifind/types";
import type { GuestPendingPhotos } from "@/lib/kasifind/guest-listing-pending-photos";
import { parseListingServiceLines } from "@/lib/kasifind/listing-upsert-shared";

type PreviewData = {
  displayName: string;
  description: string;
  locationLabel: string;
  phone: string;
  categoryNames: string[];
  services: string[];
  workPhotoUrls: string[];
  profileImageUrl: string | null;
};

function readPreviewFromForm(
  form: HTMLFormElement,
  categories: KfCategory[],
  workPhotoUrls: string[],
  profileImageUrl: string | null
): PreviewData {
  const fd = new FormData(form);
  const categoryIds = new Set(
    form.querySelectorAll('input[name="categoryId"]:checked').values().map((el) => (el as HTMLInputElement).value)
  );
  const categoryNames: string[] = [];
  for (const cat of categories) {
    if (categoryIds.has(cat.id)) categoryNames.push(cat.name);
    for (const child of cat.children) {
      if (categoryIds.has(child.id)) categoryNames.push(child.name);
    }
  }

  const services = parseListingServiceLines(String(fd.get("services") ?? ""));

  return {
    displayName: String(fd.get("displayName") ?? "").trim() || "Your business name",
    description: String(fd.get("description") ?? "").trim(),
    locationLabel: String(fd.get("locationLabel") ?? "").trim() || "Your area",
    phone: String(fd.get("phone") ?? "").trim(),
    categoryNames,
    services,
    workPhotoUrls,
    profileImageUrl,
  };
}

export function KfListingWizardPreview({
  formRef,
  categories,
  listingWorkPhotoUrls,
  profileImageUrl,
  guestPendingPhotos,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  categories: KfCategory[];
  listingWorkPhotoUrls: string[];
  profileImageUrl: string | null;
  guestPendingPhotos?: GuestPendingPhotos;
}) {
  const [preview, setPreview] = useState<PreviewData | null>(null);

  const guestWorkUrls = useMemo(() => {
    if (!guestPendingPhotos?.workFiles.length) return [];
    return guestPendingPhotos.workFiles.map((file) => URL.createObjectURL(file));
  }, [guestPendingPhotos?.workFiles]);

  const guestProfileUrl = useMemo(() => {
    if (!guestPendingPhotos?.profileFile) return null;
    return URL.createObjectURL(guestPendingPhotos.profileFile);
  }, [guestPendingPhotos?.profileFile]);

  useEffect(
    () => () => {
      for (const url of guestWorkUrls) {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      }
      if (guestProfileUrl?.startsWith("blob:")) URL.revokeObjectURL(guestProfileUrl);
    },
    [guestProfileUrl, guestWorkUrls]
  );

  const workPhotoUrls = listingWorkPhotoUrls.length > 0 ? listingWorkPhotoUrls : guestWorkUrls;
  const shownProfile = profileImageUrl ?? guestProfileUrl;

  const refresh = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    setPreview(
      readPreviewFromForm(form, categories, workPhotoUrls, shownProfile ?? null)
    );
  }, [formRef, categories, workPhotoUrls, shownProfile]);

  useEffect(() => {
    refresh();
    const form = formRef.current;
    if (!form) return;
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    return () => {
      form.removeEventListener("input", refresh);
      form.removeEventListener("change", refresh);
    };
  }, [formRef, refresh]);

  useEffect(() => {
    refresh();
  }, [workPhotoUrls, shownProfile, refresh]);

  if (!preview) return null;

  const heroSrc = shownProfile ?? workPhotoUrls[0] ?? null;
  const thumbPhotos = workPhotoUrls.filter((url) => url !== heroSrc).slice(0, 4);

  return (
    <article className="kf-wizard-preview" aria-label="Listing preview">
      <p className="kf-wizard-preview-kicker">Preview</p>
      <div
        className={`kf-wizard-preview-hero${heroSrc ? "" : " kf-wizard-preview-hero--empty"}`}
      >
        {heroSrc ? (
          <KfListingImage
            src={heroSrc}
            alt=""
            widthIntent="card"
            className="kf-wizard-preview-hero-img"
          />
        ) : (
          <KfListingNoPhotoPlaceholder
            displayName={preview.displayName}
            className="kf-wizard-preview-hero-img"
          />
        )}
      </div>
      <header className="kf-wizard-preview-head">
        <h3 className="kf-wizard-preview-title">{preview.displayName}</h3>
        <p className="kf-wizard-preview-location">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {preview.locationLabel}
        </p>
      </header>
      {preview.categoryNames.length > 0 ? (
        <ul className="kf-wizard-preview-tags" aria-label="Categories">
          {preview.categoryNames.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      ) : null}
      {preview.description ? (
        <p className="kf-wizard-preview-desc">{preview.description}</p>
      ) : (
        <p className="kf-wizard-preview-desc kf-wizard-preview-desc--muted">
          Your description appears here for customers browsing in your area.
        </p>
      )}
      {preview.services.length > 0 ? (
        <ul className="kf-wizard-preview-services" aria-label="Services">
          {preview.services.slice(0, 6).map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      ) : null}
      {thumbPhotos.length > 0 ? (
        <ul className="kf-wizard-preview-thumbs" aria-label="Work photos">
          {thumbPhotos.map((url) => (
            <li key={url}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </li>
          ))}
        </ul>
      ) : !heroSrc ? (
        <div className="kf-wizard-preview-empty-photos">
          <Building2 className="h-4 w-4 text-[var(--kf-sage)]" aria-hidden />
          <span>Photos you add show up on your public listing.</span>
        </div>
      ) : null}
    </article>
  );
}