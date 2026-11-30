"use server";

// BIOLANE_UNIVERSE_AUDIT_V24_39F

import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

async function requireAdmin() {
  return requireAdminAccess("manageContent");
}

function readFields(data: FormData) {
  const name = data.get("name");
  const slug = data.get("slug");

  if (
    typeof name !== "string" ||
    typeof slug !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 100 ||
    slug.length > 100 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    throw new Error("Nom ou identifiant URL invalide.");
  }

  return { name: name.trim(), slug };
}

function readId(data: FormData) {
  const id = data.get("id");

  if (typeof id !== "string" || !id || id.length > 100) {
    throw new Error("Identifiant univers invalide.");
  }

  return id;
}

function refresh() {
  revalidatePath("/admin/univers");
  revalidatePath("/admin");
  revalidatePath("/admin/produits");
  revalidatePath("/admin/historique");
}

export async function createUniverse(data: FormData) {
  const actor = await requireAdmin();
  const fields = readFields(data);
  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const universe = await tx.universe.create({
      data: fields,
      select: {
        id: true,
      },
    });

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "UNIVERSE_CREATED",
        entityType: "Universe",
        entityId: universe.id,
        details: {
          name: fields.name,
          slug: fields.slug,
        },
      },
    });
  });

  refresh();
}

export async function updateUniverse(data: FormData) {
  const actor = await requireAdmin();
  const id = readId(data);
  const fields = readFields(data);
  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const existing = await tx.universe.findUnique({
      where: { id },
      select: {
        name: true,
        slug: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!existing) {
      throw new Error("Univers introuvable.");
    }

    // Conserver la stabilite des URL des univers utilises.
    if (
      existing._count.products > 0 &&
      fields.slug !== existing.slug
    ) {
      throw new Error(
        "Impossible de changer l'URL d'un univers contenant des produits."
      );
    }

    const changes: Record<string, {
      before: string;
      after: string;
    }> = {};

    if (existing.name !== fields.name) {
      changes.name = {
        before: existing.name,
        after: fields.name,
      };
    }

    if (existing.slug !== fields.slug) {
      changes.slug = {
        before: existing.slug,
        after: fields.slug,
      };
    }

    const changedFields = Object.keys(changes);

    if (changedFields.length === 0) {
      return;
    }

    const slugChanged = existing.slug !== fields.slug;

    const result = await tx.universe.updateMany({
      where: {
        id,
        name: existing.name,
        slug: existing.slug,
        ...(slugChanged
          ? { products: { none: {} } }
          : {}),
      },
      data: fields,
    });

    if (result.count !== 1) {
      throw new Error(
        "Univers modifie entre-temps. Rechargez la page."
      );
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "UNIVERSE_UPDATED",
        entityType: "Universe",
        entityId: id,
        details: {
          changedFields,
          changes,
        },
      },
    });
  });

  refresh();
}

export async function removeUniverse(data: FormData) {
  const actor = await requireAdmin();
  const id = readId(data);

  if (data.get("confirmRemoval") !== "yes") {
    throw new Error("Retrait non confirme.");
  }

  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const existing = await tx.universe.findUnique({
      where: { id },
      select: {
        name: true,
        slug: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!existing) {
      throw new Error("Univers introuvable.");
    }

    if (existing._count.products > 0) {
      throw new Error(
        "Cet univers contient des produits et ne peut pas etre retire."
      );
    }

    const result = await tx.universe.deleteMany({
      where: {
        id,
        products: { none: {} },
      },
    });

    if (result.count !== 1) {
      throw new Error(
        "Retrait refuse : univers encore utilise."
      );
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "UNIVERSE_DELETED",
        entityType: "Universe",
        entityId: id,
        details: {
          name: existing.name,
          slug: existing.slug,
        },
      },
    });
  });

  refresh();
}