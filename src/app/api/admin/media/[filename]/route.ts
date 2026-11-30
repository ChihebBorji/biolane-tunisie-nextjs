import { hasAdminAccess } from "@/lib/admin-access";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ filename: string }>;
};

const mimeTypes: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  { params }: Props
) {
  if (!(await hasAdminAccess("view"))) {
    return new NextResponse("Non autorise", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const { filename } = await params;

  const match = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(png|jpg|webp)$/.exec(
    filename
  );

  if (!match) {
    return new NextResponse("Fichier invalide", {
      status: 400,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const extension = match[2];

  const path = join(
    process.cwd(),
    "storage",
    "biolane-admin-media",
    filename
  );

  try {
    const bytes = await readFile(path);

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": mimeTypes[extension],
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return new NextResponse("Image introuvable", {
        status: 404,
      });
    }

    console.error("Erreur de lecture media Admin");
    return new NextResponse("Erreur serveur", {
      status: 500,
    });
  }
}