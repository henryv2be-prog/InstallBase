import assert from "node:assert/strict";
import test from "node:test";
import { APPROXIMATE_MAP_RADIUS_M } from "@/lib/kasifind/location-display";
import { LISTING_WIZARD_HELP } from "@/lib/kasifind/listing-wizard-help-copy";

test("listing wizard map privacy help links to privacy policy", () => {
  assert.equal(APPROXIMATE_MAP_RADIUS_M, 1000);
  assert.equal(LISTING_WIZARD_HELP.mapPrivacy.policyHref, "/privacy");
  assert.equal(LISTING_WIZARD_HELP.registration.policyHref, "/privacy");
});

test("listing wizard help titles are defined for core fields", () => {
  for (const key of [
    "displayName",
    "description",
    "phone",
    "whatsapp",
    "locationLabel",
    "mapPin",
    "mapPrivacy",
    "categories",
    "services",
    "profilePhoto",
    "workPhotos",
    "photoTips",
    "publish",
    "registration",
    "email",
  ] as const) {
    assert.ok(LISTING_WIZARD_HELP[key].title.length > 2);
  }
});