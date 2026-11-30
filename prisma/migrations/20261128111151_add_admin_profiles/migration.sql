-- CreateTable
CREATE TABLE "AdminProfile" (
    "actorId" TEXT NOT NULL,
    "displayName" TEXT,
    "avatarFilename" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminProfile_pkey" PRIMARY KEY ("actorId")
);
