-- KasiVerified: admin-controlled trust badge (defaults off for all listings)
ALTER TABLE "KfProviderListing" ADD COLUMN "kasiVerified" BOOLEAN NOT NULL DEFAULT false;