import {
  kfAdminDeleteListingAction,
  kfAdminModerateListingAction,
  kfAdminSetListingFeaturedAction,
  kfAdminSetListingKasiVerifiedAction,
  kfAdminUnpublishListingAction,
} from "@/lib/kasifind/admin-actions";
import { KfAdminDeleteButton } from "@/components/kasifind/kf-admin-delete-button";

type Props = {
  listingId: string;
  featured: boolean;
  kasiVerified: boolean;
  compact?: boolean;
  /** Mobile-friendly moderation layout (primary approve/reject first). */
  reviewLayout?: boolean;
};

export function KfAdminListingQuickActions({
  listingId,
  featured,
  kasiVerified,
  compact,
  reviewLayout,
}: Props) {
  const btnClass = compact ? "kf-btn kf-btn-outline text-xs" : "kf-btn kf-btn-outline text-sm";
  const primaryClass = compact ? "kf-btn kf-btn-primary text-xs" : "kf-btn kf-btn-primary text-sm";

  const approveForm = (
    <form action={kfAdminModerateListingAction}>
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="decision" value="APPROVED" />
      <button type="submit" className={primaryClass}>
        Approve
      </button>
    </form>
  );

  const rejectForm = (
    <form action={kfAdminModerateListingAction}>
      <input type="hidden" name="listingId" value={listingId} />
      <input type="hidden" name="decision" value="REJECTED" />
      <button type="submit" className={btnClass}>
        Reject
      </button>
    </form>
  );

  if (reviewLayout) {
    return (
      <div className="kf-admin-listing-quick-actions kf-admin-listing-quick-actions--review">
        <div className="kf-admin-listing-quick-actions__primary">
          {approveForm}
          {rejectForm}
        </div>
        <div className="kf-admin-listing-quick-actions__secondary">
          <form action={kfAdminSetListingFeaturedAction}>
            <input type="hidden" name="listingId" value={listingId} />
            <input type="hidden" name="featured" value={featured ? "false" : "true"} />
            <button type="submit" className={btnClass}>
              {featured ? "Unfeature" : "Feature"}
            </button>
          </form>
          <form action={kfAdminSetListingKasiVerifiedAction}>
            <input type="hidden" name="listingId" value={listingId} />
            <input type="hidden" name="kasiVerified" value={kasiVerified ? "false" : "true"} />
            <button type="submit" className={btnClass}>
              {kasiVerified ? "Remove KasiVerified" : "KasiVerified"}
            </button>
          </form>
          <form action={kfAdminUnpublishListingAction}>
            <input type="hidden" name="listingId" value={listingId} />
            <button type="submit" className={btnClass}>
              Unpublish
            </button>
          </form>
          <KfAdminDeleteButton
            action={kfAdminDeleteListingAction}
            hiddenFields={{ listingId }}
            label="Delete"
            confirmMessage="Delete this listing permanently?"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="kf-admin-listing-quick-actions">
      {approveForm}
      {rejectForm}
      <form action={kfAdminSetListingFeaturedAction}>
        <input type="hidden" name="listingId" value={listingId} />
        <input type="hidden" name="featured" value={featured ? "false" : "true"} />
        <button type="submit" className={btnClass}>
          {featured ? "Unfeature" : "Feature"}
        </button>
      </form>
      <form action={kfAdminSetListingKasiVerifiedAction}>
        <input type="hidden" name="listingId" value={listingId} />
        <input type="hidden" name="kasiVerified" value={kasiVerified ? "false" : "true"} />
        <button type="submit" className={btnClass}>
          {kasiVerified ? "Remove KasiVerified" : "KasiVerified"}
        </button>
      </form>
      <form action={kfAdminUnpublishListingAction}>
        <input type="hidden" name="listingId" value={listingId} />
        <button type="submit" className={btnClass}>
          Unpublish
        </button>
      </form>
      <KfAdminDeleteButton
        action={kfAdminDeleteListingAction}
        hiddenFields={{ listingId }}
        label="Delete"
        confirmMessage="Delete this listing permanently?"
      />
    </div>
  );
}