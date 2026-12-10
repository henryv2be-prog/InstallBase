import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { compareSearchRanking } from "@/lib/kasifind/search-relevance";
import { formatAdminAuditActionLabel } from "@/lib/kasifind/admin-audit-labels";
import {
  KASI_VERIFIED_BADGE_LABEL,
  KASI_VERIFIED_EXPLANATION,
} from "@/lib/kasifind/kasi-verified-copy";

describe("KasiVerified", () => {
  test("badge copy is stable for UI and accessibility", () => {
    assert.equal(KASI_VERIFIED_BADGE_LABEL, "KasiVerified");
    assert.match(KASI_VERIFIED_EXPLANATION, /additional checks by KasiFind/i);
  });

  test("admin audit labels include kasi verified toggles", () => {
    assert.equal(formatAdminAuditActionLabel("listing.kasi_verified"), "Enabled KasiVerified");
    assert.equal(formatAdminAuditActionLabel("listing.kasi_unverified"), "Removed KasiVerified");
  });

  test("kasiVerified breaks ties on equal relevance only", () => {
    const base = {
      relevanceCore: 12,
      qualityBoost: 0,
      distanceKm: 4,
      featured: false,
      reviewCount: 3,
      averageRating: 4.5,
      displayName: "Same Biz",
    };
    const verified = { ...base, kasiVerified: true };
    const unverified = { ...base, kasiVerified: false };
    assert.ok(
      compareSearchRanking(verified, unverified, { hasQuery: true, useDistance: true }) < 0
    );
    const weakerVerified = { ...verified, relevanceCore: 5 };
    const stronger = { ...unverified, relevanceCore: 100 };
    assert.ok(
      compareSearchRanking(stronger, weakerVerified, { hasQuery: true, useDistance: true }) < 0
    );
  });
});