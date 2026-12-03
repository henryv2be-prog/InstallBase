"use client";

import { KfInlineContactActions } from "@/components/kasifind/kf-inline-contact-actions";
import { useListingPageContactCtaLabel } from "@/components/kasifind/use-listing-page-contact-cta-label";
import { pickListingShareImageUrl } from "@/lib/kasifind/listing-share-image";

type Props = {
  listingId: string;
  displayName: string;
  waUrl: string | null;
  callPhone: string;
  directionsUrl: string | null;
  /** When omitted (e.g. profile page), picks one stable phrase for this listing. */
  contactCtaLabel?: string;
  photoUrls?: string[];
  profileImageUrl?: string | null;
  className?: string;
};

function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

function hasContactActions(
  waUrl: string | null,
  callPhone: string,
  directionsUrl: string | null
): boolean {
  const canWhatsApp = Boolean(waUrl);
  const canCall = phoneDigits(callPhone).length >= 9;
  const canDirections = Boolean(directionsUrl);
  return canWhatsApp || canCall || canDirections;
}

function shouldShowFooter(
  waUrl: string | null,
  callPhone: string,
  directionsUrl: string | null,
  listingId: string
): boolean {
  return hasContactActions(waUrl, callPhone, directionsUrl) || Boolean(listingId);
}

export function KfListingContactFooter({
  listingId,
  displayName,
  waUrl,
  callPhone,
  directionsUrl,
  contactCtaLabel,
  photoUrls = [],
  profileImageUrl = null,
  className = "",
}: Props) {
  const label = useListingPageContactCtaLabel(listingId, contactCtaLabel);
  const shareImageUrl = pickListingShareImageUrl(photoUrls, profileImageUrl);

  if (!shouldShowFooter(waUrl, callPhone, directionsUrl, listingId)) return null;

  return (
    <div className={`kf-provider-card-footer${className ? ` ${className}` : ""}`}>
      {label ? <p className="kf-provider-card-footer-label">{label}</p> : null}
      <KfInlineContactActions
        listingId={listingId}
        displayName={displayName}
        waUrl={waUrl}
        callPhone={callPhone}
        directionsUrl={directionsUrl}
        shareImageUrl={shareImageUrl}
        variant="card"
      />
    </div>
  );
}
