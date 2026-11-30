import "server-only";

import { auth } from "@/auth";
import { redirect } from "next/navigation";

export type AdminRole =
  | "ADMIN"
  | "EDITEUR"
  | "CONSULTATION";

export type AdminCapability =
  | "view"
  | "manageContent"
  | "manageUsers"
  | "manageBasicUsers"
  | "viewAudit"
  | "manageSettings"
  | "managePartners";

const roleCapabilities: Record<
  AdminRole,
  readonly AdminCapability[]
> = {
  ADMIN: [
    "view",
    "manageContent",
    "manageUsers",
    "manageBasicUsers",
    "viewAudit",
    "manageSettings",
    "managePartners",
  ],
  EDITEUR: [
    "view",
    "manageContent",
    "manageBasicUsers",
    "viewAudit",
  ],
  CONSULTATION: [
    "view",
    "manageContent",
  ],
};

export function roleCan(
  role: AdminRole,
  capability: AdminCapability
): boolean {
  return roleCapabilities[role].includes(capability);
}

// Phase actuelle : seul l'administrateur historique est admis.
// Ne pas accorder de session aux comptes AdminUser ici.
// Controle non-redirigeant pour les routes HTTP privees.
// Phase actuelle : compte administrateur historique uniquement.
// Les comptes AdminUser ne sont pas encore autorises.
type AdminActor = {
  id: string;
  email: string;
  role: AdminRole;
  isLegacyOwner: boolean;
};

const validRoles: readonly AdminRole[] = [
  "ADMIN",
  "EDITEUR",
  "CONSULTATION",
];

// La session fournit l'identite.
// PostgreSQL fournit le role et le statut actuels.
async function resolveAdminActor(): Promise<AdminActor | null> {
  const session = await auth();

  const sessionId = session?.user?.id;
  const sessionEmail = session?.user?.email
    ?.trim()
    .toLowerCase();

  if (!sessionId || !sessionEmail) {
    return null;
  }

  const ownerEmail = process.env.ADMIN_EMAIL
    ?.trim()
    .toLowerCase();

  // Super Admin historique.
  if (sessionId === "biolane-local-admin") {
    if (!ownerEmail || sessionEmail !== ownerEmail) {
      return null;
    }

    return {
      id: sessionId,
      email: ownerEmail,
      role: "ADMIN",
      isLegacyOwner: true,
    };
  }

  // Une identite DB ne peut pas usurper
  // l'adresse du Super Admin historique.
  if (ownerEmail && sessionEmail === ownerEmail) {
    return null;
  }

  // Acces DB ferme jusqu'aux tests RBAC complets.
  if (process.env.ADMIN_DB_LOGIN_ENABLED !== "true") {
    return null;
  }

  const { getBiolaneAdminPrisma } = await import("@/lib/prisma");

  const account = await getBiolaneAdminPrisma()
    .adminUser.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

  if (
    !account ||
    !account.isActive ||
    account.email.trim().toLowerCase() !== sessionEmail ||
    !validRoles.includes(account.role)
  ) {
    return null;
  }

  return {
    id: account.id,
    email: account.email,
    role: account.role,
    isLegacyOwner: false,
  };
}

// Routes API : refus HTTP sans redirection.
export async function hasAdminAccess(
  capability: AdminCapability = "view"
): Promise<boolean> {
  try {
    const actor = await resolveAdminActor();

    return actor !== null && roleCan(actor.role, capability);
  } catch {
    return false;
  }
}

// Pages et actions serveur : verification a chaque acces.
export async function requireAdminAccess(
  capability: AdminCapability = "view"
): Promise<AdminActor> {
  const actor = await resolveAdminActor();

  if (!actor) {
    redirect("/admin/login");
  }

  if (!roleCan(actor.role, capability)) {
    throw new Error("Permission administrateur insuffisante.");
  }

  return actor;
}
