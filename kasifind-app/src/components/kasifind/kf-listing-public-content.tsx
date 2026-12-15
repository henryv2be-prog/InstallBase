"use client";

import { useMemo } from "react";
import { KfListingDetailTabs } from "@/components/kasifind/kf-listing-detail-tabs";
import { KfListingPageHero } from "@/components/kasifind/kf-listing-page-hero";
import { KfListingPersistentContactBar } from "@/components/kasifind/kf-listing-persistent-contact-bar";
import { KfProviderLocationMap } from "@/components/kasifind/kf-provider-location-map";
import { publicListingShowsContactBar } from "@/lib/kasifind/listing-contact-links";
import { pickDirectionsUrl } from "@/lib/kasifind/navigation-urls";
import type { PublicMapLocation } from "@/lib/kasifind/location-display";
import { pickListingShareImageUrl } from "@/lib/kasifind/listing-share-image";
import { buildWhatsAppUrl, defaultEnquiryMessage } from "@/lib/kasifind/whatsapp";

export type KfListingPublicContentProps = {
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
  ownerPreview: boolean;
  viewerIsOwner?: boolean;
  averageRating?: number | null;
  reviewCount?: number;
  kasiVerified?: boolean;
  reviews?: {
    id: string;
    rating: number;
    body: string;
    authorName: string | null;
  }[];
  /** Wizard publish step — same UI, scoped padding for the fixed wizard footer. */
  embedded?: boolean;
  /** When set (e.g. from the server page), skips client contact URL derivation. */
  contactBar?: {
    waUrl: string | null;
    directionsUrl: string | null;
    show: boolean;
  };
};

export function KfListingPublicContent({
  listingId,
  displayName,
  description,
  phone,
  whatsapp,
  locationLabel,
  profileImageUrl,
  photos,
  categories,
  services,
  priceHint,
  hoursNote,
  map,
  ownerPreview,
  viewerIsOwner = ownerPreview,
  averageRating = null,
  reviewCount = 0,
  kasiVerified = false,
  reviews = [],
  embedded = false,
  contactBar,
}: KfListingPublicContentProps) {
  const primaryCategory = categories[0] ?? null;
  const serviceHint = services[0]?.name;

  const derivedContact = useMemo(() => {
    const waPhone = (whatsapp || phone || "").trim();
    const waUrl =
      waPhone.replace(/\D/g, "").length >= 9
        ? buildWhatsAppUrl(waPhone, defaultEnquiryMessage(displayName, serviceHint))
        : null;
    const directionsUrl =
      map != null
        ? pickDirectionsUrl(map.latitude, map.longitude, locationLabel, undefined)
        : null;
    const show = publicListingShowsContactBar(waUrl, phone, directionsUrl, listingId);
    return { waUrl, directionsUrl, show };
  }, [displayName, listingId, locationLabel, map, phone, serviceHint, whatsapp]);

  const waUrl = contactBar?.waUrl ?? derivedContact.waUrl;
  const directionsUrl = contactBar?.directionsUrl ?? derivedContact.directionsUrl;
  const showPersistentContactBar = contactBar?.show ?? derivedContact.show;

  const tabPhotos = photos.map((url, i) => ({
    src: url,
    alt: `Work sample ${i + 1} from ${displayName}`,
  }));

  const shareImageUrl = pickListingShareImageUrl(photos, profileImageUrl);

  const rootClass = embedded ? "kf-wizard-listing-preview" : undefined;

  return (
    <div className={rootClass}>
      <KfListingPageHero
        displayName={displayName}
        locationLabel={locationLabel}
        profileImageUrl={profileImageUrl}
        workPhotoCount={photos.length}
        primaryCategoryName={primaryCategory?.name ?? null}
        priceHint={priceHint}
        hoursNote={hoursNote}
        averageRating={averageRating}
        reviewCount={reviewCount}
        kasiVerified={kasiVerified}
      />

      <KfListingDetailTabs
        listingId={listingId}
        displayName={displayName}
        viewerIsOwner={viewerIsOwner}
        description={description}
        categories={categories}
        services={services}
        photos={tabPhotos}
        reviews={reviews}
      />

      {map ? (
        <div id="kf-listing-map" className="mt-8 kf-animate-in">
          <KfProviderLocationMap locationLabel={locationLabel} map={map} />
        </div>
      ) : null}

      {showPersistentContactBar ? (
        <KfListingPersistentContactBar
          listingId={listingId}
          displayName={displayName}
          waUrl={waUrl}
          callPhone={phone}
          directionsUrl={directionsUrl}
          shareImageUrl={shareImageUrl}
        />
      ) : null}
    </div>
  );
}