import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box" as const,
  padding: 11,
  marginTop: 8,
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  font: "inherit",
};

export default async function ProductImagesPage({ params }: Props) {
  await requireAdminAccess("manageContent");
  const { id } = await params;
  const prisma = getBiolaneAdminPrisma();

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      images: {
        orderBy: [{ position: "asc" }, { id: "asc" }],
      },
    },
  });

  if (!product) {
    notFound();
  }

  async function saveImage(formData: FormData) {
    "use server";

    await requireAdminAccess("manageContent");

    const imageId = formData.get("imageId");
    const alt = formData.get("alt");
    const positionRaw = formData.get("position");

    if (
      typeof imageId !== "string" ||
      imageId.length === 0 ||
      typeof alt !== "string" ||
      alt.trim().length > 250 ||
      typeof positionRaw !== "string" ||
      !/^\d{1,3}$/.test(positionRaw)
    ) {
      throw new Error("Metadonnees image invalides.");
    }

    const position = Number(positionRaw);
    const promotionalVariant =
      formData.get("promotionalVariant") === "on";

    const db = getBiolaneAdminPrisma();

    const result = await db.productImage.updateMany({
      where: {
        id: imageId,
        productId: id,
        product: {
          is: { status: { in: ["A_VALIDER", "BROUILLON"] } },
        },
      },
      data: {
        alt: alt.trim() || null,
        position,
        promotionalVariant,
      },
    });

    if (result.count !== 1) {
      throw new Error("Image introuvable ou non modifiable.");
    }

    const url = `/admin/produits/${encodeURIComponent(id)}`;

    revalidatePath(`${url}/images`);
    revalidatePath(`${url}/modifier`);
    revalidatePath(url);

    redirect(`${url}/images`);
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "36px clamp(16px, 4vw, 56px)",
        background: "#f4f7fa",
        color: "#172033",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <nav style={{ marginBottom: 28 }}>
          <Link
            href={`/admin/produits/${encodeURIComponent(id)}/modifier`}
            style={{ color: "#135b9e" }}
          >
            ← Retour au formulaire produit
          </Link>
        </nav>

        <h1 style={{ fontSize: 30, marginBottom: 8 }}>
          Gérer les images
        </h1>

        <p style={{ color: "#64748b", marginBottom: 12 }}>
          {product.id} — {product.name}
        </p>

        <p style={{ marginBottom: 28 }}>
          {product.images.length} image(s).
          Aucun fichier original ne sera écrasé.
        </p>

        {product.status !== "A_VALIDER" ? (
          <p>Ce produit n'est pas modifiable.</p>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 330px), 1fr))",
              gap: 24,
            }}
          >
            {product.images.map((image) => (
              <form
                key={image.id}
                action={saveImage}
                style={{
                  background: "#fff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 14,
                  padding: 24,
                  display: "grid",
                  gap: 18,
                }}
              >
                <input
                  type="hidden"
                  name="imageId"
                  value={image.id}
                />

                <img
                  src={image.path}
                  alt={image.alt || product.name}
                  style={{
                    width: "100%",
                    height: 260,
                    objectFit: "contain",
                  }}
                />

                <p
                  style={{
                    overflowWrap: "anywhere",
                    fontSize: 13,
                    color: "#64748b",
                  }}
                >
                  {image.sourceName || image.path}
                </p>

                <label>
                  <strong>Texte alternatif</strong>
                  <input
                    name="alt"
                    maxLength={250}
                    defaultValue={image.alt ?? ""}
                    style={inputStyle}
                  />
                </label>

                <label>
                  <strong>Position dans la galerie</strong>
                  <input
                    name="position"
                    type="number"
                    min={0}
                    max={999}
                    step={1}
                    required
                    defaultValue={image.position}
                    style={inputStyle}
                  />
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <input
                    name="promotionalVariant"
                    type="checkbox"
                    defaultChecked={image.promotionalVariant}
                  />
                  Variante promotionnelle
                </label>

                <button
                  type="submit"
                  style={{
                    padding: "12px 18px",
                    background: "#135b9e",
                    color: "#fff",
                    border: 0,
                    borderRadius: 9,
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  Enregistrer cette image
                </button>
              </form>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}