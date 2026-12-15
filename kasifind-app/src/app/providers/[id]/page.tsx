import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { resolveProviderListingPage } from "@/lib/kasifind/listing-public";
import { getKasiFindSessionUser } from "@/lib/kasifind/session";
import { pickDirectionsUrl } from "@/lib/kasifind/navigation-urls";
import { publicAssetUrl, siteOriginFromHeaders } from "@/lib/kasifind/public-asset-url";
import {
  buildCanonicalAlternates,
  buildCanonicalUrl,
  buildPublicTwitter,
} from "@/lib/kasifind/seo-canonical";
import { publicListingShowsContactBar } from "@/lib/kasifind/listing-contact-links";
import { buildWhatsAppUrl, defaultEnquiryMessage } from "@/lib/kasifind/whatsapp";
import { KfListingPublicContent } from "@/components/kasifind/kf-listing-public-content";
import { KfReportForm } from "@/components/kasifind/kf-report-form";
import { KfTrackListingView } from "@/components/kasifind/kf-track-listing-view";
import { KfListingPageScrollTop } from "@/components/kasifind/kf-listing-page-scroll-top";
import { KfListingNearbySection } from "@/components/kasifind/kf-listing-nearby-section";
import { KfListingCategoryStrip } from "@/components/kasifind/kf-listing-category-strip";
import { listKfCategories } from "@/lib/kasifind/categories";
import { buildListingJsonLd } from "@/lib/kasifind/listing-json-ld";
import { buildListingOgDescription, pickListingOpenGraphImagePath } from "@/lib/kasifind/listing-og";
import { resolvePublicSiteOrigin } from "@/lib/kasifind/site-config";
import { listingPublicPath, listingPublicUrl } from "@/lib/kasifind/share-provider-listing";
import { KfListingJsonLd } from "@/components/kasifind/kf-listing-json-ld";
import { KfListingLcpPreload } from "@/components/kasifind/kf-listing-lcp-preload";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!isKasiFindDbConfigured()) {
    return { title: "KasiFind" };
  }
  const { id } = await params;
  const resolved = await resolveProviderListingPage(id, null);
  if (!resolved) {
    return { title: "Listing not found" };
  }
  const { listing } = resolved;
  const headerStore = await headers();
  const siteOrigin = siteOriginFromHeaders(headerStore);
  const listingPath = listingPublicPath(listing.id);
  const canonical = buildCanonicalUrl(listingPath, headerStore);
  const description = buildListingOgDescription(listing.description, listing.locationLabel);
  const rawImage = pickListingOpenGraphImagePath({
    photoUrls: listing.photos,
    profileImageUrl: listing.profileImageUrl,
  });
  const imageUrl = publicAssetUrl(rawImage, siteOrigin);
  const title = `${listing.displayName} | KasiFind`;

  return {
    title: listing.displayName,
    description,
    alternates: buildCanonicalAlternates(listingPath, headerStore),
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "KasiFind",
      locale: "en_ZA",
      type: "website",
      images: [{ url: imageUrl, alt: listing.displayName }],
    },
    twitter: {
      ...buildPublicTwitter(title, description),
      images: [imageUrl],
    },
  };
}

export default async function KasiFindProviderPage({ params }: Props) {
  if (!isKasiFindDbConfigured()) {
    return (
      <div className="kf-card p-6">
        <p>KasiFind is not configured on this server.</p>
      </div>
    );
  }

  const { id } = await params;
  const sessionUser = await getKasiFindSessionUser();
  const resolved = await resolveProviderListingPage(id, sessionUser?.id ?? null);
  if (!resolved) notFound();
  const { listing, ownerPreview, viewerIsOwner } = resolved;

  const serviceHint = listing.services[0]?.name;
  const waPhone = (listing.whatsapp || listing.phone || "").trim();
  const waUrl =
    waPhone.replace(/\D/g, "").length >= 9
      ? buildWhatsAppUrl(waPhone, defaultEnquiryMessage(listing.displayName, serviceHint))
      : null;
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent");
  const siteOrigin = siteOriginFromHeaders(headerStore);
  const directionsUrl = pickDirectionsUrl(
    listing.map.latitude,
    listing.map.longitude,
    listing.locationLabel,
    userAgent
  );
  const showPersistentContactBar = publicListingShowsContactBar(
    waUrl,
    listing.phone,
    directionsUrl,
    listing.id
  );
  const browseCategories =
    !ownerPreview && isKasiFindDbConfigured()
      ? await listKfCategories().then((rows) =>
          rows.map((c) => ({ id: c.id, slug: c.slug, name: c.name }))
        )
      : [];
  const primaryCategory = listing.categories[0];
  const jsonLdOrigin = resolvePublicSiteOrigin(headerStore);
  const canonicalForJson =
    jsonLdOrigin != null ? listingPublicUrl(listing.id, jsonLdOrigin) : listingPublicPath(listing.id);
  const listingJsonLd =
    !ownerPreview && jsonLdOrigin
      ? buildListingJsonLd({
          listing,
          canonicalUrl: canonicalForJson.startsWith("http")
            ? canonicalForJson
            : `${jsonLdOrigin.replace(/\/$/, "")}${canonicalForJson}`,
          siteOrigin: jsonLdOrigin,
        })
      : null;

  return (
    <article
      className={`pb-8${showPersistentContactBar ? " kf-listing-page-public--sticky-contact" : ""}`}
    >
      <KfListingLcpPreload profileImageUrl={listing.profileImageUrl} siteOrigin={siteOrigin} />
      {listingJsonLd ? <KfListingJsonLd data={listingJsonLd} /> : null}
      <KfListingPageScrollTop listingId={listing.id} />
      <KfTrackListingView listingId={listing.id} />
      <Link
        href={ownerPreview ? "/account/listing" : "/"}
        scroll={false}
        className="kf-link inline-flex items-center gap-1 text-sm kf-animate-in"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {ownerPreview ? "Back to your listing" : "Back to search"}
      </Link>

      {ownerPreview ? (
        <div className="kf-alert-info mt-4 kf-animate-in" role="status">
          <strong>Owner preview</strong> — only you can see this page until moderation approves your
          listing. It is not visible in search yet.
        </div>
      ) : null}

      <KfListingPublicContent
        listingId={listing.id}
        displayName={listing.displayName}
        description={listing.description}
        phone={listing.phone}
        whatsapp={listing.whatsapp}
        locationLabel={listing.locationLabel}
        profileImageUrl={listing.profileImageUrl}
        photos={listing.photos}
        categories={listing.categories}
        services={listing.services}
        priceHint={listing.priceHint}
        hoursNote={listing.hoursNote}
        map={listing.map}
        ownerPreview={ownerPreview}
        viewerIsOwner={viewerIsOwner}
        averageRating={listing.averageRating}
        reviewCount={listing.reviewCount}
        kasiVerified={listing.kasiVerified}
        reviews={listing.reviews.map((r) => ({
          id: r.id,
          rating: r.rating,
          body: r.body,
          authorName: r.authorName,
        }))}
        contactBar={{
          waUrl,
          directionsUrl,
          show: showPersistentContactBar,
        }}
      />

      {!ownerPreview ? (
        <KfListingNearbySection listingId={listing.id} categorySlug={primaryCategory?.slug ?? null} />
      ) : null}

      {!ownerPreview && browseCategories.length > 0 ? (
        <KfListingCategoryStrip categories={browseCategories} listingId={listing.id} />
      ) : null}

      <div className="mt-6">
        <KfReportForm listingId={listing.id} />
      </div>

    </article>
  );
}
