"use server";

import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { requireAdminAccess } from "@/lib/admin-access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  await requireAdminAccess("manageContent");
}

function imageIdFrom(formData: FormData): string {
  const value = formData.get("imageId");

  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Identifiant image invalide.");
  }

  return value;
}

function refresh(productId: string) {
  const base = `/admin/produits/${encodeURIComponent(productId)}`;

  revalidatePath(base);
  revalidatePath(`${base}/modifier`);
}

export async function setMainProductImage(
  productId: string,
  formData: FormData
) {
  await requireAdmin();

  const selectedId = imageIdFrom(formData);
  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: {
        status: true,
        images: {
          orderBy: [
            { position: "asc" },
            { id: "asc" },
          ],
          select: { id: true },
        },
      },
    });

    if (!product || !["A_VALIDER", "BROUILLON"].includes(product.status)) {
      throw new Error("Produit non modifiable.");
    }

    if (!product.images.some((image) => image.id === selectedId)) {
      throw new Error("Image absente de ce produit.");
    }

    const ordered = [
      selectedId,
      ...product.images
        .filter((image) => image.id !== selectedId)
        .map((image) => image.id),
    ];

    for (let index = 0; index < ordered.length; index++) {
      await tx.productImage.update({
        where: { id: ordered[index] },
        data: { position: index },
      });
    }
  });

  refresh(productId);
  redirect(
    `/admin/produits/${encodeURIComponent(productId)}/modifier`
  );
}

export async function removeProductImage(
  productId: string,
  formData: FormData
) {
  await requireAdmin();

  const selectedId = imageIdFrom(formData);
  const confirmation = formData.get("confirmRemoval");

  if (confirmation !== "yes") {
    throw new Error("Confirmez le retrait de cette image.");
  }

  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: productId },
      select: {
        status: true,
        images: {
          orderBy: [
            { position: "asc" },
            { id: "asc" },
          ],
          select: { id: true },
        },
      },
    });

    if (!product || !["A_VALIDER", "BROUILLON"].includes(product.status)) {
      throw new Error("Produit non modifiable.");
    }

    if (product.images.length <= 1) {
      throw new Error(
        "Conservez au moins une image pour ce produit."
      );
    }

    if (!product.images.some((image) => image.id === selectedId)) {
      throw new Error("Image absente de ce produit.");
    }

    await tx.productImage.delete({
      where: { id: selectedId },
    });

    const remaining = product.images.filter(
      (image) => image.id !== selectedId
    );

    for (let index = 0; index < remaining.length; index++) {
      await tx.productImage.update({
        where: { id: remaining[index].id },
        data: { position: index },
      });
    }
  });

  // Retrait de l'association uniquement.
  // Aucun fichier original ou WebP n'est efface.
  refresh(productId);
  redirect(
    `/admin/produits/${encodeURIComponent(productId)}/modifier`
  );
}