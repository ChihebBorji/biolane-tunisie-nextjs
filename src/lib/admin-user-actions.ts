"use server";

import { hash } from "bcryptjs";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

const roles = ["ADMIN", "EDITEUR", "CONSULTATION"] as const;

async function requireAccountManager() {
  const actor = await requireAdminAccess("view");

  if (actor.role === "ADMIN") {
    return actor;
  }

  if (actor.role === "EDITEUR") {
    await requireAdminAccess("manageBasicUsers");
    return actor;
  }

  throw new Error("Gestion des comptes non autorisee.");
}

function read(data: FormData, key: string, max: number): string {
  const value = data.get(key);

  if (typeof value !== "string" || value.length > max) {
    throw new Error(`Champ ${key} invalide.`);
  }

  return value.trim();
}

function getId(data: FormData): string {
  const id = read(data, "id", 100);

  if (!/^[a-z0-9]{10,40}$/.test(id)) {
    throw new Error("Identifiant utilisateur invalide.");
  }

  return id;
}

function getRole(data: FormData) {
  const role = read(data, "role", 30);

  if (!roles.some((item) => item === role)) {
    throw new Error("Role non autorise.");
  }

  return role as (typeof roles)[number];
}

function getName(data: FormData) {
  const name = read(data, "name", 100);

  if (name.length < 2) {
    throw new Error("Nom trop court.");
  }

  return name;
}

function getPassword(data: FormData): string {
  const password = data.get("password");

  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error(
      "Le mot de passe doit contenir entre 12 et 128 caracteres."
    );
  }

  return password;
}

export async function createAdminUser(data: FormData) {
  const actor = await requireAccountManager();

  const email = read(data, "email", 254).toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Adresse e-mail invalide.");
  }

  if (email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) {
    throw new Error(
      "Le compte administrateur historique est deja gere separement."
    );
  }

  const name = getName(data);
  const role = getRole(data);

  if (actor.role === "EDITEUR" && role !== "CONSULTATION") {
    throw new Error(
      "Un superviseur ne peut gerer que les utilisateurs simples."
    );
  }
  const passwordHash = await hash(getPassword(data), 12);

  // BIOLANE_ADMIN_USER_AUDIT_V24_38X3
  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const account = await tx.adminUser.create({
      data: {
        email,
        name,
        passwordHash,
        role,
        isActive: false,
      },
      select: { id: true },
    });

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "ADMIN_USER_CREATED",
        entityType: "AdminUser",
        entityId: account.id,
        details: {
          role,
          isActive: false,
        },
      },
    });
  });

  revalidatePath("/admin/utilisateurs");
}

export async function updateAdminUser(data: FormData) {
  const actor = await requireAccountManager();

  const id = getId(data);
  const name = getName(data);
  const role = getRole(data);

  if (actor.role === "EDITEUR" && role !== "CONSULTATION") {
    throw new Error(
      "Un superviseur ne peut gerer que les utilisateurs simples."
    );
  }

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const previous = await tx.adminUser.findFirst({
      where: {
        id,
        isActive: false,
        ...(actor.role === "EDITEUR"
          ? { role: "CONSULTATION" as const }
          : {}),
      },
      select: {
        name: true,
        role: true,
      },
    });

    if (!previous) {
      throw new Error("Compte introuvable ou deja actif.");
    }

    const changedFields: string[] = [];

    if (previous.name !== name) changedFields.push("name");
    if (previous.role !== role) changedFields.push("role");

    // BIOLANE_AUDIT_BEFORE_AFTER_V24_39C
    // Valeurs autorisees uniquement : nom et role.
    const changes: Record<string, {
      before: string;
      after: string;
    }> = {};

    if (previous.name !== name) {
      changes.name = {
        before: previous.name,
        after: name,
      };
    }

    if (previous.role !== role) {
      changes.role = {
        before: previous.role,
        after: role,
      };
    }

    const result = await tx.adminUser.updateMany({
      where: {
        id,
        isActive: false,
        ...(actor.role === "EDITEUR"
          ? { role: "CONSULTATION" as const }
          : {}),
      },
      data: { name, role },
    });

    if (result.count !== 1) {
      throw new Error("Compte introuvable ou deja actif.");
    }

    if (changedFields.length > 0) {
      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "ADMIN_USER_UPDATED",
          entityType: "AdminUser",
          entityId: id,
          details: { changedFields, changes },
        },
      });
    }
  });

  revalidatePath("/admin/utilisateurs");
}

