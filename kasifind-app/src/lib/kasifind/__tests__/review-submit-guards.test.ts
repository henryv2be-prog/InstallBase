import assert from "node:assert/strict";
import { test } from "node:test";
import { isOwnListingReviewBlocked } from "@/lib/kasifind/review-submit-guards";

test("isOwnListingReviewBlocked when session matches listing owner", () => {
  assert.equal(isOwnListingReviewBlocked("user_a", "user_a"), true);
});

test("isOwnListingReviewBlocked when session is another user", () => {
  assert.equal(isOwnListingReviewBlocked("user_a", "user_b"), false);
});

test("isOwnListingReviewBlocked when anonymous", () => {
  assert.equal(isOwnListingReviewBlocked(null, "user_b"), false);
  assert.equal(isOwnListingReviewBlocked(undefined, "user_b"), false);
});