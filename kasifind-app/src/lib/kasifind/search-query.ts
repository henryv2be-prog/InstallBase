import type { Prisma } from "@/generated/prisma/client";
import { effectiveSearchTokens, searchNeedlesForToken } from "@/lib/kasifind/search-normalize";
import { SEARCH_SUBSTRING_MIN_LEN } from "@/lib/kasifind/search-word-match";

/** Published listings in public search, browse, SEO hubs, and listing count. */
export const PUBLISHED_DISCOVERY_LISTING_WHERE = {
  status: "PUBLISHED" as const,
  moderationStatus: "APPROVED" as const,
  user: { suspended: false },
};

function needleOrField(needle: string): Prisma.KfProviderListingWhereInput {
  const allowDescriptionSubstring = needle.length >= SEARCH_SUBSTRING_MIN_LEN;
  return {
    OR: [
      { displayName: { contains: needle, mode: "insensitive" } },
      ...(allowDescriptionSubstring
        ? [{ description: { contains: needle, mode: "insensitive" as const } }]
        : []),
      { locationLabel: { contains: needle, mode: "insensitive" } },
      {
        services: {
          some: {
            OR: [
              { name: { contains: needle, mode: "insensitive" } },
              { keywords: { contains: needle, mode: "insensitive" } },
            ],
          },
        },
      },
      {
        categories: {
          some: { category: { name: { contains: needle, mode: "insensitive" } } },
        },
      },
    ],
  };
}

/** One token must match at least one field (any needle variant). */
function tokenWhere(token: string): Prisma.KfProviderListingWhereInput {
  const needles = searchNeedlesForToken(token);
  if (needles.length === 1) return needleOrField(needles[0]!);
  return { OR: needles.map((n) => needleOrField(n)) };
}

export function buildPublishedListingWhere(input: {
  query: string;
  categorySlug?: string | null;
  /** SEO location hubs: match public locationLabel only (not full-text search). */
  locationLabelContains?: string | null;
  geo?: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
}): Prisma.KfProviderListingWhereInput {
  const tokens = effectiveSearchTokens(input.query);
  const and: Prisma.KfProviderListingWhereInput[] = [PUBLISHED_DISCOVERY_LISTING_WHERE];

  if (input.geo) {
    and.push({
      latitude: { gte: input.geo.minLat, lte: input.geo.maxLat },
      longitude: { gte: input.geo.minLng, lte: input.geo.maxLng },
    });
  }

  if (input.categorySlug) {
    and.push({
      categories: { some: { category: { slug: input.categorySlug } } },
    });
  }

  const locationNeedle = input.locationLabelContains?.trim();
  if (locationNeedle) {
    and.push({
      locationLabel: { contains: locationNeedle, mode: "insensitive" },
    });
  }

  for (const token of tokens) {
    and.push(tokenWhere(token));
  }

  return { AND: and };
}
