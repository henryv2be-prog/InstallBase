"use client";

import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import { KfListingPublicContent } from "@/components/kasifind/kf-listing-public-content";
import { KfWizardPublishTips } from "@/components/kasifind/kf-wizard-publish-tips";
import type { KfCategory } from "@/components/kasifind/types";
import type { GuestPendingPhotos } from "@/lib/kasifind/guest-listing-pending-photos";
import { getPublicMapLocation, type PublicMapLocation } from "@/lib/kasifind/location-display";
import { parseListingServiceLines } from "@/lib/kasifind/listing-upsert-shared";

type WizardListingPreview = {
  listingId: string;
  displayName: string;
  description: string;
  phone: string;
  whatsapp: string | null;
  locationLabel: string;
  profileImageUrl: string | null;
  photos: string[];
  categories: { slug: string; name: string }[];
  services: { name: string }[];
  priceHint: string | null;
  hoursNote: string | null;
  map: PublicMapLocation | null;
};

function resolveCategorySelections(
  form: HTMLFormElement,
  categories: KfCategory[]
): { slug: string; name: string }[] {
  const selected = new Set(
    form.querySelectorAll('input[name="categoryId"]:checked').values().map((el) => (el as HTMLInputElement).value)
  );
  const picked: { slug: string; name: string }[] = [];
  for (const cat of categories) {
    if (selected.has(cat.id)) picked.push({ slug: cat.slug, name: cat.name });
    for (const child of cat.children) {
      if (selected.has(child.id)) picked.push({ slug: child.slug, name: child.name });
    }
  }
  return picked;
}

function readPreviewFromForm(
  form: HTMLFormElement,
  categories: KfCategory[],
  listingId: string | null,
  workPhotoUrls: string[],
  profileImageUrl: string | null
): WizardListingPreview {
  const fd = new FormData(form);
  const lat = Number(fd.get("latitude"));
  const lng = Number(fd.get("longitude"));
  const hideExact = fd.get("hideExactLocation") !== "false";
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

  const whatsappRaw = String(fd.get("whatsapp") ?? "").trim();

  return {
    listingId: listingId ?? "wizard-preview",
    displayName: String(fd.get("displayName") ?? "").trim() || "Your business name",
    description: String(fd.get("description") ?? "").trim(),
    phone: String(fd.get("phone") ?? "").trim(),
    whatsapp: whatsappRaw || null,
    locationLabel: String(fd.get("locationLabel") ?? "").trim() || "Your area",
    profileImageUrl,
    photos: workPhotoUrls,
    categories: resolveCategorySelections(form, categories),
    services: parseListingServiceLines(String(fd.get("services") ?? "")).map((name) => ({ name })),
    priceHint: String(fd.get("priceHint") ?? "").trim() || null,
    hoursNote: String(fd.get("hoursNote") ?? "").trim() || null,
    map: hasCoords ? getPublicMapLocation(lat, lng, hideExact) : null,
  };
}

export function KfListingWizardPreview({
  formRef,
  categories,
  listingId,
  listingWorkPhotoUrls,
  profileImageUrl,
  guestPendingPhotos,
  workPhotoCount,
  hasProfilePhoto,
  onGoToStep,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  categories: KfCategory[];
  listingId: string | null;
  listingWorkPhotoUrls: string[];
  profileImageUrl: string | null;
  guestPendingPhotos?: GuestPendingPhotos;
  workPhotoCount: number;
  hasProfilePhoto: boolean;
  onGoToStep: (step: number) => void;
}) {
  const [preview, setPreview] = useState<WizardListingPreview | null>(null);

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
      readPreviewFromForm(form, categories, listingId, workPhotoUrls, shownProfile ?? null)
    );
  }, [categories, formRef, listingId, shownProfile, workPhotoUrls]);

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
  }, [listingId, refresh, shownProfile, workPhotoUrls]);

  if (!preview) return null;

  return (
    <div className="kf-wizard-listing-preview-shell" aria-label="Listing preview">
      <div className="kf-alert-info kf-wizard-listing-preview-banner kf-animate-in" role="status">
        <strong>Owner preview</strong> — only you can see this page until moderation approves your
        listing. It is not visible in search yet.
      </div>
      <KfWizardPublishTips
        formRef={formRef}
        workPhotoCount={workPhotoCount}
        hasProfilePhoto={hasProfilePhoto}
        onGoToStep={onGoToStep}
      />
      <KfListingPublicContent {...preview} ownerPreview={true} reviews={[]} embedded />
    </div>
  );
}