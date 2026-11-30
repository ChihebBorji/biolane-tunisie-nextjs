-- AlterTable
ALTER TABLE "ProductImage" ADD COLUMN     "source_name" TEXT,
ADD COLUMN     "variante_promotionnelle" BOOLEAN NOT NULL DEFAULT false;
