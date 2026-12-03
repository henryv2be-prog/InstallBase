import assert from "node:assert/strict";
import test from "node:test";
import { pickListingShareImageUrl } from "@/lib/kasifind/listing-share-image";

test("pickListingShareImageUrl prefers first work photo", () => {
  assert.equal(
    pickListingShareImageUrl(["/uploads/a.jpg", "/uploads/b.jpg"], "/uploads/profile.jpg"),
    "/uploads/a.jpg"
  );
});

test("pickListingShareImageUrl falls back to profile", () => {
  assert.equal(pickListingShareImageUrl([], "/uploads/profile.jpg"), "/uploads/profile.jpg");
  assert.equal(pickListingShareImageUrl([], null), null);
});