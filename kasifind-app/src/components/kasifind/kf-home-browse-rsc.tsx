import { headers } from "next/headers";
import { KfHomeBrowseSeoIndex } from "@/components/kasifind/kf-home-browse-seo-index";
import { KfHomeClient } from "@/components/kasifind/kf-home-client";
import { KfListingJsonLd } from "@/components/kasifind/kf-listing-json-ld";
import type { KfSearchResult } from "@/components/kasifind/types";
import { BROWSE_LISTING_LIMIT } from "@/lib/kasifind/discovery-config";
import { buildHomeBrowseItemListJsonLd } from "@/lib/kasifind/home-browse-json-ld";
import { isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { searchProvidersBrowse } from "@/lib/kasifind/search";
import { resolveProviderNavLink } from "@/lib/kasifind/provider-nav";
import { getListingForUser } from "@/lib/kasifind/provider-listing";
import { getKasiFindSessionUser } from "@/lib/kasifind/session";
import { resolvePublicSiteOrigin } from "@/lib/kasifind/site-config";

/**
 * Async server block for the homepage browse grid. Kept separate from page.tsx so the
 * route segment does not use root loading.tsx — this boundary streams when DB work finishes.
 */
export async function KfHomeBrowseRsc() {
  const dbConfigured = isKasiFindDbConfigured();

  let initialBrowseResults: KfSearchResult[] = [];
  if (dbConfigured) {
    try {
      const browse = await searchProvidersBrowse({ query: "", limit: BROWSE_LISTING_LIMIT });
      initialBrowseResults = browse.results;
    } catch {
      initialBrowseResults = [];
    }
  }

  const siteOrigin = resolvePublicSiteOrigin(await headers());
  const browseJsonLd =
    siteOrigin && initialBrowseResults.length > 0
      ? buildHomeBrowseItemListJsonLd(siteOrigin, initialBrowseResults)
      : null;

  const sessionUser = dbConfigured ? await getKasiFindSessionUser().catch(() => null) : null;
  const hasListing =
    sessionUser && dbConfigured
      ? Boolean(await getListingForUser(sessionUser.id).catch(() => null))
      : false;
  const providerPromo =
    sessionUser && hasListing
      ? null
      : resolveProviderNavLink({ signedIn: Boolean(sessionUser), hasListing });

  return (
    <>
      {browseJsonLd ? <KfListingJsonLd data={browseJsonLd} /> : null}
      <KfHomeClient
        dbConfigured={dbConfigured}
        initialBrowseResults={initialBrowseResults}
        providerPromo={providerPromo}
      />
      <KfHomeBrowseSeoIndex results={initialBrowseResults} />
    </>
  );
}