import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { effectiveSearchTokens } from "@/lib/kasifind/search-normalize";
import {
  compareSearchRanking,
  listingMatchesSearchTokens,
  RELEVANCE_TIER,
  type ListingSearchFields,
} from "@/lib/kasifind/search-relevance";

/** Representative fixtures (realistic SA trade listings). */
const FIXTURES = {
  plumber: {
    displayName: "Dlamini Plumbing",
    description: "Geyser, leaks and drain repairs.",
    locationLabel: "Soweto",
    services: [{ name: "Plumbing", keywords: "geyser pipe leak" }],
    categories: [{ name: "Plumbing" }],
  } satisfies ListingSearchFields,
  electrician: {
    displayName: "Spark Electric",
    description: "DB board trips and house wiring.",
    locationLabel: "Randburg",
    services: [{ name: "Electrical repairs", keywords: "wiring db board" }],
    categories: [{ name: "Electrical" }],
  } satisfies ListingSearchFields,
  welder: {
    displayName: "Steel Gate Masters",
    description: "Welding and steel fabrication.",
    locationLabel: "Krugersdorp",
    services: [{ name: "Security gates", keywords: "gates welding" }],
    categories: [{ name: "Welding" }],
  } satisfies ListingSearchFields,
  mechanic: {
    displayName: "Joe's Auto",
    description: "Servicing and brake repairs.",
    locationLabel: "Centurion",
    services: [{ name: "Car servicing", keywords: "vehicle brakes" }],
    categories: [{ name: "Automotive" }],
  } satisfies ListingSearchFields,
  gas: {
    displayName: "LPG Quick",
    description: "Gas bottle refills and delivery.",
    locationLabel: "Tembisa",
    services: [{ name: "LPG refills", keywords: "gas lpg cylinder" }],
    categories: [{ name: "Gas" }],
  } satisfies ListingSearchFields,
  locksmith: {
    displayName: "Key Pros",
    description: "Emergency lockouts and key cutting.",
    locationLabel: "Pretoria",
    services: [{ name: "Locksmith", keywords: "keys locks" }],
    categories: [{ name: "Security" }],
  } satisfies ListingSearchFields,
  windows: {
    displayName: "View Aluminium",
    description: "Sliding aluminium windows installed.",
    locationLabel: "Sandton",
    services: [{ name: "Window installation", keywords: "aluminium sliding" }],
    categories: [{ name: "Windows" }],
  } satisfies ListingSearchFields,
  unrelated: {
    displayName: "Office Clean Co",
    description: "Domestic and office cleaning.",
    locationLabel: "Durban",
    services: [{ name: "Cleaning", keywords: "domestic office" }],
    categories: [{ name: "Cleaning" }],
  } satisfies ListingSearchFields,
};

type MatrixCase = {
  id: string;
  query: string;
  expectMatch: keyof typeof FIXTURES | "none";
};

const SERVICE_MATRIX: MatrixCase[] = [
  { id: "plumber-1", query: "plumber", expectMatch: "plumber" },
  { id: "plumber-2", query: "plumbing", expectMatch: "plumber" },
  { id: "plumber-3", query: "leaking pipe", expectMatch: "plumber" },
  { id: "plumber-4", query: "geyser repair", expectMatch: "plumber" },
  { id: "electric-1", query: "electrician", expectMatch: "electrician" },
  { id: "electric-2", query: "electrical repairs", expectMatch: "electrician" },
  { id: "electric-3", query: "db board", expectMatch: "electrician" },
  { id: "gate-1", query: "gate installation", expectMatch: "welder" },
  { id: "gate-2", query: "security gates", expectMatch: "welder" },
  { id: "gate-3", query: "I need someone to fix my gate", expectMatch: "welder" },
  { id: "mechanic-1", query: "car mechanic", expectMatch: "mechanic" },
  { id: "mechanic-2", query: "vehicle servicing", expectMatch: "mechanic" },
  { id: "gas-1", query: "gas refills", expectMatch: "gas" },
  { id: "gas-2", query: "LPG", expectMatch: "gas" },
  { id: "lock-1", query: "locksmith", expectMatch: "locksmith" },
  { id: "lock-2", query: "key cutting", expectMatch: "locksmith" },
  { id: "window-1", query: "aluminium windows", expectMatch: "windows" },
  { id: "window-2", query: "sliding windows", expectMatch: "windows" },
  { id: "typo-1", query: "electrition", expectMatch: "electrician" },
  { id: "typo-2", query: "plummer", expectMatch: "plumber" },
  { id: "partial-1", query: "electric", expectMatch: "electrician" },
];

describe("search discovery matrix", () => {
  for (const row of SERVICE_MATRIX) {
    it(`[${row.id}] ${row.query}`, () => {
      const tokens = effectiveSearchTokens(row.query);
      assert.ok(tokens.length > 0, "expected at least one effective token");

      if (row.expectMatch === "none") {
        for (const f of Object.values(FIXTURES)) {
          assert.equal(listingMatchesSearchTokens(f, tokens), false);
        }
        return;
      }

      const target = FIXTURES[row.expectMatch];
      assert.equal(
        listingMatchesSearchTokens(target, tokens),
        true,
        `should match ${row.expectMatch}`
      );
    });
  }

  it("verified tie-break only when relevance is equal", () => {
    const verified = {
      relevanceCore: RELEVANCE_TIER.serviceName,
      qualityBoost: 0,
      distanceKm: 5,
      featured: false,
      kasiVerified: true,
      reviewCount: 0,
      averageRating: null,
      displayName: "A",
    };
    const plain = { ...verified, kasiVerified: false, displayName: "B" };
    assert.ok(
      compareSearchRanking(verified, plain, { hasQuery: true, useDistance: true }) < 0
    );

    const weakVerified = { ...verified, relevanceCore: 20 };
    const strongPlain = {
      ...plain,
      relevanceCore: RELEVANCE_TIER.serviceName * 2,
      distanceKm: 20,
    };
    assert.ok(
      compareSearchRanking(strongPlain, weakVerified, { hasQuery: true, useDistance: true }) < 0,
      "higher relevance beats verified badge"
    );
  });

  it("stop words yield gate-only tokens for natural gate query", () => {
    assert.deepEqual(effectiveSearchTokens("I need someone to fix my gate"), ["gate"]);
  });

  it("plumber query does not match unrelated cleaning listing", () => {
    const tokens = effectiveSearchTokens("plumber");
    assert.equal(listingMatchesSearchTokens(FIXTURES.unrelated, tokens), false);
  });
});