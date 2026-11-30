"use server";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

const slots = [
  "b2bLogo",
  "b2bIcon",
  "adminLogo",
  "adminIcon",
] as const;

type BrandSlot = (typeof slots)[number];

const directory = path.join(
  process.cwd(),
  "storage",
  "biolane-admin-branding"
);

function field(form: FormData, name: string, max: number) {
  const raw = form.get(name);
  if (typeof raw !== "string" || raw.length > max) {
    throw new Error(`Champ ${name} invalide.`);
  }
  return raw.trim();
}

// BIOLANE_SETTINGS_AUDIT_V24_39N
export async function saveAdminSettings(form: FormData) {
  const actor = await requireAdminAccess("manageSettings");

  const companyName = field(form, "companyName", 120);
  const contactEmail = field(form, "contactEmail", 160);
  const contactPhone = field(form, "contactPhone", 40);
  const internalNotes = field(form, "internalNotes", 3000);

  if (companyName.length < 2) {
    throw new Error("Le nom de l'entreprise est obligatoire.");
  }

  if (
    contactEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
  ) {
    throw new Error("Adresse e-mail invalide.");
  }

  const next = {
    companyName,
    contactEmail: contactEmail || null,
    contactPhone: contactPhone || null,
    internalNotes: internalNotes || null,
  };

  const db = getBiolaneAdminPrisma();

  await db.$transaction(async (tx) => {
    const previous = await tx.adminSettings.findUnique({
      where: { id: "main" },
      select: {
        companyName: true,
        contactEmail: true,
        contactPhone: true,
        internalNotes: true,
        updatedAt: true,
      },
    });

    const changes: Record<string, {
      before: string | null;
      after: string | null;
    }> = {};

    const changedFields: string[] = [];

    for (const key of [
      "companyName", "contactEmail", "contactPhone",
    ] as const) {
      const before = previous?.[key] ?? null;
      const after = next[key];

      if (before !== after) {
        changes[key] = { before, after };
        changedFields.push(key);
      }
    }

    const notesChanged =
      (previous?.internalNotes ?? null) !== next.internalNotes;

    if (notesChanged) {
      changedFields.push("internalNotes");
    }

    if (previous) {
      if (changedFields.length === 0) return;

      const result = await tx.adminSettings.updateMany({
        where: {
          id: "main",
          updatedAt: previous.updatedAt,
        },
        data: next,
      });

      if (result.count !== 1) {
        throw new Error(
          "Parametres modifies entre-temps. Rechargez la page."
        );
      }
    } else {
      await tx.adminSettings.create({
        data: {
          id: "main",
          ...next,
        },
      });
    }

    await tx.adminAuditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: "ADMIN_SETTINGS_UPDATED",
        entityType: "AdminSettings",
        entityId: "main",
        details: {
          changedFields,
          changes,
          notesChanged,
          initialized: previous === null,
        },
      },
    });
  });

  revalidatePath("/admin/parametres");
  revalidatePath("/admin/historique");
}

