"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { isValidGtin } from "@/lib/biolane-barcode";

function readField(form: FormData, name: string, max: number) {
  const value = form.get(name);

  if (typeof value !== "string" || value.length > max) {
    throw new Error(`Champ ${name} invalide.`);
  }

  return value.trim();
}



export async function createAdminProduct(form: FormData) {
  const actor = await requireAdminAccess("manageContent");

  const name = readField(form, "name", 180);
  const slug = readField(form, "slug", 180).toLowerCase();
  const barcode = readField(form, "barcode", 32);
  const format = readField(form, "format", 120);
  const description = readField(form, "description", 5000);
  const universeId = readField(form, "universeId", 100);

  if (name.length < 2) {
    throw new Error("Le nom du produit doit contenir au moins 2 caracteres.");
  }

  if (
    slug.length < 3 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    throw new Error(
      "Slug invalide : utilisez des lettres minuscules, chiffres et tirets."
    );
  }

  if (barcode && (!/^\d{13}$/.test(barcode) || !isValidGtin(barcode))) {
    throw new Error(
      "Code-barres EAN-13 invalide : verifiez les 13 chiffres et la cle."
    );
  }

  if (!universeId) {
    throw new Error("Veuillez choisir un univers.");
  }

  const db = getBiolaneAdminPrisma();

  const universe = await db.universe.findUnique({
    where: { id: universeId },
    select: { id: true },
  });

  if (!universe) {
    throw new Error("Univers introuvable.");
  }

  const duplicate = await db.product.findFirst({
    where: {
      OR: [
        { slug },
        ...(barcode ? [{ barcode }] : []),
      ],
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new Error(
      "Ce slug ou ce code-barres est deja utilise."
    );
  }

  const product = await db.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        id: randomUUID(),
        name,
        slug,
        barcode: barcode || null,
        description: description || null,
        format: format || null,
        universeId,
        source: "admin",
        status: "A_VALIDER",
        featured: false,
      },
      select: { id: true },
    });

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "PRODUCT_CREATED",
        entityType: "Product",
        entityId: created.id,
        details: {
          status: "A_VALIDER",
          source: "admin",
        },
      },
    });

    return created;
  });

  revalidatePath("/admin");
  revalidatePath("/admin/produits");
  revalidatePath("/admin/univers");

  redirect(
    `/admin/produits/${encodeURIComponent(product.id)}/modifier`
  );
}
