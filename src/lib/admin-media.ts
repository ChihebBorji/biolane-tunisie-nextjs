import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_PIXELS = 20_000_000;
const MAX_DIMENSION = 2400;

const MEDIA_DIRECTORY = join(
  process.cwd(),
  "storage",
  "biolane-admin-media"
);

type StoredImage = {
  path: string;
  filename: string;
  sourceName: string;
};

const MIME_FORMAT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpeg",
  "image/webp": "webp",
};

export async function storeAdminProductImage(
  file: File
): Promise<StoredImage> {
  if (!(file instanceof File)) {
    throw new Error("Fichier image manquant.");
  }

  if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
    throw new Error(
      "Image vide ou trop volumineuse : 5 Mo maximum."
    );
  }

  const expectedFormat = MIME_FORMAT[file.type];

  if (!expectedFormat) {
    throw new Error(
      "Seuls les formats PNG, JPEG et WebP sont autorises."
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());

  if (bytes.length === 0 || bytes.length > MAX_IMAGE_SIZE) {
    throw new Error("Taille du fichier invalide.");
  }

  const options = {
    failOn: "warning" as const,
    limitInputPixels: MAX_PIXELS,
    animated: false,
  };

  let cleaned: Buffer;

  try {
    const metadata = await sharp(bytes, options).metadata();

    if (
      metadata.format !== expectedFormat ||
      !metadata.width ||
      !metadata.height ||
      metadata.width * metadata.height > MAX_PIXELS ||
      (metadata.pages ?? 1) !== 1
    ) {
      throw new Error("Format ou dimensions non autorises.");
    }

    cleaned = await sharp(bytes, options)
      .rotate()
      .resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 90 })
      .toBuffer();
  } catch {
    throw new Error(
      "Image refusee : contenu invalide ou non decodable."
    );
  }

  if (cleaned.length === 0 || cleaned.length > MAX_IMAGE_SIZE) {
    throw new Error("Image convertie trop volumineuse.");
  }

  const filename = `${randomUUID()}.webp`;

  await mkdir(MEDIA_DIRECTORY, {
    recursive: true,
  });

  await writeFile(
    join(MEDIA_DIRECTORY, filename),
    cleaned,
    { flag: "wx" }
  );

  return {
    path: `/api/admin/media/${filename}`,
    filename,
    sourceName: file.name
      .replace(/[\x00-\x1f\x7f/\\]/g, "")
      .slice(0, 250),
  };
}

export async function discardAdminProductImage(
  filename: string
): Promise<void> {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/.test(
      filename
    )
  ) {
    throw new Error("Nom de fichier invalide.");
  }

  await unlink(join(MEDIA_DIRECTORY, filename));
}