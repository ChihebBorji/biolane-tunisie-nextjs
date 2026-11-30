// BIOLANE_PASSWORD_MIN8_V24_40N
"use server";

// BIOLANE_PROFILE_NAME_V24_40D

import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { compare, hash } from "bcryptjs";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export async function saveMyDisplayName(form: FormData) {
  const actor = await requireAdminAccess("view");

  const raw = form.get("displayName");

  if (typeof raw !== "string" || raw.length > 100) {
    throw new Error("Nom invalide.");
  }

  const displayName = raw.trim();

  if (displayName.length < 2) {
    throw new Error("Le nom doit contenir au moins 2 caractères.");
  }

  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const previous = await tx.adminProfile.findUnique({
      where: { actorId: actor.id },
      select: {
        displayName: true,
        updatedAt: true,
      },
    });

    const account = actor.isLegacyOwner
      ? null
      : await tx.adminUser.findUnique({
          where: { id: actor.id },
          select: {
            name: true,
            email: true,
            isActive: true,
          },
        });

    if (!actor.isLegacyOwner) {
      if (
        !account?.isActive ||
        account.email.toLowerCase() !== actor.email.toLowerCase()
      ) {
        throw new Error("Compte utilisateur non disponible.");
      }
    }

    const oldName =
      previous?.displayName ||
      account?.name ||
      "Administrateur Biolane";

    if (oldName === displayName) return;

    if (previous) {
      const result = await tx.adminProfile.updateMany({
        where: {
          actorId: actor.id,
          updatedAt: previous.updatedAt,
        },
        data: { displayName },
      });

      if (result.count !== 1) {
        throw new Error(
          "Profil modifié entre-temps. Rechargez la page."
        );
      }
    } else {
      await tx.adminProfile.create({
        data: {
          actorId: actor.id,
          displayName,
        },
      });
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "PROFILE_NAME_UPDATED",
        entityType: "AdminProfile",
        entityId: actor.id,
        details: {
          changedFields: ["displayName"],
          changes: {
            displayName: {
              before: oldName,
              after: displayName,
            },
          },
        },
      },
    });
  });

  revalidatePath("/admin/profil");
  revalidatePath("/admin/historique");
}

// BIOLANE_PROFILE_AVATAR_V24_40E2
export async function uploadMyAvatar(form: FormData) {
  const actor = await requireAdminAccess("view");
  const file = form.get("avatar");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Veuillez choisir une photo.");
  }

  if (file.size > 3 * 1024 * 1024) {
    throw new Error("Photo trop volumineuse : maximum 3 Mo.");
  }

  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Formats acceptes : PNG, JPEG, WebP.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const input = sharp(buffer, {
    failOn: "error",
    limitInputPixels: 12_000_000,
  });

  const metadata = await input.metadata();

  if (
    !metadata.width ||
    !metadata.height ||
    metadata.width * metadata.height > 12_000_000 ||
    !["png", "jpeg", "webp"].includes(metadata.format)
  ) {
    throw new Error("Image invalide.");
  }

  const output = await input
    .rotate()
    .resize(256, 256, {
      fit: "cover",
      position: "attention",
    })
    .webp({ quality: 85 })
    .toBuffer();

  const filename = `${randomUUID()}.webp`;

  const directory = path.join(
    process.cwd(),
    "storage",
    "biolane-admin-avatars"
  );

  const destination = path.join(directory, filename);

  await mkdir(directory, { recursive: true });
  await writeFile(destination, output, { flag: "wx" });

  try {
    await getBiolaneAdminPrisma().$transaction(async (tx) => {
      if (!actor.isLegacyOwner) {
        const account = await tx.adminUser.findUnique({
          where: { id: actor.id },
          select: { email: true, isActive: true },
        });

        if (
          !account?.isActive ||
          account.email.trim().toLowerCase() !==
            actor.email.trim().toLowerCase()
        ) {
          throw new Error("Compte utilisateur indisponible.");
        }
      }

      const previous = await tx.adminProfile.findUnique({
        where: { actorId: actor.id },
        select: {
          avatarFilename: true,
          updatedAt: true,
        },
      });

      if (previous) {
        const result = await tx.adminProfile.updateMany({
          where: {
            actorId: actor.id,
            updatedAt: previous.updatedAt,
          },
          data: { avatarFilename: filename },
        });

        if (result.count !== 1) {
          throw new Error(
            "Profil modifie entre-temps. Rechargez la page."
          );
        }
      } else {
        await tx.adminProfile.create({
          data: {
            actorId: actor.id,
            avatarFilename: filename,
          },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "PROFILE_AVATAR_UPDATED",
          entityType: "AdminProfile",
          entityId: actor.id,
          details: {
            replacedExisting: Boolean(previous?.avatarFilename),
          },
        },
      });
    });
  } catch (error) {
    await unlink(destination).catch(() => {});
    throw error;
  }

  revalidatePath("/admin/profil");
  revalidatePath("/admin/historique");
}

