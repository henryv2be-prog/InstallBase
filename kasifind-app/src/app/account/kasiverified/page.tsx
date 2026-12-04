import { redirect } from "next/navigation";
import { KfKasiVerifiedApplicationForm } from "@/components/kasifind/kf-kasiverified-application-form";
import { KfKasiVerifiedHubCard } from "@/components/kasifind/kf-kasiverified-hub-card";
import { KfKasiVerifiedStatusView } from "@/components/kasifind/kf-kasiverified-status-view";
import { KfProviderHubNav } from "@/components/kasifind/kf-provider-hub-nav";
import { loginPathWithNext } from "@/lib/kasifind/auth-redirect";
import {
  getLatestKasiVerifiedApplicationForListing,
  resolveKasiVerifiedHubState,
} from "@/lib/kasifind/kasiverified-application";
import { getListingForUser } from "@/lib/kasifind/provider-listing";
import { getKasiFindPrisma, isKasiFindDbConfigured } from "@/lib/kasifind/prisma";
import { getKasiFindSessionUser } from "@/lib/kasifind/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "KasiVerified application",
};

export default async function AccountKasiVerifiedPage() {
  if (!isKasiFindDbConfigured()) {
    return (
      <div className="kf-card rounded-2xl p-6">
        <p>Set KASIFIND_DATABASE_URL to apply for KasiVerified.</p>
      </div>
    );
  }

  const user = await getKasiFindSessionUser();
  if (!user) redirect(loginPathWithNext("/account/kasiverified"));

  const listing = await getListingForUser(user.id);
  if (!listing) redirect("/account/listing");

  const latest = await getLatestKasiVerifiedApplicationForListing(listing.id);
  const hubState = resolveKasiVerifiedHubState(listing, latest);

  let statusView: React.ReactNode = null;
  if (latest && (hubState.kind === "pending" || hubState.kind === "declined")) {
    const kf = getKasiFindPrisma();
    const full = await kf.kfKasiVerifiedApplication.findUnique({
      where: { id: latest.id },
      select: {
        status: true,
        submittedAt: true,
        reviewedAt: true,
        declineNote: true,
        documents: { select: { originalName: true } },
        _count: { select: { references: true } },
      },
    });
    if (full && full.status === "PENDING") {
      statusView = (
        <KfKasiVerifiedStatusView
          status="PENDING"
          submittedAt={full.submittedAt}
          reviewedAt={full.reviewedAt}
          declineNote={full.declineNote}
          documentNames={full.documents.map((d) => d.originalName)}
          referenceCount={full._count.references}
        />
      );
    }
  }

  const showForm = hubState.kind === "eligible" || hubState.kind === "declined";

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <KfProviderHubNav />
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--kf-muted)]">
        Business hub
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-[var(--kf-charcoal)]">KasiVerified</h1>

      <KfKasiVerifiedHubCard state={hubState} />
      {statusView}
      {showForm ? <KfKasiVerifiedApplicationForm /> : null}
    </div>
  );
}