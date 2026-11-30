"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

const allowedStatuses = [
  "A_VALIDER",
  "BROUILLON",
  "PUBLIE",
] as const;

export async function changeAdminProductVisibility(
  productId: string,
  formData: FormData
) {
  const actor = await requireAdminAccess("manageContent");

  if (
    typeof productId !== "string" ||
    !productId ||
    productId.length > 200
  ) {
    throw new Error("Identifiant produit invalide.");
  }

  const requested = formData.get("status");

  if (
    typeof requested !== "string" ||
    !allowedStatuses.some((status) => status === requested)
  ) {
    throw new Error("Statut produit invalide.");
  }

  const status = requested as (typeof allowedStatuses)[number];

  if (
    status === "PUBLIE" &&
    formData.get("confirmActivation") !== "yes"
  ) {
    throw new Error(
      "Vous devez confirmer explicitement l'activation."
    );
  }

  const db = getBiolaneAdminPrisma();

  // BIOLANE_VISIBILITY_GUARD_V24_29A
  // Les produits incomplets ne peuvent pas etre actives.
  if (status === "PUBLIE") {
    const product = await db.product.findUnique({
      where: { id: productId },
      select: {
        name: true,
        slug: true,
        description: true,
        images: {
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!product) {
      throw new Error("Produit introuvable.");
    }

    if (
      product.slug.startsWith("test-") ||
      product.name.trim().toUpperCase().startsWith("TEST ")
    ) {
      throw new Error(
        "Une fiche de test ne peut pas etre activee."
      );
    }

    if (!product.name.trim() || !product.description?.trim()) {
      throw new Error(
        "Renseignez le nom et la description avant activation."
      );
    }

    if (product.images.length === 0) {
      throw new Error(
        "Ajoutez au moins une image avant activation."
      );
    }
  }

  await db.$transaction(async (tx) => {
    const previous = await tx.product.findUnique({
      where: { id: productId },
      select: { status: true },
    });

    if (!previous) {
      throw new Error("Produit introuvable.");
    }

    if (previous.status === status) {
      return;
    }

    const result = await tx.product.updateMany({
      where: {
        id: productId,
        status: previous.status,
      },
      data: { status },
    });

    if (result.count !== 1) {
      throw new Error(
        "Modification impossible : statut modifie entre-temps."
      );
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "PRODUCT_STATUS_CHANGED",
        entityType: "Product",
        entityId: productId,
        details: {
          before: { status: previous.status },
          after: { status },
        },
      },
    });
  });

  const detailPath =
    `/admin/produits/${encodeURIComponent(productId)}`;

  revalidatePath("/admin");
  revalidatePath("/admin/produits");
  revalidatePath(detailPath);
  revalidatePath(`${detailPath}/modifier`);

  redirect(detailPath);
}