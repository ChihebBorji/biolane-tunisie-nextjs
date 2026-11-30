import { hasAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  if (!(await hasAdminAccess("view"))) {
    return new NextResponse("Non autorisé", { status: 401 });
  }

  const { filename } = await context.params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|png)$/.test(
      filename
    )
  ) {
    return new NextResponse("Fichier invalide", { status: 400 });
  }

  const settings = await getBiolaneAdminPrisma()
    .adminSettings.findUnique({ where: { id: "main" } });

  const allowedFiles = [
    settings?.b2bLogoPath,
    settings?.b2bIconPath,
    settings?.adminLogoPath,
    settings?.adminIconPath,
  ];

  if (!allowedFiles.includes(filename)) {
    return new NextResponse("Fichier introuvable", { status: 404 });
  }

  const filePath = path.join(
    process.cwd(),
    "storage",
    "biolane-admin-branding",
    filename
  );

  try {
    const content = await readFile(filePath);

    return new NextResponse(new Uint8Array(content), {
      headers: {
        "Content-Type": filename.endsWith(".png")
          ? "image/png"
          : "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Fichier introuvable", { status: 404 });
  }
}