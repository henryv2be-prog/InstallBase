import assert from "node:assert/strict";
import test from "node:test";
import { buildListingImageDelivery } from "@/lib/kasifind/listing-image-delivery";

test("listing hero delivery is identical for SSR and client when origin is omitted", () => {
  const path = "/uploads/listing-profile.jpeg";
  const ssr = buildListingImageDelivery(path, "hero", null);
  const client = buildListingImageDelivery(path, "hero", null);
  assert.equal(ssr.src, client.src);
  assert.equal(ssr.srcSet, client.srcSet);
  assert.match(ssr.src, /^\/uploads\//);
});

test("absolute site origin changes hero src and would mismatch SSR markup", () => {
  const path = "/uploads/listing-profile.jpeg";
  const relative = buildListingImageDelivery(path, "hero", null);
  const absolute = buildListingImageDelivery(path, "hero", "https://kasifind.com");
  assert.notEqual(relative.src, absolute.src);
  assert.match(absolute.src, /^https:\/\/kasifind\.com\/uploads\//);
});