// BIOLANE_BRAND_AUDIT_V24_39O
export async function uploadBrandAsset(form: FormData) {
  const actor = await requireAdminAccess("manageSettings");

  const value = form.get("slot");
  if (
    typeof value !== "string" ||
    !slots.some((slot) => slot === value)
  ) {
    throw new Error("Destination du visuel invalide.");
  }

  const slot = value as BrandSlot;
  const file = form.get("image");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Veuillez choisir une image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image trop volumineuse (maximum 5 Mo).");
  }

  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Formats acceptes : PNG, JPEG et WebP.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const input = sharp(bytes, {
    failOn: "error",
    limitInputPixels: 20_000_000,
  });

  const metadata = await input.metadata();

  if (
    !metadata.width ||
    !metadata.height ||
    metadata.width * metadata.height > 20_000_000
  ) {
    throw new Error("Dimensions de l'image invalides.");
  }

  const isIcon = slot.endsWith("Icon");
  const output = isIcon
    ? await input
        .rotate()
        .resize(192, 192, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer()
    : await input
        .rotate()
        .resize(1200, 600, {
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 88 })
        .toBuffer();

  const filename = `${randomUUID()}.${isIcon ? "png" : "webp"}`;
  const absolutePath = path.join(directory, filename);

  const updates = {
    b2bLogo: { b2bLogoPath: filename },
    b2bIcon: { b2bIconPath: filename },
    adminLogo: { adminLogoPath: filename },
    adminIcon: { adminIconPath: filename },
  };

  await mkdir(directory, { recursive: true });
  await writeFile(absolutePath, output, { flag: "wx" });

  try {
    await getBiolaneAdminPrisma().$transaction(async (tx) => {
      const column = {
        b2bLogo: "b2bLogoPath",
        b2bIcon: "b2bIconPath",
        adminLogo: "adminLogoPath",
        adminIcon: "adminIconPath",
      } as const;

      const fieldName = column[slot];

      const previous = await tx.adminSettings.findUnique({
        where: { id: "main" },
        select: {
          b2bLogoPath: true,
          b2bIconPath: true,
          adminLogoPath: true,
          adminIconPath: true,
        },
      });

      if (previous) {
        const result = await tx.adminSettings.updateMany({
          where: {
            id: "main",
            [fieldName]: previous[fieldName],
          },
          data: updates[slot],
        });

        if (result.count !== 1) {
          throw new Error(
            "Le visuel a change entre-temps. Rechargez la page."
          );
        }
      } else {
        await tx.adminSettings.create({
          data: { id: "main", ...updates[slot] },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "ADMIN_BRAND_ASSET_UPDATED",
          entityType: "AdminSettings",
          entityId: "main",
          details: {
            slot,
            replacedExisting: Boolean(
              previous?.[fieldName]
            ),
          },
        },
      });
    });
  } catch (error) {
    await unlink(absolutePath).catch(() => {});
    throw error;
  }

  revalidatePath("/admin/parametres");
  revalidatePath("/admin/historique");
}

// BIOLANE_BRAND_GENERATION_AUDIT_V24_39P
export async function generateBrandIconFromLogo(form: FormData) {
  const actor = await requireAdminAccess("manageSettings");

  const slot = form.get("slot");

  if (slot !== "b2bLogo" && slot !== "adminLogo") {
    throw new Error("Logo source invalide.");
  }

  const db = getBiolaneAdminPrisma();

  const settings = await db.adminSettings.findUnique({
    where: { id: "main" },
  });

  const sourceName =
    slot === "b2bLogo"
      ? settings?.b2bLogoPath
      : settings?.adminLogoPath;

  if (
    !sourceName ||
    !/^[0-9a-f-]{36}\.webp$/.test(sourceName)
  ) {
    throw new Error("Importez d'abord un logo valide.");
  }

  const sourcePath = path.join(directory, sourceName);
  const source = await import("node:fs/promises")
    .then((fs) => fs.readFile(sourcePath));

  if (source.length > 5 * 1024 * 1024) {
    throw new Error("Fichier source trop volumineux.");
  }

  const image = sharp(source, {
    failOn: "error",
    limitInputPixels: 20_000_000,
  });

  const metadata = await image.metadata();

  if (
    !metadata.width ||
    !metadata.height ||
    metadata.width * metadata.height > 20_000_000
  ) {
    throw new Error("Dimensions du logo invalides.");
  }

  const output = await image
    .resize(192, 192, {
      fit: "contain",
      background: {
        r: 0,
        g: 0,
        b: 0,
        alpha: 0,
      },
    })
    .png()
    .toBuffer();

  const filename = `${randomUUID()}.png`;
  const destination = path.join(directory, filename);

  await writeFile(destination, output, { flag: "wx" });

  try {
    await db.$transaction(async (tx) => {
      const iconField =
        slot === "b2bLogo" ? "b2bIconPath" : "adminIconPath";

      const logoField =
        slot === "b2bLogo" ? "b2bLogoPath" : "adminLogoPath";

      const result = await tx.adminSettings.updateMany({
        where: {
          id: "main",
          [logoField]: sourceName,
          [iconField]: settings?.[iconField] ?? null,
        },
        data:
          slot === "b2bLogo"
            ? { b2bIconPath: filename }
            : { adminIconPath: filename },
      });

      if (result.count !== 1) {
        throw new Error(
          "Le branding a change entre-temps. Rechargez la page."
        );
      }

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "ADMIN_BRAND_ICON_GENERATED",
          entityType: "AdminSettings",
          entityId: "main",
          details: {
            slot: iconField === "b2bIconPath"
              ? "b2bIcon"
              : "adminIcon",
            sourceSlot: slot,
            replacedExisting: Boolean(
              settings?.[iconField]
            ),
          },
        },
      });
    });
  } catch (error) {
    await unlink(destination).catch(() => {});
    throw error;
  }

  revalidatePath("/admin/parametres");
  revalidatePath("/admin/historique");
}

