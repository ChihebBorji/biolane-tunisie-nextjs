"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

const TEST_ID = "e10e7704-00c5-4bb1-b610-5e821021f1ed";
const TEST_SLUG = "test-admin-biolane-v24-28";
const TEST_NAME = "TEST ADMIN BIOLANE — À SUPPRIMER";

export async function deleteTestAdminProduct(
  productId: string,
  formData: FormData
) {
  await requireAdminAccess("manageContent");

  if (
    productId !== TEST_ID ||
    formData.get("confirmation") !==
      "SUPPRIMER test-admin-biolane-v24-28"
  ) {
    throw new Error("Confirmation de suppression invalide.");
  }

  const db = getBiolaneAdminPrisma();

  // Protection appliquee dans la requete SQL elle-meme :
  // impossible de supprimer un produit officiel, actif
  // ou possedant des images.
  const result = await db.product.deleteMany({
    where: {
      id: TEST_ID,
      slug: TEST_SLUG,
      name: TEST_NAME,
      source: "admin",
      status: { in: ["A_VALIDER", "BROUILLON"] },
      images: { none: {} },
    },
  });

  if (result.count !== 1) {
    throw new Error(
      "Suppression refusee : produit absent, actif, " +
      "modifie ou possedant des images."
    );
  }

  revalidatePath("/admin");
  revalidatePath("/admin/produits");
  revalidatePath("/admin/univers");

  redirect("/admin/produits");
}