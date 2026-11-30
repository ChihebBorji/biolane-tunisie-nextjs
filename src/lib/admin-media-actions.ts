"use server";

import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { requireAdminAccess } from "@/lib/admin-access";
import {
  storeAdminProductImage,
  discardAdminProductImage,
} from "@/lib/admin-media";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  await requireAdminAccess("manageContent");
}

function getUploadedFile(formData: FormData): File {
  const value = formData.get("imageFile");

  if (!(value instanceof File) || value.size === 0) {
    throw new Error("Selectionnez une image PNG, JPEG ou WebP.");
  }

  return value;
}

function refreshImages(productId: string) {
  const base = `/admin/produits/${encodeURIComponent(productId)}`;
  revalidatePath(`${base}/modifier`);
  revalidatePath(base);
}

async function cleanup(filename: string) {
  try {
    await discardAdminProductImage(filename);
  } catch {
    console.error("Nettoyage du nouveau media impossible.");
  }
}

export async function addProductImage(
  productId: string,
  formData: FormData
) {
  await requireAdmin();

  const file = getUploadedFile(formData);
  const db = getBiolaneAdminPrisma();

  const product = await db.product.findUnique({
    where: { id: productId },
    select: { status: true },
  });

  if (!product || !["A_VALIDER", "BROUILLON"].includes(product.status)) {
    throw new Error("Produit non modifiable.");
  }

  const stored = await storeAdminProductImage(file);

  try {
    await db.$transaction(async (tx) => {
      const current = await tx.product.findUnique({
        where: { id: productId },
        select: { status: true },
      });

      if (!current || !["A_VALIDER", "BROUILLON"].includes(current.status)) {
        throw new Error("Produit non modifiable.");
      }

      const last = await tx.productImage.aggregate({
        where: { productId },
        _max: { position: true },
      });

      await tx.productImage.create({
        data: {
          productId,
          path: stored.path,
          sourceName: stored.sourceName,
          position: (last._max.position ?? -1) + 1,
          alt: null,
          promotionalVariant: false,
        },
      });
    });
  } catch (error) {
    await cleanup(stored.filename);
    throw error;
  }

  refreshImages(productId);

  redirect(
    `/admin/produits/${encodeURIComponent(productId)}/modifier`
  );
}

export async function replaceProductImage(
  productId: string,
  formData: FormData
) {
  await requireAdmin();

  const imageId = formData.get("imageId");

  if (typeof imageId !== "string" || !imageId) {
    throw new Error("Image a remplacer invalide.");
  }

  const file = getUploadedFile(formData);
  const db = getBiolaneAdminPrisma();

  const existing = await db.productImage.findFirst({
    where: {
      id: imageId,
      productId,
      product: {
        is: { status: { in: ["A_VALIDER", "BROUILLON"] } },
      },
    },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Image introuvable ou non modifiable.");
  }

  const stored = await storeAdminProductImage(file);

  try {
    const result = await db.productImage.updateMany({
      where: {
        id: imageId,
        productId,
        product: {
          is: { status: { in: ["A_VALIDER", "BROUILLON"] } },
        },
      },
      data: {
        path: stored.path,
        sourceName: stored.sourceName,
      },
    });

    if (result.count !== 1) {
      throw new Error("Remplacement refuse.");
    }
  } catch (error) {
    await cleanup(stored.filename);
    throw error;
  }

  // L'ancien fichier n'est jamais supprime.
  refreshImages(productId);

  redirect(
    `/admin/produits/${encodeURIComponent(productId)}/modifier`
  );
}