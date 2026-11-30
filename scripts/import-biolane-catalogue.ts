import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, ProductStatus } from "../src/generated/prisma/client";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";

config({ path: ".env.local" });

type ImageJson = {
  url: string;
  source_name: string;
  variante_promotionnelle: boolean;
};

type ProductJson = {
  id: string;
  slug: string;
  nom: string;
  univers: string;
  images: ImageJson[];
  source: string | null;
  statut: string;
  format: string | null;
  description: string | null;
  mise_en_avant: boolean;
};

const allowedUniverses = [
  "atopique",
  "bain",
  "soin",
  "toilette",
  "change",
];

const apply = process.argv.includes("--apply");

if (process.argv.some((arg) =>
  arg.startsWith("--") && arg !== "--apply"
)) {
  throw new Error("Argument inconnu.");
}

const connection = process.env.DATABASE_URL;

if (!connection) {
  throw new Error("DATABASE_URL absente.");
}

const url = new URL(connection);

if (
  url.protocol !== "postgresql:" ||
  url.hostname !== "127.0.0.1" ||
  url.port !== "5434" ||
  url.pathname !== "/biolane_dev" ||
  url.username !== "biolane_app"
) {
  throw new Error("Seule la base locale biolane_dev est autorisee.");
}

const raw = JSON.parse(
  readFileSync(resolve("data/catalogue-provisoire.json"), "utf8")
) as unknown;

if (!Array.isArray(raw) || raw.length !== 22) {
  throw new Error("Le catalogue doit contenir exactement 22 produits.");
}

const products = raw as ProductJson[];

const ids = new Set<string>();
const slugs = new Set<string>();
const universeCounts = new Map<string, number>();
let imageCount = 0;

for (const p of products) {
  if (
    !p ||
    typeof p.id !== "string" || !p.id.trim() ||
    typeof p.slug !== "string" || !p.slug.trim() ||
    typeof p.nom !== "string" || !p.nom.trim()
  ) {
    throw new Error("Produit incomplet.");
  }

  if (ids.has(p.id) || slugs.has(p.slug)) {
    throw new Error(`ID ou slug duplique : ${p.slug}`);
  }

  ids.add(p.id);
  slugs.add(p.slug);

  if (p.statut !== "a_valider") {
    throw new Error(`Statut interdit : ${p.slug}`);
  }

  if (!allowedUniverses.includes(p.univers)) {
    throw new Error(`Univers inconnu : ${p.slug}`);
  }

  if (
    typeof p.mise_en_avant !== "boolean" ||
    !Array.isArray(p.images) ||
    p.images.length === 0
  ) {
    throw new Error(`Donnees invalides : ${p.slug}`);
  }

  for (const field of ["description", "format", "source"] as const) {
    if (p[field] != null && typeof p[field] !== "string") {
      throw new Error(`Champ ${field} invalide : ${p.slug}`);
    }
  }

  for (const img of p.images) {
    if (
      !img ||
      typeof img.url !== "string" ||
      !/^\/produits\/[^/]+$/.test(img.url) ||
      img.url.includes("..") ||
      typeof img.source_name !== "string" ||
      typeof img.variante_promotionnelle !== "boolean"
    ) {
      throw new Error(`Image invalide : ${p.slug}`);
    }

    const imageFile = join(
      process.cwd(),
      "public",
      img.url.slice(1)
    );

    if (!existsSync(imageFile)) {
      throw new Error(`Fichier image introuvable : ${img.url}`);
    }

    imageCount++;
  }

  universeCounts.set(
    p.univers,
    (universeCounts.get(p.univers) ?? 0) + 1
  );
}

if (
  universeCounts.size !== 5 ||
  imageCount !== 24
) {
  throw new Error("Nombre d'univers ou d'images inattendu.");
}

const expectedCounts: Record<string, number> = {
  atopique: 3,
  bain: 5,
  soin: 4,
  toilette: 6,
  change: 4,
};

for (const [slug, expected] of Object.entries(expectedCounts)) {
  if (universeCounts.get(slug) !== expected) {
    throw new Error(`Repartition incorrecte : ${slug}`);
  }
}

const adapter = new PrismaPg({ connectionString: connection });
const prisma = new PrismaClient({ adapter });

async function main() {
  const identity = await prisma.$queryRaw<
    Array<{ db: string; username: string }>
  >`SELECT current_database() AS db, current_user AS username`;

  if (
    identity.length !== 1 ||
    identity[0].db !== "biolane_dev" ||
    identity[0].username !== "biolane_app"
  ) {
    throw new Error("Identite PostgreSQL inattendue.");
  }

  const counts = await Promise.all([
    prisma.universe.count(),
    prisma.product.count(),
    prisma.productImage.count(),
  ]);

  if (counts.some((count) => count !== 0)) {
    throw new Error("Base non vide. Import refuse.");
  }

  console.log("===== IMPORT BIOLANE =====");
  console.log("Base : biolane_dev");
  console.log("Univers :", universeCounts.size);
  console.log("Produits :", products.length);
  console.log("Images :", imageCount);
  console.log("Statut : A_VALIDER pour tous");

  if (!apply) {
    console.log("SIMULATION OK - aucune donnee inseree.");
    return;
  }

  await prisma.$transaction(async (tx) => {
    const initial = await Promise.all([
      tx.universe.count(),
      tx.product.count(),
      tx.productImage.count(),
    ]);

    if (initial.some((count) => count !== 0)) {
      throw new Error("Base non vide pendant la transaction.");
    }

    const universeIds = new Map<string, string>();

    for (const slug of allowedUniverses) {
      const universe = await tx.universe.create({
        data: {
          slug,
          name: slug.charAt(0).toUpperCase() + slug.slice(1),
        },
      });

      universeIds.set(slug, universe.id);
    }

    for (const p of products) {
      const universeId = universeIds.get(p.univers);

      if (!universeId) {
        throw new Error(`Univers absent : ${p.univers}`);
      }

      await tx.product.create({
        data: {
          id: p.id,
          slug: p.slug,
          name: p.nom,
          description: p.description || null,
          format: p.format || null,
          source: p.source || null,
          status: ProductStatus.A_VALIDER,
          featured: p.mise_en_avant,
          universeId,
          images: {
            create: p.images.map((img, position) => ({
              path: img.url,
              position,
              sourceName: img.source_name,
              promotionalVariant: img.variante_promotionnelle,
              alt: p.nom,
            })),
          },
        },
      });
    }

    const [u, p, i, published] = await Promise.all([
      tx.universe.count(),
      tx.product.count(),
      tx.productImage.count(),
      tx.product.count({
        where: { status: ProductStatus.PUBLIE },
      }),
    ]);

    if (u !== 5 || p !== 22 || i !== 24 || published !== 0) {
      throw new Error("Verification finale echouee. Annulation.");
    }
  }, {
    maxWait: 10000,
    timeout: 60000,
  });

  console.log("IMPORT REUSSI : 5 univers, 22 produits, 24 images.");
  console.log("Produits publies : 0");
}

main()
  .catch((error) => {
    console.error("ECHEC :", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });