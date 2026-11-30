"use server";

import { requireAdminAccess } from "@/lib/admin-access";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import {
  storeAdminProductImage,
  discardAdminProductImage,
} from "@/lib/admin-media";

async function requireAdmin() {
  return requireAdminAccess("manageContent");
}

function value(data: FormData, name: string, max: number) {
  const raw = data.get(name);

  if (typeof raw !== "string") {
    return "";
  }

  if (raw.length > max) {
    throw new Error(`Champ ${name} trop long.`);
  }

  return raw.trim();
}

function adviceFields(data: FormData) {
  const title = value(data, "title", 160);
  const slug = value(data, "slug", 160);
  const excerpt = value(data, "excerpt", 600);
  const content = value(data, "content", 30000);
  const category = value(data, "category", 80);

  if (title.length < 2 || content.length < 10) {
    throw new Error("Titre ou contenu insuffisant.");
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Identifiant URL invalide.");
  }

  return {
    title,
    slug,
    excerpt: excerpt || null,
    content,
    category: category || null,
  };
}

function uploadedImage(data: FormData): File | null {
  const file = data.get("imageFile");
  if (!(file instanceof File) || file.size === 0) return null;
  return file;
}

async function cleanup(filename?: string) {
  if (!filename) return;

  try {
    await discardAdminProductImage(filename);
  } catch {
    console.error("Nettoyage media Conseil impossible.");
  }
}

 // BIOLANE_CONTENT_AUDIT_V24_39K
export async function createAdvice(data: FormData) {
  const actor = await requireAdmin();
  const values = adviceFields(data);
  const image = uploadedImage(data);

  const stored = image
    ? await storeAdminProductImage(image)
    : null;

  try {
    await getBiolaneAdminPrisma().$transaction(async (tx) => {
      const advice = await tx.advice.create({
        data: {
          ...values,
          coverImagePath: stored?.path || null,
          status: "BROUILLON",
        },
        select: { id: true },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "ADVICE_CREATED",
          entityType: "Advice",
          entityId: advice.id,
          details: {
            title: values.title,
            slug: values.slug,
            category: values.category,
            imageAdded: stored !== null,
          },
        },
      });
    });
  } catch (error) {
    await cleanup(stored?.filename);
    throw error;
  }

  revalidatePath("/admin/conseils");
  revalidatePath("/admin/historique");
}

export async function updateAdvice(data: FormData) {
  const actor = await requireAdmin();
  const id = value(data, "id", 100);

  if (!id) throw new Error("Conseil invalide.");

  const db = getBiolaneAdminPrisma();

  const existing = await db.advice.findFirst({
    where: { id, status: "BROUILLON" },
    select: { id: true },
  });

  if (!existing) {
    throw new Error("Conseil introuvable ou non modifiable.");
  }

  const next = adviceFields(data);
  const image = uploadedImage(data);

  const stored = image
    ? await storeAdminProductImage(image)
    : null;

  try {
    await db.$transaction(async (tx) => {
      const previous = await tx.advice.findFirst({
        where: { id, status: "BROUILLON" },
        select: {
          title: true,
          slug: true,
          excerpt: true,
          content: true,
          category: true,
          updatedAt: true,
        },
      });

      if (!previous) {
        throw new Error("Conseil introuvable ou non modifiable.");
      }

      const changes: Record<string, {
        before: string | null;
        after: string | null;
      }> = {};

      for (const key of [
        "title", "slug", "excerpt", "content", "category",
      ] as const) {
        if (previous[key] !== next[key]) {
          changes[key] = {
            before: previous[key],
            after: next[key],
          };
        }
      }

      const imageChanged = stored !== null;
      const changedFields = Object.keys(changes);

      if (imageChanged) {
        changedFields.push("coverImagePath");
      }

      if (changedFields.length === 0) return;

      const result = await tx.advice.updateMany({
        where: {
          id,
          status: "BROUILLON",
          updatedAt: previous.updatedAt,
        },
        data: {
          ...next,
          ...(stored ? { coverImagePath: stored.path } : {}),
        },
      });

      if (result.count !== 1) {
        throw new Error(
          "Conseil modifie entre-temps. Rechargez la page."
        );
      }

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "ADVICE_UPDATED",
          entityType: "Advice",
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
  revalidatePath("/admin/conseils");
  revalidatePath("/admin/historique");
}

export async function removeAdvice(data: FormData) {
  const actor = await requireAdmin();
  const id = value(data, "id", 100);

  if (!id || data.get("confirmRemoval") !== "yes") {
    throw new Error("Confirmez le retrait.");
  }

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const previous = await tx.advice.findFirst({
      where: { id, status: "BROUILLON" },
      select: { title: true, slug: true },
    });

    if (!previous) {
      throw new Error("Conseil introuvable ou non modifiable.");
    }

    const result = await tx.advice.deleteMany({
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
        action: "ADVICE_DELETED",
        entityType: "Advice",
        entityId: id,
        details: {
          title: previous.title,
          slug: previous.slug,
        },
      },
    });
  });

  // Aucun fichier physique existant n'est efface.
  revalidatePath("/admin/conseils");
  revalidatePath("/admin/historique");
}