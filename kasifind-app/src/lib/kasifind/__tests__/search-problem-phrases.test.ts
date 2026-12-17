import assert from "node:assert/strict";
import test from "node:test";
import { effectiveSearchTokens } from "@/lib/kasifind/search-normalize";
import { listingMatchesSearchTokens } from "@/lib/kasifind/search-relevance";

test("natural language geyser leak expands plumbing intent", () => {
  const tokens = effectiveSearchTokens("My geyser is leaking");
  assert.ok(tokens.includes("geyser"));
  assert.ok(tokens.includes("leak") || tokens.includes("leaking"));
  assert.ok(tokens.includes("plumber") || tokens.includes("plumbing"));
});

test("gate motor phrase expands gate trade tokens", () => {
  const tokens = effectiveSearchTokens("Gate motor stopped working");
  assert.ok(tokens.includes("gate") || tokens.includes("gates"));
});

const plumberListing = {
  displayName: "Soweto Plumbing",
  description: "Geyser repairs and leak detection.",
  locationLabel: "Soweto",
  services: [{ name: "Geyser repairs", keywords: "geyser leak" }],
  categories: [{ name: "Plumbing" }],
};

test("geyser leaking query matches plumber listing", () => {
  const tokens = effectiveSearchTokens("My geyser is leaking");
  assert.equal(listingMatchesSearchTokens(plumberListing, tokens), true);
});