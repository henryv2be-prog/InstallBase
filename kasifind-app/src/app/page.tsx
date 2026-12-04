import type { Metadata } from "next";
import { headers } from "next/headers";
import { KfHomeBrowseRsc } from "@/components/kasifind/kf-home-browse-rsc";
import {
  buildCanonicalAlternates,
  buildCanonicalUrl,
  buildPublicOpenGraph,
  buildPublicTwitter,
} from "@/lib/kasifind/seo-canonical";

export const dynamic = "force-dynamic";

const homeTitle = "KasiFind — Find local. Support local. Grow local.";
const homeDescription =
  "Discover trusted local services, skilled artisans and businesses across South Africa.";

export async function generateMetadata(): Promise<Metadata> {
  const headerStore = await headers();
  const canonical = buildCanonicalUrl("/", headerStore);
  return {
    title: homeTitle,
    description: homeDescription,
    alternates: buildCanonicalAlternates("/", headerStore),
    openGraph: buildPublicOpenGraph({ title: homeTitle, description: homeDescription, canonical }),
    twitter: buildPublicTwitter(homeTitle, homeDescription),
  };
}

/**
 * Async route page (no segment loading.tsx). Avoids an extra page-local Suspense
 * fallback + late `$RC("B:1","S:1")` swap; browse SSR streams when DB work finishes.
 */
export default async function KasiFindHomePage() {
  return <KfHomeBrowseRsc />;
}