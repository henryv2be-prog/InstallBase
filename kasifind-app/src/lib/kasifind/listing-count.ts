import "server-only";
import { getKasiFindPrisma } from "@/lib/kasifind/prisma";
import { PUBLISHED_DISCOVERY_LISTING_WHERE } from "@/lib/kasifind/search-query";

/** Published, approved listings visible in public discovery. */
export async function getPublishedListingCount(): Promise<number> {
  const kf = getKasiFindPrisma();
  return kf.kfProviderListing.count({
    where: PUBLISHED_DISCOVERY_LISTING_WHERE,
  });
}