export async function prepareOfficialAdminBranding() {
  const actor = await requireAdminAccess("manageSettings");

  const db = getBiolaneAdminPrisma();
  const existing = await db.adminSettings.findUnique({
    where: { id: "main" },
  });

  if (existing?.adminLogoPath || existing?.adminIconPath) {
    throw new Error(
      "Un visuel Admin existe deja. Aucun remplacement automatique."
    );
  }

  const { readFile } = await import("node:fs/promises");

  const sourcePath = path.join(
    process.cwd(),
    "public",
    "images",
    "Brand",
    "biolane-horizontal.png"
  );

  const original = await readFile(sourcePath);

  if (original.length > 5 * 1024 * 1024) {
    throw new Error("Logo officiel trop volumineux.");
  }

  const meta = await sharp(original, {
    failOn: "error",
    limitInputPixels: 20_000_000,
  }).metadata();

  if (
    !meta.width ||
    !meta.height ||
    meta.width * meta.height > 20_000_000
  ) {
    throw new Error("Dimensions du logo invalides.");
  }

  const logo = await sharp(original)
    .rotate()
    .resize(1200, 600, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 90 })
    .toBuffer();

  const icon = await sharp(original)
    .rotate()
    .resize(192, 192, {
      fit: "contain",
      background: {
        r: 0,
        g: 0,
        b: 0,
        alpha: 0,
      },
    })
    .png()
    .toBuffer();

  const logoName = `${randomUUID()}.webp`;
  const iconName = `${randomUUID()}.png`;
  const logoPath = path.join(directory, logoName);
  const iconPath = path.join(directory, iconName);

  await mkdir(directory, { recursive: true });

  try {
    await writeFile(logoPath, logo, { flag: "wx" });
    await writeFile(iconPath, icon, { flag: "wx" });

    await db.$transaction(async (tx) => {
      // Le controle est effectue aussi au moment de l'ecriture.
      const result = await tx.adminSettings.updateMany({
        where: {
          id: "main",
          adminLogoPath: null,
          adminIconPath: null,
        },
        data: {
          adminLogoPath: logoName,
          adminIconPath: iconName,
        },
      });

      if (result.count === 0) {
        if (existing) {
          throw new Error(
            "Les visuels Admin ont change. Rechargez la page."
          );
        }

        // Aucun enregistrement n'existe encore.
        await tx.adminSettings.create({
          data: {
            id: "main",
            adminLogoPath: logoName,
            adminIconPath: iconName,
          },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          actorId: actor.id,
          actorEmail: actor.email,
          actorRole: actor.role,
          action: "ADMIN_OFFICIAL_BRANDING_PREPARED",
          entityType: "AdminSettings",
          entityId: "main",
          details: {
            generatedSlots: ["adminLogo", "adminIcon"],
            officialSource: true,
          },
        },
      });
    });
  } catch (error) {
    await Promise.all([
      unlink(logoPath).catch(() => {}),
      unlink(iconPath).catch(() => {}),
    ]);
    throw error;
  }

  revalidatePath("/admin/parametres");
  revalidatePath("/admin/historique");
}