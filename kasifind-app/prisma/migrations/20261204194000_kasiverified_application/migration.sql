-- CreateEnum
CREATE TYPE "KfKasiVerifiedApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');

-- CreateEnum
CREATE TYPE "KfKasiVerifiedDocumentKind" AS ENUM ('IDENTITY', 'SUPPORTING');

-- CreateTable
CREATE TABLE "KfKasiVerifiedApplication" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "KfKasiVerifiedApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedByAdminId" TEXT,
    "declineNote" TEXT,
    "socialFacebook" TEXT,
    "socialInstagram" TEXT,
    "socialWebsite" TEXT,
    "socialOther" TEXT,

    CONSTRAINT "KfKasiVerifiedApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KfKasiVerifiedApplicationReference" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "KfKasiVerifiedApplicationReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KfKasiVerifiedApplicationDocument" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "kind" "KfKasiVerifiedDocumentKind" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KfKasiVerifiedApplicationDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KfKasiVerifiedApplication_listingId_status_idx" ON "KfKasiVerifiedApplication"("listingId", "status");

-- CreateIndex
CREATE INDEX "KfKasiVerifiedApplication_status_submittedAt_idx" ON "KfKasiVerifiedApplication"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "KfKasiVerifiedApplication_userId_submittedAt_idx" ON "KfKasiVerifiedApplication"("userId", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "KfKasiVerifiedApplication_listingId_pending_key" ON "KfKasiVerifiedApplication"("listingId") WHERE ("status" = 'PENDING');

-- CreateIndex
CREATE INDEX "KfKasiVerifiedApplicationReference_applicationId_idx" ON "KfKasiVerifiedApplicationReference"("applicationId");

-- CreateIndex
CREATE INDEX "KfKasiVerifiedApplicationDocument_applicationId_idx" ON "KfKasiVerifiedApplicationDocument"("applicationId");

-- AddForeignKey
ALTER TABLE "KfKasiVerifiedApplication" ADD CONSTRAINT "KfKasiVerifiedApplication_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "KfProviderListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KfKasiVerifiedApplication" ADD CONSTRAINT "KfKasiVerifiedApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "KfUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KfKasiVerifiedApplication" ADD CONSTRAINT "KfKasiVerifiedApplication_reviewedByAdminId_fkey" FOREIGN KEY ("reviewedByAdminId") REFERENCES "KfUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KfKasiVerifiedApplicationReference" ADD CONSTRAINT "KfKasiVerifiedApplicationReference_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "KfKasiVerifiedApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KfKasiVerifiedApplicationDocument" ADD CONSTRAINT "KfKasiVerifiedApplicationDocument_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "KfKasiVerifiedApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;