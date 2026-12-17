import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyNeedleInField,
  fieldMatchesSearchNeedle,
} from "@/lib/kasifind/search-word-match";
import { listingMatchesSearchTokens } from "@/lib/kasifind/search-relevance";

test("ider does not match provider as internal substring", () => {
  assert.equal(classifyNeedleInField("trusted local service provider", "ider"), "weak_substring");
  assert.equal(fieldMatchesSearchNeedle("trusted local service provider", "ider"), false);
});

test("ider does not fuzzy-match idler (search idler for automotive parts)", () => {
  assert.equal(fieldMatchesSearchNeedle("idler pulley replacement", "ider"), false);
  assert.equal(fieldMatchesSearchNeedle("We stock idler kits", "ider"), false);
});

test("ider regression listing with provider only", () => {
  const listing = {
    displayName: "Auto Repairs",
    description: "Reliable service provider in Roodepoort.",
    locationLabel: "Roodepoort",
    services: [{ name: "General repairs", keywords: "repairs" }],
    categories: [{ name: "Automotive" }],
  };
  assert.equal(listingMatchesSearchTokens(listing, ["ider"]), false);
});

test("idler matches automotive listing", () => {
  const listing = {
    displayName: "Diesel Works",
    description: "Idler and tensioner specialists.",
    locationLabel: "Krugersdorp",
    services: [{ name: "Idler pulley", keywords: "idler pulley" }],
    categories: [{ name: "Automotive" }],
  };
  assert.equal(listingMatchesSearchTokens(listing, ["idler"]), true);
});