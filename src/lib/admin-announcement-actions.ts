"use server";

import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  return requireAdminAccess("manageContent");
}

function value(data: FormData, key: string, max: number) {
  const raw = data.get(key);

  if (typeof raw !== "string") {
    return "";
  }

  if (raw.length > max) {
    throw new Error(`Champ ${key} trop long.`);
  }

  return raw.trim();
}

function fields(data: FormData) {
  const title = value(data, "title", 160);
  const slug = value(data, "slug", 160);
  const summary = value(data, "summary", 500);
  const content = value(data, "content", 20000);

  if (title.length < 2 || content.length < 10) {
    throw new Error("Titre ou contenu insuffisant.");
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(
      "URL invalide : lettres minuscules, chiffres et tirets."
    );
  }

  return {
    title,
    slug,
    summary: summary || null,
    content,
  };
}

 // BIOLANE_CONTENT_AUDIT_V24_39K
export async function createAnnouncement(data: FormData) {
  const actor = await requireAdmin();
  const values = fields(data);

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const announcement = await tx.announcement.create({
      data: {
        ...values,
        status: "BROUILLON",
      },
      select: { id: true },
    });

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "ANNOUNCEMENT_CREATED",
        entityType: "Announcement",
        entityId: announcement.id,
        details: {
          title: values.title,
          slug: values.slug,
        },
      },
    });
  });

  revalidatePath("/admin/annonces");
  revalidatePath("/admin/historique");
}

export async function updateAnnouncement(data: FormData) {
  const actor = await requireAdmin();
  const id = value(data, "id", 100);

  if (!id) {
    throw new Error("Identifiant annonce manquant.");
  }

  const next = fields(data);

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const previous = await tx.announcement.findFirst({
      where: { id, status: "BROUILLON" },
      select: {
        title: true,
        slug: true,
        summary: true,
        content: true,
        updatedAt: true,
      },
    });

    if (!previous) {
      throw new Error("Annonce introuvable ou non modifiable.");
    }

    const changes: Record<string, {
      before: string | null;
      after: string | null;
    }> = {};

    for (const key of [
      "title", "slug", "summary", "content",
    ] as const) {
      if (previous[key] !== next[key]) {
        changes[key] = {
          before: previous[key],
          after: next[key],
        };
      }
    }

    const changedFields = Object.keys(changes);

    if (changedFields.length === 0) return;

    const result = await tx.announcement.updateMany({
      where: {
        id,
        status: "BROUILLON",
        updatedAt: previous.updatedAt,
      },
      data: next,
    });

    if (result.count !== 1) {
      throw new Error(
        "Annonce modifiee entre-temps. Rechargez la page."
      );
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "ANNOUNCEMENT_UPDATED",
        entityType: "Announcement",
        entityId: id,
        details: { changedFields, changes },
      },
    });
  });

  revalidatePath("/admin/annonces");
  revalidatePath("/admin/historique");
}

export async function removeAnnouncement(data: FormData) {
  const actor = await requireAdmin();
  const id = value(data, "id", 100);

  if (!id || data.get("confirmRemoval") !== "yes") {
    throw new Error("Retrait non confirme.");
  }

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const previous = await tx.announcement.findFirst({
      where: { id, status: "BROUILLON" },
      select: { title: true, slug: true },
    });

    if (!previous) {
      throw new Error("Annonce introuvable ou non modifiable.");
    }

    const result = await tx.announcement.deleteMany({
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
        action: "ANNOUNCEMENT_DELETED",
        entityType: "Announcement",
        entityId: id,
        details: {
          title: previous.title,
          slug: previous.slug,
        },
      },
    });
  });

  revalidatePath("/admin/annonces");
  revalidatePath("/admin/historique");
}