// BIOLANE_PASSWORD_CHANGE_V24_40F_D
export async function changeMyPassword(form: FormData) {
  const actor = await requireAdminAccess("view");

  const oldPassword = form.get("oldPassword");
  const newPassword = form.get("newPassword");
  const confirmation = form.get("confirmPassword");

  if (
    typeof oldPassword !== "string" ||
    typeof newPassword !== "string" ||
    typeof confirmation !== "string"
  ) {
    throw new Error("Formulaire de mot de passe invalide.");
  }

  if (!oldPassword || newPassword !== confirmation) {
    throw new Error(
      "Ancien mot de passe manquant ou confirmation incorrecte."
    );
  }

  const passwordBytes = Buffer.byteLength(newPassword, "utf8");

  if (newPassword.length < 8 || passwordBytes > 72) {
    throw new Error(
      "Le nouveau mot de passe doit contenir au moins 8 caractères " +
      "et ne pas dépasser 72 octets UTF-8."
    );
  }

  const db = getBiolaneAdminPrisma();
  const newHash = await hash(newPassword, 12);

  await db.$transaction(async (tx) => {
    if (actor.isLegacyOwner) {
      if (actor.id !== "biolane-local-admin") {
        throw new Error("Identité historique invalide.");
      }

      const ownerEmail =
        process.env.ADMIN_EMAIL?.trim().toLowerCase();

      if (!ownerEmail || ownerEmail !== actor.email.toLowerCase()) {
        throw new Error("Compte historique non reconnu.");
      }

      const profile = await tx.adminProfile.findUnique({
        where: { actorId: actor.id },
        select: {
          passwordHashOverride: true,
          updatedAt: true,
        },
      });

      const effectiveHash =
        profile?.passwordHashOverride ??
        process.env.ADMIN_PASSWORD_HASH;

      if (
        !effectiveHash ||
        !(await compare(oldPassword, effectiveHash))
      ) {
        throw new Error("Ancien mot de passe incorrect.");
      }

      if (await compare(newPassword, effectiveHash)) {
        throw new Error(
          "Le nouveau mot de passe doit etre different de l'ancien."
        );
      }

      if (profile) {
        const updated = await tx.adminProfile.updateMany({
          where: {
            actorId: actor.id,
            updatedAt: profile.updatedAt,
          },
          data: { passwordHashOverride: newHash },
        });

        if (updated.count !== 1) {
          throw new Error(
            "Compte modifie entre-temps. Rechargez la page."
          );
        }
      } else {
        await tx.adminProfile.create({
          data: {
            actorId: actor.id,
            passwordHashOverride: newHash,
          },
        });
      }
    } else {
      const account = await tx.adminUser.findUnique({
        where: { id: actor.id },
        select: {
          email: true,
          isActive: true,
          passwordHash: true,
        },
      });

      if (
        !account?.isActive ||
        account.email.toLowerCase() !== actor.email.toLowerCase()
      ) {
        throw new Error("Compte utilisateur non disponible.");
      }

      if (!(await compare(oldPassword, account.passwordHash))) {
        throw new Error("Ancien mot de passe incorrect.");
      }

      if (await compare(newPassword, account.passwordHash)) {
        throw new Error(
          "Le nouveau mot de passe doit etre different de l'ancien."
        );
      }

      const updated = await tx.adminUser.updateMany({
        where: {
          id: actor.id,
          passwordHash: account.passwordHash,
          isActive: true,
        },
        data: { passwordHash: newHash },
      });

      if (updated.count !== 1) {
        throw new Error(
          "Compte modifie entre-temps. Rechargez la page."
        );
      }
    }

    // Ne jamais stocker les mots de passe ou les hash dans l'audit.
    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "PROFILE_PASSWORD_CHANGED",
        entityType: "AdminProfile",
        entityId: actor.id,
        details: {
          method: "self_service",
          accountType: actor.isLegacyOwner ? "legacy" : "database",
        },
      },
    });
  });

  revalidatePath("/admin/profil");
  revalidatePath("/admin/historique");

  return { success: true as const };
}

// BIOLANE_PASSWORD_STATE_V24_40M

export type PasswordChangeState = {
  status: "idle" | "success" | "error";
  message: string;
  nonce: number;
};

export async function changeMyPasswordState(
  previousState: PasswordChangeState,
  form: FormData
): Promise<PasswordChangeState> {
  const nonce = previousState.nonce + 1;

  try {
    await changeMyPassword(form);

    return {
      status: "success",
      message: "Votre mot de passe a été modifié avec succès.",
      nonce,
    };
  } catch (error) {
    const original =
      error instanceof Error ? error.message : "";

    // Messages autorises : aucune valeur sensible n'est transmise.
    let message = "Modification impossible. Veuillez réessayer.";

    if (original.includes("Ancien mot de passe incorrect")) {
      message = "Ancien mot de passe incorrect.";
    } else if (
      original.includes("confirmation incorrecte") ||
      original.includes("Formulaire de mot de passe invalide")
    ) {
      message = "Vérifiez les informations du formulaire.";
    } else if (
      original.includes("au moins 8 caractères") ||
      original.includes("72 octets")
    ) {
      message =
        "Le mot de passe doit contenir au moins 8 caractères " +
        "et ne pas dépasser 72 octets UTF-8.";
    } else if (
      original.includes("different de l'ancien") ||
      original.includes("différent de l'ancien")
    ) {
      message = "Choisissez un nouveau mot de passe différent.";
    } else if (original.includes("modifie entre-temps")) {
      message = "Le compte a été modifié. Rechargez la page.";
    }

    return {
      status: "error",
      message,
      nonce,
    };
  }
}
