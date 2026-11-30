import "server-only";

import { getBiolaneAdminPrisma } from "@/lib/prisma";

export type ValidatedPartnerRequest = {
  type: string;
  etablissement: string;
  responsable: string;
  ville: string;
  gouvernorat: string;
  telephone: string;
  email: string;
  message: string;
};

export function partnerDatabaseIntakeEnabled() {
  return process.env.PARTNERSHIP_DB_INTAKE_ENABLED === "true";
}

export async function saveValidatedPartnerRequest(
  data: ValidatedPartnerRequest
) {
  if (!partnerDatabaseIntakeEnabled()) {
    throw new Error("Reception PostgreSQL non activee.");
  }

  return getBiolaneAdminPrisma().partnerRequest.create({
    data: {
      type: data.type,
      etablissement: data.etablissement,
      responsable: data.responsable,
      ville: data.ville,
      gouvernorat: data.gouvernorat,
      telephone: data.telephone,
      email: data.email,
      message: data.message || null,
      status: "NOUVELLE",
      consentedAt: new Date(),
    },
    select: { id: true },
  });
}