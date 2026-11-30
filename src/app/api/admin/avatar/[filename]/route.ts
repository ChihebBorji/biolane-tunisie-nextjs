import { auth } from "@/auth";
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
    return new NextResponse("Non autorise", { status: 401 });
  }

  const session = await auth();
  const actorId = session?.user?.id;

  if (!actorId) {
    return new NextResponse("Non autorise", { status: 401 });
  }

  const { filename } = await context.params;

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/.test(
      filename
    )
  ) {
    return new NextResponse("Fichier invalide", { status: 400 });
  }

  const profile = await getBiolaneAdminPrisma()
    .adminProfile.findUnique({
      where: { actorId },
      select: { avatarFilename: true },
    });

  if (profile?.avatarFilename !== filename) {
    return new NextResponse("Fichier introuvable", { status: 404 });
  }

  const location = path.join(
    process.cwd(),
    "storage",
    "biolane-admin-avatars",
    filename
  );

  try {
    const content = await readFile(location);

    return new NextResponse(new Uint8Array(content), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Fichier introuvable", { status: 404 });
  }
}