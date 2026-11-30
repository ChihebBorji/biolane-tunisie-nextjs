-- Biolane Admin - journal des activites
-- Cette migration ajoute uniquement AdminAuditLog.

CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorEmail" TEXT NOT NULL,
    "actorRole" "AdminRole" NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdminAuditLog_createdAt_idx"
    ON "AdminAuditLog"("createdAt");

CREATE INDEX "AdminAuditLog_actorId_createdAt_idx"
    ON "AdminAuditLog"("actorId", "createdAt");

CREATE INDEX "AdminAuditLog_entityType_entityId_idx"
    ON "AdminAuditLog"("entityType", "entityId");