export async function resetAdminUserPassword(data: FormData) {
  const actor = await requireAccountManager();

  const id = getId(data);
  const passwordHash = await hash(getPassword(data), 12);

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const result = await tx.adminUser.updateMany({
      where: {
        id,
        isActive: false,
        ...(actor.role === "EDITEUR"
          ? { role: "CONSULTATION" as const }
          : {}),
      },
      data: { passwordHash },
    });

    if (result.count !== 1) {
      throw new Error("Compte introuvable ou deja actif.");
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "ADMIN_USER_PASSWORD_RESET",
        entityType: "AdminUser",
        entityId: id,
        details: { operation: "password_reset" },
      },
    });
  });

  revalidatePath("/admin/utilisateurs");
}

export async function removeAdminUser(data: FormData) {
  const actor = await requireAccountManager();

  const id = getId(data);

  if (data.get("confirmRemoval") !== "yes") {
    throw new Error("Retrait non confirme.");
  }

  await getBiolaneAdminPrisma().$transaction(async (tx) => {
    const result = await tx.adminUser.deleteMany({
      where: {
        id,
        isActive: false,
        ...(actor.role === "EDITEUR"
          ? { role: "CONSULTATION" as const }
          : {}),
      },
    });

    if (result.count !== 1) {
      throw new Error("Compte introuvable ou deja actif.");
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "ADMIN_USER_DELETED",
        entityType: "AdminUser",
        entityId: id,
        details: { operation: "account_deleted" },
      },
    });
  });

  revalidatePath("/admin/utilisateurs");
}
// Activation et desactivation transactionnelles.
// Toute modification doit produire un evenement d'audit.
export async function setAdminUserActiveState(data: FormData) {
  const actor = await requireAccountManager();

  if (process.env.ADMIN_USER_ACTIVATION_ENABLED !== "true") {
    throw new Error(
      "Activation des comptes indisponible : systeme verrouille."
    );
  }

  const id = getId(data);
  const state = data.get("state");
  const confirmation = data.get("confirmation");

  if (state !== "activate" && state !== "deactivate") {
    throw new Error("Etat demande invalide.");
  }

  const expectedConfirmation =
    state === "activate" ? "ACTIVER" : "DESACTIVER";

  if (confirmation !== expectedConfirmation) {
    throw new Error("Confirmation invalide.");
  }

  if (id === actor.id) {
    throw new Error(
      "Modification de son propre statut interdite."
    );
  }

  const targetActive = state === "activate";
  const prisma = getBiolaneAdminPrisma();

  await prisma.$transaction(async (tx) => {
    const account = await tx.adminUser.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!account) {
      throw new Error("Compte introuvable.");
    }

    if (
      actor.role === "EDITEUR" &&
      account.role !== "CONSULTATION"
    ) {
      throw new Error(
        "Un superviseur ne peut gerer que les utilisateurs simples."
      );
    }

    if (account.isActive === targetActive) {
      throw new Error(
        "Compte deja dans l'etat demande."
      );
    }

    const result = await tx.adminUser.updateMany({
      where: {
        id,
        role: account.role,
        isActive: !targetActive,
      },
      data: {
        isActive: targetActive,
      },
    });

    if (result.count !== 1) {
      throw new Error(
        "Modification impossible : compte modifie entre-temps."
      );
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: targetActive
          ? "ADMIN_USER_ACTIVATED"
          : "ADMIN_USER_DEACTIVATED",
        entityType: "AdminUser",
        entityId: id,
        details: {
          before: {
            isActive: account.isActive,
          },
          after: {
            isActive: targetActive,
          },
          targetRole: account.role,
        },
      },
    });
  });

  revalidatePath("/admin/utilisateurs");
}
