import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  biolaneAdminPrisma?: PrismaClient;
};

export function getBiolaneAdminPrisma(): PrismaClient {
  const connection = process.env.DATABASE_URL;

  if (!connection) {
    throw new Error("DATABASE_URL manquante.");
  }

  const url = new URL(connection);

  if (
    url.protocol !== "postgresql:" ||
    url.hostname !== "127.0.0.1" ||
    url.port !== "5434" ||
    url.pathname !== "/biolane_dev" ||
    url.username !== "biolane_app"
  ) {
    throw new Error("Connexion PostgreSQL Biolane non autorisee.");
  }

  if (!globalForPrisma.biolaneAdminPrisma) {
    const adapter = new PrismaPg({
      connectionString: connection,
    });

    globalForPrisma.biolaneAdminPrisma =
      new PrismaClient({ adapter });
  }

  return globalForPrisma.biolaneAdminPrisma;
}