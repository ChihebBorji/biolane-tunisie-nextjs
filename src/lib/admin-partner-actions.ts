"use server";

import { requireAdminAccess } from "@/lib/admin-access";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

const statuses = [
  "NOUVELLE",
  "EN_COURS",
  "ACCEPTEE",
  "REFUSEE",
] as const;

// BIOLANE_PARTNER_AUDIT_V24_39M2
async function requireAdmin() {
  return requireAdminAccess("managePartners");
}

export async function updatePartnerRequest(data: FormData) {
  const actor = await requireAdmin();

  const id = data.get("id");
  const status = data.get("status");
  const internalNotes = data.get("internalNotes");

  if (
    typeof id !== "string" ||
    !id ||
    id.length > 100
  ) {
    throw new Error("Identifiant de demande invalide.");
  }

  if (
    typeof status !== "string" ||
    !statuses.some((item) => item === status)
  ) {
    throw new Error("Statut invalide.");
  }

  if (
    typeof internalNotes !== "string" ||
    internalNotes.length > 5000
  ) {
    throw new Error("Notes internes invalides.");
  }

  const nextStatus = status as (typeof statuses)[number];
  const nextNotes = internalNotes.trim() || null;
  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const previous = await tx.partnerRequest.findUnique({
      where: { id },
      select: {
        status: true,
        internalNotes: true,
      },
    });

    if (!previous) {
      throw new Error("Demande introuvable.");
    }

    const statusChanged = previous.status !== nextStatus;
    const notesChanged = previous.internalNotes !== nextNotes;

    if (!statusChanged && !notesChanged) {
      return;
    }

    const result = await tx.partnerRequest.updateMany({
      where: {
        id,
        status: previous.status,
        internalNotes: previous.internalNotes,
      },
      data: {
        status: nextStatus,
        internalNotes: nextNotes,
      },
    });

    if (result.count !== 1) {
      throw new Error(
        "Demande modifiee entre-temps. Rechargez la page."
      );
    }

    const changedFields: string[] = [];

    if (statusChanged) changedFields.push("status");
    if (notesChanged) changedFields.push("internalNotes");

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "PARTNER_REQUEST_UPDATED",
        entityType: "PartnerRequest",
        entityId: id,
        details: {
          changedFields,
          notesChanged,
          ...(statusChanged
            ? {
                changes: {
                  status: {
                    before: previous.status,
                    after: nextStatus,
                  },
                },
              }
            : {}),
        },
      },
    });
  });

  revalidatePath("/admin/partenaires");
  revalidatePath("/admin/historique");
}