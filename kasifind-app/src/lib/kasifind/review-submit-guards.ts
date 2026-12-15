/** True when a signed-in user must not submit a review for this listing (self-review). */
export function isOwnListingReviewBlocked(
  sessionUserId: string | null | undefined,
  listingUserId: string
): boolean {
  return sessionUserId != null && sessionUserId === listingUserId;
}