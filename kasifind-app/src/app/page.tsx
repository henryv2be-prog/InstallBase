import type { Metadata } from "next";
import { Suspense } from "react";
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

/** Reserves vertical space while browse data streams (no full-screen route loader). */
function KfHomeBrowseStreamFallback() {
  return (
    <div
      className="min-h-[48vh]"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading local providers"
    />
  );
}

export default function KasiFindHomePage() {
  return (
    <Suspense fallback={<KfHomeBrowseStreamFallback />}>
      <KfHomeBrowseRsc />
    </Suspense>
  );
}