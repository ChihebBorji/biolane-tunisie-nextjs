-- CreateEnum
CREATE TYPE "PartnerRequestStatus" AS ENUM ('NOUVELLE', 'EN_COURS', 'ACCEPTEE', 'REFUSEE');

-- CreateTable
CREATE TABLE "PartnerRequest" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "etablissement" TEXT NOT NULL,
    "responsable" TEXT NOT NULL,
    "ville" TEXT NOT NULL,
    "gouvernorat" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT,
    "status" "PartnerRequestStatus" NOT NULL DEFAULT 'NOUVELLE',
    "internalNotes" TEXT,
    "consentedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PartnerRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PartnerRequest_status_createdAt_idx" ON "PartnerRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PartnerRequest_gouvernorat_createdAt_idx" ON "PartnerRequest"("gouvernorat", "createdAt");
