"use client";

import { Building2, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { KfListingProfileHero } from "@/components/kasifind/kf-listing-profile-hero";
import { KfListingNoPhotoPlaceholder } from "@/components/kasifind/kf-listing-no-photo-placeholder";
import { KfListingRatingDisplay } from "@/components/kasifind/kf-listing-rating-display";
import { KfKasiVerifiedBadge } from "@/components/kasifind/kf-kasiverified-badge";

export type KfListingPageHeroProps = {
  displayName: string;
  locationLabel: string;
  profileImageUrl: string | null;
  workPhotoCount: number;
  primaryCategoryName: string | null;
  priceHint: string | null;
  hoursNote: string | null;
  averageRating: number | null;
  reviewCount: number;
  kasiVerified?: boolean;
};

export function KfListingPageHero({
  displayName,
  locationLabel,
  profileImageUrl,
  workPhotoCount,
  primaryCategoryName,
  priceHint,
  hoursNote,
  averageRating,
  reviewCount,
  kasiVerified = false,
}: KfListingPageHeroProps) {
  return (
    <header className="kf-card kf-listing-page-hero mt-3 overflow-hidden sm:mt-4">
      <div className="kf-trust-strip kf-listing-page-hero-trust">
        <span className="kf-trust-pill">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          Local listing
        </span>
      </div>
      {profileImageUrl ? (
        <div className="kf-listing-hero-media-wrap">
          <KfListingProfileHero src={profileImageUrl} alt={displayName} />
          {kasiVerified ? <KfKasiVerifiedBadge overlay /> : null}
        </div>
      ) : workPhotoCount === 0 ? (
        <div className="kf-listing-hero-media-wrap">
          <KfListingNoPhotoPlaceholder
            displayName={displayName}
            className="kf-listing-hero-no-photo kf-listing-no-photo-art"
            priority
          />
          {kasiVerified ? <KfKasiVerifiedBadge overlay /> : null}
        </div>
      ) : kasiVerified ? (
        <div className="kf-listing-hero-media-wrap kf-listing-hero-media-wrap--chip">
          <KfKasiVerifiedBadge overlay compact />
        </div>
      ) : null}
      <div className="kf-listing-hero-identity kf-animate-in relative bg-[var(--kf-stone)]">
        {!profileImageUrl && workPhotoCount > 0 ? (
          <div className="kf-business-avatar-placeholder mx-auto sm:mx-0" aria-hidden>
            <Building2 className="h-8 w-8 opacity-80" />
            <span className="text-[0.65rem] font-semibold uppercase tracking-wide text-[var(--kf-muted)]">
              Local business
            </span>
          </div>
        ) : null}
        <div
          className={`kf-listing-hero-meta min-w-0 flex-1 text-center sm:text-left${
            !profileImageUrl && workPhotoCount > 0 ? " kf-listing-hero-meta--with-placeholder" : ""
          }`}
        >
          <h1 className="kf-listing-hero-title">{displayName}</h1>
          {primaryCategoryName ? (
            <p className="kf-listing-hero-category">{primaryCategoryName}</p>
          ) : null}
          <p className="kf-listing-hero-location">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {locationLabel}
          </p>
          {reviewCount > 0 && averageRating !== null ? (
            <div className="kf-listing-hero-rating">
              <KfListingRatingDisplay
                averageRating={averageRating}
                reviewCount={reviewCount}
                variant="hero"
                showUnverifiedNote
              />
            </div>
          ) : (
            <div className="kf-listing-hero-unrated">
              <p className="kf-rating-unrated">Not yet rated</p>
              <p className="kf-early-badge kf-early-badge--listing">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                New on KasiFind — be among the first to leave a review
              </p>
            </div>
          )}
          {(priceHint || hoursNote) && (
            <dl className="kf-listing-hero-hours space-y-0.5 text-sm">
              {priceHint ? (
                <div>
                  <dt className="inline font-semibold text-[var(--kf-charcoal)]">Pricing: </dt>
                  <dd className="inline text-[var(--kf-muted)]">{priceHint}</dd>
                </div>
              ) : null}
              {hoursNote ? (
                <div>
                  <dt className="inline font-semibold text-[var(--kf-charcoal)]">Hours: </dt>
                  <dd className="inline text-[var(--kf-muted)]">{hoursNote}</dd>
                </div>
              ) : null}
            </dl>
          )}
        </div>
      </div>
    </header>
  );
}