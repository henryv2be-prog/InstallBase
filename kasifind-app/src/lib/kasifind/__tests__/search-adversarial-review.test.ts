import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GEO_SEARCH_RESULT_LIMIT } from "@/lib/kasifind/discovery-config";
import {
  initialHomeBrowseVisibleCount,
  nextHomeBrowseVisibleCount,
} from "@/lib/kasifind/home-browse-visible";
import { PUBLISHED_DISCOVERY_LISTING_WHERE } from "@/lib/kasifind/search-query";
import { effectiveSearchTokens } from "@/lib/kasifind/search-normalize";
import {
  compareSearchRanking,
  listingMatchesSearchTokens,
  RELEVANCE_TIER,
} from "@/lib/kasifind/search-relevance";

function rankAndLimitSearchHits<T extends Parameters<typeof compareSearchRanking>[0]>(
  rows: T[],
  options: { hasQuery: boolean; useDistance: boolean },
  limit: number
): T[] {
  return [...rows].sort((a, b) => compareSearchRanking(a, b, options)).slice(0, limit);
}

function rankable(overrides: Partial<Parameters<typeof compareSearchRanking>[0]>) {
  return {
    relevanceCore: 0,
    qualityBoost: 0,
    distanceKm: Number.NaN,
    featured: false,
    kasiVerified: false,
    reviewCount: 0,
    averageRating: null,
    displayName: "Test",
    ...overrides,
  };
}

describe("adversarial search review (PR 375)", () => {
  it("applies geo cap after relevance ranking", () => {
    const rows = [
      rankable({
        displayName: "Near weak",
        relevanceCore: 40,
        distanceKm: 1,
      }),
      rankable({
        displayName: "Far strong",
        relevanceCore: RELEVANCE_TIER.serviceName * 2,
        distanceKm: 45,
      }),
      ...Array.from({ length: 80 }, (_, i) =>
        rankable({
          displayName: `Filler ${i}`,
          relevanceCore: 10,
          distanceKm: 2 + i * 0.1,
        })
      ),
    ];

    const limited = rankAndLimitSearchHits(rows, { hasQuery: true, useDistance: true }, GEO_SEARCH_RESULT_LIMIT);
    assert.equal(limited.length, GEO_SEARCH_RESULT_LIMIT);
    assert.equal(limited[0]!.displayName, "Far strong");
    assert.ok(
      limited.every((r) => r.displayName === "Far strong" || r.relevanceCore <= RELEVANCE_TIER.serviceName * 2)
    );
  });

  it("kasiVerified only when relevanceCore and qualityBoost match", () => {
    const verified = rankable({
      relevanceCore: 120,
      qualityBoost: 2,
      kasiVerified: true,
      distanceKm: 10,
      displayName: "Verified",
    });
    const plain = rankable({
      relevanceCore: 120,
      qualityBoost: 2,
      kasiVerified: false,
      distanceKm: 10,
      displayName: "Plain",
    });
    assert.ok(
      compareSearchRanking(verified, plain, { hasQuery: true, useDistance: true }) < 0
    );

    const weakerCoreVerified = rankable({
      relevanceCore: 50,
      qualityBoost: 5,
      kasiVerified: true,
      distanceKm: 1,
      displayName: "Weak verified",
    });
    const strongerCore = rankable({
      relevanceCore: 200,
      qualityBoost: 0,
      kasiVerified: false,
      distanceKm: 30,
      displayName: "Strong plain",
    });
    assert.ok(
      compareSearchRanking(strongerCore, weakerCoreVerified, { hasQuery: true, useDistance: true }) < 0
    );
  });

  it("servicing intent does not match unrelated consulting listing", () => {
    const professional = {
      displayName: "Biz Consulting",
      description: "Professional and business services for SMEs.",
      locationLabel: "Johannesburg",
      services: [{ name: "Business services", keywords: "consulting" }],
      categories: [{ name: "Professional and business services" }],
    };
    assert.equal(listingMatchesSearchTokens(professional, effectiveSearchTokens("servicing")), false);
    const auto = {
      displayName: "Route 66 Motors",
      description: "Workshop on Main Road.",
      locationLabel: "Benoni",
      services: [{ name: "Car servicing", keywords: "vehicle service" }],
      categories: [{ name: "Automotive" }],
    };
    assert.equal(listingMatchesSearchTokens(auto, effectiveSearchTokens("car servicing")), true);
  });

  it("published discovery filter excludes suspended providers", () => {
    assert.deepEqual(PUBLISHED_DISCOVERY_LISTING_WHERE.user, { suspended: false });
  });

  it("load-more preserves server order without duplicates", () => {
    const ids = Array.from({ length: 25 }, (_, i) => `id-${i}`);
    let visible = initialHomeBrowseVisibleCount(ids.length, 12);
    const seen = new Set<string>();
    for (const id of ids.slice(0, visible)) {
      assert.ok(!seen.has(id));
      seen.add(id);
    }
    while (visible < ids.length) {
      const next = nextHomeBrowseVisibleCount(visible, ids.length, 12);
      assert.ok(next > visible);
      for (const id of ids.slice(visible, next)) {
        assert.ok(!seen.has(id));
        seen.add(id);
      }
      visible = next;
    }
    assert.equal(seen.size, ids.length);
  });
});