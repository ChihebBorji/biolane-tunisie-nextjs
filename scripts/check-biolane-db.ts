import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: ".env.local" });

async function main() {
  const connection = process.env.DATABASE_URL;

  if (!connection) {
    throw new Error("DATABASE_URL absente");
  }

  const url = new URL(connection);

  if (
    url.protocol !== "postgresql:" ||
    url.hostname !== "127.0.0.1" ||
    url.port !== "5434" ||
    url.pathname !== "/biolane_dev" ||
    url.username !== "biolane_app"
  ) {
    throw new Error("Connexion PostgreSQL non autorisee");
  }

  const adapter = new PrismaPg({
    connectionString: connection,
  });

  const prisma = new PrismaClient({ adapter });

  try {
    const [univers, produits, images] = await Promise.all([
      prisma.universe.count(),
      prisma.product.count(),
      prisma.productImage.count(),
    ]);

    console.log("===== CONNEXION PRISMA BIOLANE =====");
    console.log("Base : biolane_dev");
    console.log("Univers :", univers);
    console.log("Produits :", produits);
    console.log("Images :", images);

    if (univers !== 0 || produits !== 0 || images !== 0) {
      throw new Error("La base n'est plus vide.");
    }

    console.log("Connexion Prisma : OK");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Echec du controle :", error.message);
  process.exitCode = 1;
});