"use server";

import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import {
  storeAdminProductImage,
  discardAdminProductImage,
} from "@/lib/admin-media";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  return requireAdminAccess("manageContent");
}

function field(data: FormData, name: string, limit: number) {
  const value = data.get(name);

  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, limit);
}

function bannerFields(data: FormData) {
  const title = field(data, "title", 140);
  const altText = field(data, "altText", 180);
  const targetUrl = field(data, "targetUrl", 500);
  const placement = field(data, "placement", 30);
  const rawPosition = field(data, "position", 5);

  if (title.length < 2) {
    throw new Error("Le titre doit contenir au moins deux caracteres.");
  }

  if (
    !["accueil", "catalogue", "conseils"].includes(placement)
  ) {
    throw new Error("Emplacement invalide.");
  }

  if (
    targetUrl &&
    (
      !targetUrl.startsWith("/") ||
      targetUrl.startsWith("//") ||
      targetUrl.includes("\\")
    )
  ) {
    throw new Error("Utilisez un lien interne commencant par /.");
  }

  if (!/^\d{1,4}$/.test(rawPosition)) {
    throw new Error("Position invalide (0 a 9999).");
  }

  return {
    title,
    altText: altText || null,
    targetUrl: targetUrl || null,
    placement,
    position: Number(rawPosition),
  };
}

function imageFrom(data: FormData): File | null {
  const value = data.get("imageFile");

  if (!(value instanceof File) || value.size === 0) {
    return null;
  }

  return value;
}

async function cleanup(filename: string | undefined) {
  if (!filename) return;

  try {
    await discardAdminProductImage(filename);
  } catch {
    console.error("Nettoyage d'un media non reference impossible.");
  }
}

// BIOLANE_BANNER_AUDIT_V24_39I
export async function createBanner(data: FormData) {
  const actor = await requireAdmin();
  const fields = bannerFields(data);
  const image = imageFrom(data);

  if (!image) {
    throw new Error("Selectionnez une image pour la banniere.");
  }

  const stored = await storeAdminProductImage(image);

  try {
    await getBiolaneAdminPrisma().$transaction(async (tx) => {
      const banner = await tx.banner.create({
        data: {
          ...fields,
          imagePath: stored.path,
          status: "BROUILLON",
        },
        select: { id: true },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "BANNER_CREATED",
          entityType: "Banner",
          entityId: banner.id,
          details: {
            title: fields.title,
            placement: fields.placement,
            position: fields.position,
            imageAdded: true,
          },
        },
      });
    });
  } catch (error) {
    await cleanup(stored.filename);
    throw error;
  }

  revalidatePath("/admin/bannieres");
  revalidatePath("/admin/historique");
}

export async function saveBanner(data: FormData) {
  const actor = await requireAdmin();

  const id = field(data, "id", 100);
  if (!id) throw new Error("Banniere invalide.");

  const db = getBiolaneAdminPrisma();

  const existing = await db.banner.findFirst({
    where: { id, status: "BROUILLON" },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Banniere introuvable ou non modifiable.");
  }

  const fields = bannerFields(data);
  const image = imageFrom(data);
  const stored = image
    ? await storeAdminProductImage(image)
    : null;

  try {
    await db.$transaction(async (tx) => {
      const previous = await tx.banner.findFirst({
        where: { id, status: "BROUILLON" },
        select: {
          title: true,
          altText: true,
          targetUrl: true,
          placement: true,
          position: true,
          imagePath: true,
          updatedAt: true,
        },
      });

      if (!previous) {
        throw new Error("Banniere introuvable ou non modifiable.");
      }

      const changes: Record<string, {
        before: string | null;
        after: string | null;
      }> = {};

      for (const key of [
        "title", "altText", "targetUrl", "placement",
      ] as const) {
        const before = previous[key];
        const after = fields[key];

        if (before !== after) {
          changes[key] = { before, after };
        }
      }

      if (previous.position !== fields.position) {
        changes.position = {
          before: String(previous.position),
          after: String(fields.position),
        };
      }

      const imageChanged = stored !== null;
      const changedFields = Object.keys(changes);

      if (imageChanged) changedFields.push("imagePath");

      if (changedFields.length === 0) return;

      const result = await tx.banner.updateMany({
        where: {
          id,
          status: "BROUILLON",
          updatedAt: previous.updatedAt,
        },
        data: {
          ...fields,
          ...(stored ? { imagePath: stored.path } : {}),
        },
      });

      if (result.count !== 1) {
        throw new Error(
          "Banniere modifiee entre-temps. Rechargez la page."
        );
      }

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "BANNER_UPDATED",
          entityType: "Banner",
          entityId: id,
          details: {
            changedFields,
            changes,
            imageChanged,
          },
        },
      });
    });
  } catch (error) {
    await cleanup(stored?.filename);
    throw error;
  }

  // Les anciens fichiers physiques restent conserves.
  revalidatePath("/admin/bannieres");
  revalidatePath("/admin/historique");
}

export async function removeBanner(data: FormData) {
  const actor = await requireAdmin();
  const id = field(data, "id", 100);

  if (!id || data.get("confirmRemoval") !== "yes") {
    throw new Error("Confirmez le retrait de cette banniere.");
  }

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const previous = await tx.banner.findFirst({
      where: { id, status: "BROUILLON" },
      select: {
        title: true,
        placement: true,
        position: true,
      },
    });

    if (!previous) {
      throw new Error("Banniere introuvable ou non supprimable.");
    }

    const result = await tx.banner.deleteMany({
      where: { id, status: "BROUILLON" },
    });

    if (result.count !== 1) {
      throw new Error("Suppression refusee.");
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "BANNER_DELETED",
        entityType: "Banner",
        entityId: id,
        details: {
          title: previous.title,
          placement: previous.placement,
          position: previous.position,
        },
      },
    });
  });

  // Retrait de la ligne uniquement. Aucun fichier physique supprime.
  revalidatePath("/admin/bannieres");
  revalidatePath("/admin/historique");
}