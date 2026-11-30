
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import AdminProductsTable from "@/components/admin/AdminProductsTable";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdminAccess("view");

  const prisma = getBiolaneAdminPrisma();

  const databaseProducts = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
        barcode: true,
      format: true,
      status: true,
      universe: {
        select: {
          slug: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  const products = databaseProducts.map((product) => ({
    id: product.id,
    nom: product.name,
    slug: product.slug,
    barcode: product.barcode ?? "",
    univers: product.universe.slug,
    format: product.format ?? "",
    statut: product.status.toLowerCase(),
  }));

  return (
    <>
      <div style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "0 22px 12px",
        display: "flex",
        justifyContent: "flex-end",
      }}>
        <Link
          href="/admin/produits/nouveau"
          style={{
            display: "inline-block",
            padding: "11px 17px",
            background: "#155e95",
            color: "#ffffff",
            borderRadius: 9,
            textDecoration: "none",
            fontWeight: 700,
          }}
        >
          + Nouveau produit
        </Link>
      </div>
      <AdminProductsTable products={products} />
    </>
  );
}