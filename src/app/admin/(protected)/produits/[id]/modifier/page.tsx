import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { isValidGtin } from "@/lib/biolane-barcode";
import {
  setMainProductImage,
  removeProductImage,
} from "@/lib/admin-image-management-actions";
import {
  addProductImage,
  replaceProductImage,
} from "@/lib/admin-media-actions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

const editSchema = z.object({
  name: z.string().trim().min(1).max(180),
  description: z.string().trim().max(5000),
  format: z.string().trim().max(120),
  source: z.string().trim().max(250),
  // Le controle GTIN est effectue dans la transaction,
  // en comparaison avec la valeur actuellement en base.
  barcode: z.string().trim().max(14),
  universeSlug: z.string().trim().min(1).max(100),
});

const fieldStyle = {
  width: "100%",
  padding: 12,
  marginTop: 7,
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  background: "#fff",
  color: "#172033",
  font: "inherit",
  boxSizing: "border-box" as const,
};

export default async function AdminEditProductPage({
  params,
}: Props) {
  await requireAdminAccess("manageContent");
  const { id } = await params;
  const prisma = getBiolaneAdminPrisma();

  const [product, universes] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        universe: true,
        images: {
          orderBy: [
            { position: "asc" },
            { id: "asc" },
          ],
        },
      },
    }),
    prisma.universe.findMany({
      orderBy: { name: "asc" },
    }),
  ]);

  if (!product) {
    notFound();
  }

  async function saveProduct(formData: FormData) {
    "use server";

    const actor = await requireAdminAccess("manageContent");

    const values = editSchema.parse({
      name: formData.get("name"),
      description: formData.get("description"),
      format: formData.get("format"),
      source: formData.get("source"),
      barcode: formData.get("barcode"),
      universeSlug: formData.get("universeSlug"),
    });

    const db = getBiolaneAdminPrisma();

    const universe = await db.universe.findUnique({
      where: { slug: values.universeSlug },
      select: { id: true },
    });

    if (!universe) {
      throw new Error("Univers Biolane invalide.");
    }

    // Modification et audit dans une transaction atomique.
    // Les produits publies restent proteges.
    await db.$transaction(async (tx) => {
      const previous = await tx.product.findUnique({
        where: { id },
        select: {
          name: true,
          description: true,
          format: true,
          source: true,
          barcode: true,
          universeId: true,
          status: true,
        },
      });

      if (
        !previous ||
        !["A_VALIDER", "BROUILLON"].includes(previous.status)
      ) {
        throw new Error(
          "Produit introuvable ou statut non modifiable."
        );
      }

      // Un GTIN historique invalide peut etre conserve
      // uniquement si sa valeur reste strictement inchangee.
      // Toute nouvelle valeur non vide doit etre valide.
      const submittedBarcode = values.barcode || null;


      if (
        submittedBarcode !== previous.barcode &&
        submittedBarcode !== null &&
        !isValidGtin(submittedBarcode)
      ) {
        throw new Error(
          "Code-barres invalide : verifiez le format GTIN et sa cle de controle."
        );
      }
      const next = {
        name: values.name,
        description: values.description || null,
        format: values.format || null,
        source: values.source || null,
        barcode: values.barcode || null,
        universeId: universe.id,
      };

      const changedFields = (
        Object.keys(next) as Array<keyof typeof next>
      ).filter((field) => previous[field] !== next[field]);

      // BIOLANE_AUDIT_BEFORE_AFTER_V24_39C
      // Ne jamais journaliser de mot de passe ou de secret.
      const changes: Record<string, {
        before: string | null;
        after: string | null;
      }> = {};

      for (const field of changedFields) {
        changes[field] = {
          before: previous[field] ?? null,
          after: next[field] ?? null,
        };
      }

      const result = await tx.product.updateMany({
        where: {
          id,
          status: { in: ["A_VALIDER", "BROUILLON"] },
        },
        data: next,
      });

      if (result.count !== 1) {
        throw new Error(
          "Produit introuvable ou statut non modifiable."
        );
      }

      if (changedFields.length > 0) {
        await tx.adminAuditLog.create({
          data: {
            actorId: actor.id,
            actorEmail: actor.email,
            actorRole: actor.role,
            action: "PRODUCT_UPDATED",
            entityType: "Product",
            entityId: id,
            details: {
              changedFields,
              changes,
              status: previous.status,
            },
          },
        });
      }
    });

    redirect(`/admin/produits/${encodeURIComponent(id)}`);
  }

  async function saveImageInline(formData: FormData) {
    "use server";

    await requireAdminAccess("manageContent");

    const imageId = formData.get("imageId");
    const alt = formData.get("alt");
    if (
      typeof imageId !== "string" ||
      !imageId ||
      typeof alt !== "string" ||
      alt.trim().length > 250
    ) {
      throw new Error("Informations de l'image invalides.");
    }

    const result = await getBiolaneAdminPrisma()
      .productImage.updateMany({
        where: {
          id: imageId,
          productId: id,
          product: {
            is: { status: { in: ["A_VALIDER", "BROUILLON"] } },
          },
        },
        data: {
          alt: alt.trim() || null,
          promotionalVariant:
            formData.get("promotionalVariant") === "on",
        },
      });

    if (result.count !== 1) {
      throw new Error("Image introuvable ou non modifiable.");
    }

    redirect(
      `/admin/produits/${encodeURIComponent(id)}/modifier`
    );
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
      <nav style={{ marginBottom: 28 }}>
        <Link
          href={`/admin/produits/${encodeURIComponent(id)}`}
          style={{ color: "#135b9e" }}
        >
          ← Annuler et revenir à la fiche
        </Link>
      </nav>

      <h1 style={{ fontSize: 30, marginBottom: 8 }}>
        Modifier la fiche
      </h1>

      <p style={{ color: "#64748b", marginBottom: 24 }}>
        {product.id} — {product.name}
      </p>

      {!["A_VALIDER", "BROUILLON"].includes(product.status) ? (
        <p>
          Ce produit ne peut pas être modifié depuis ce formulaire.
        </p>
      ) : (
          <div
            style={{
              width: "100%",
              maxWidth: 1320,
              margin: "0 auto",
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 480px), 1fr))",
              alignItems: "start",
              gap: 24,
            }}
          >
          <form
          action={saveProduct}
          style={{
            width: "100%",
            maxWidth: 850,
            margin: 0,
            boxSizing: "border-box",
            padding: 28,
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            display: "grid",
            gap: 22,
          }}
        >
          <label>
            <strong>Nom du produit *</strong>
            <input
              name="name"
              required
              maxLength={180}
              defaultValue={product.name}
              style={fieldStyle}
            />
          </label>

          <label>
            <strong>Description</strong>
            <textarea
              name="description"
              rows={7}
              maxLength={5000}
              defaultValue={product.description ?? ""}
              style={fieldStyle}
            />
          </label>

          <label>
            <strong>Format</strong>
            <input
              name="format"
              maxLength={120}
              defaultValue={product.format ?? ""}
              placeholder="Ex. 750 ml"
              style={fieldStyle}
            />
          </label>

          <label>
            <strong>Univers</strong>
            <select
              name="universeSlug"
              required
              defaultValue={product.universe.slug}
              style={fieldStyle}
            >
              {universes.map((universe) => (
                <option key={universe.id} value={universe.slug}>
                  {universe.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <strong>Code-barres (EAN / GTIN)</strong>
            <input
              name="barcode"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              pattern="([0-9]{8}|[0-9]{12}|[0-9]{13}|[0-9]{14})"
              maxLength={14}
              defaultValue={product.barcode ?? ""}
              placeholder="8, 12, 13 ou 14 chiffres"
              style={fieldStyle}
            />
          </label>

          <label>
            <strong>Source</strong>
            <input
              name="source"
              maxLength={250}
              defaultValue={product.source ?? ""}
              style={fieldStyle}
            />
          </label>

          <div
            style={{
              padding: 16,
              background: "#f8fafc",
              borderRadius: 9,
              lineHeight: 1.7,
            }}
          >
            <strong>Statut : À valider</strong>
            <p style={{ margin: "6px 0 0" }}>
              L'enregistrement modifie uniquement PostgreSQL local.
              Aucune publication ni modification des images.
            </p>
          </div>

          <button
            type="submit"
            style={{
              padding: "13px 20px",
              background: "#135b9e",
              color: "#fff",
              border: 0,
              borderRadius: 9,
              fontWeight: 600,
              cursor: "pointer",
              justifySelf: "start",
            }}
          >
            Enregistrer les modifications
          </button>
          </form>
          <aside
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              padding: 24,
              position: "sticky",
              top: 24,
            }}
          >
            <h2 style={{ fontSize: 22, marginBottom: 8 }}>
              Aperçu du produit
            </h2>
            <p style={{ color: "#64748b" }}>
              {product.id} — {product.name}
            </p>
            <section style={{ borderTop: "1px solid #e2e8f0", paddingTop: 20 }}>
              <h3 style={{ fontSize: 20, marginBottom: 8 }}>
                Images du produit ({product.images.length})
              </h3>

              <p style={{ color: "#64748b", marginBottom: 20 }}>
                Modifiez chaque visuel ici, sans quitter la fiche.
                Les fichiers originaux sont conservés.
              </p>

              <form
                action={addProductImage.bind(null, id)}
                style={{
                  padding: 18,
                  marginBottom: 20,
                  border: "1px dashed #94a3b8",
                  borderRadius: 12,
                  background: "#f8fafc",
                  display: "grid",
                  gap: 12,
                }}
              >
                <strong>Ajouter une nouvelle image</strong>
                <input
                  type="file"
                  name="imageFile"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  required
                />
                <small>PNG, JPEG ou WebP — maximum 5 Mo.</small>
                <button
                  type="submit"
                  style={{
                    padding: 12,
                    background: "#135b9e",
                    color: "#fff",
                    border: 0,
                    borderRadius: 8,
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  Importer et ajouter l'image
                </button>
              </form>
              <div style={{ display: "grid", gap: 18 }}>
                <>
  {product.images.length > 0 && (
    <section
      style={{
        padding: 18,
        borderRadius: 14,
        background: "#f0f7ff",
        border: "1px solid #bfdbfe",
        display: "grid",
        gap: 12,
      }}
    >
      <div>
        <strong style={{ color: "#1d4ed8" }}>
          ★ Image principale du produit
        </strong>
        <p style={{ fontSize: 13, color: "#475569", marginTop: 5 }}>
          Une seule image principale. Les autres restent dans la galerie Admin.
        </p>
      </div>

      <img
        src={product.images[0].path}
        alt={product.images[0].alt || product.name}
        style={{
          width: "100%",
          height: 240,
          objectFit: "contain",
          background: "white",
          borderRadius: 10,
        }}
      />

      <small style={{ overflowWrap: "anywhere" }}>
        {product.images[0].sourceName || "Image principale"}
      </small>
    </section>
  )}

  <form
    id="biolane-main-image-form"
    action={setMainProductImage.bind(null, id)}
    style={{ marginTop: 12, marginBottom: 12 }}
  >
    <button
      type="submit"
      style={{
        width: "100%",
        padding: 12,
        background: "#155e95",
        color: "white",
        border: 0,
        borderRadius: 9,
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      Enregistrer l'image principale
    </button>
  </form>
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
      gap: 12,
      alignItems: "start",
    }}
  >
    {product.images.map((image, imageIndex) => (
      <article
        key={image.id}
        style={{
          border: imageIndex === 0
            ? "2px solid #2563eb"
            : "1px solid #e2e8f0",
          borderRadius: 12,
          background: "#fff",
          padding: 12,
          display: "grid",
          gap: 10,
          minWidth: 0,
        }}
      >
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: imageIndex === 0 ? "#1d4ed8" : "#64748b",
          }}
        >
          {imageIndex === 0
            ? "★ Image principale"
            : `Photo ${imageIndex + 1}`}
        </div>

        <img
          src={image.path}
          alt={image.alt || product.name}
          style={{
            width: "100%",
            height: 140,
            objectFit: "contain",
            background: "#f8fafc",
            borderRadius: 8,
          }}
        />

        <small
          title={image.sourceName || image.path}
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {image.sourceName || image.path}
        </small>

        <label
  style={{
    display: "flex",
    alignItems: "center",
    gap: 9,
    padding: 10,
    borderRadius: 8,
    background: imageIndex === 0 ? "#eff6ff" : "#f8fafc",
    color: "#1e40af",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  }}
>
  <input
    type="radio"
    name="imageId"
    form="biolane-main-image-form"
    value={image.id}
    defaultChecked={imageIndex === 0}
    required
    style={{ width: 18, height: 18, accentColor: "#2563eb" }}
  />
  Image principale
</label>

        <details style={{ borderTop: "1px solid #e2e8f0", paddingTop: 8 }}>
          <summary
            style={{
              cursor: "pointer",
              fontSize: 13,
              color: "#334155",
              fontWeight: 600,
            }}
          >
            Modifier / remplacer
          </summary>

          <div style={{ display: "grid", gap: 16, marginTop: 12 }}>
            <form
              action={saveImageInline}
              style={{ display: "grid", gap: 9 }}
            >
              <input type="hidden" name="imageId" value={image.id} />

              <label style={{ display: "grid", gap: 5, fontSize: 12 }}>
                Texte alternatif
                <input
                  name="alt"
                  type="text"
                  defaultValue={image.alt || ""}
                  style={{
                    padding: 8,
                    border: "1px solid #cbd5e1",
                    borderRadius: 7,
                    width: "100%",
                  }}
                />
              </label>

              <label style={{ fontSize: 12 }}>
                <input
                  name="promotionalVariant"
                  type="checkbox"
                  defaultChecked={image.promotionalVariant}
                />
                {" "}Variante promotionnelle
              </label>

              <button
                type="submit"
                style={{
                  padding: 9,
                  border: 0,
                  borderRadius: 8,
                  background: "#155e95",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                Enregistrer les informations
              </button>
            </form>

            <form
              action={replaceProductImage.bind(null, id)}
              style={{
                display: "grid",
                gap: 8,
                paddingTop: 12,
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <input type="hidden" name="imageId" value={image.id} />
              <label style={{ fontSize: 12, fontWeight: 600 }}>
                Remplacer le fichier
              </label>
              <input
                type="file"
                name="imageFile"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                required
                style={{ width: "100%", fontSize: 12 }}
              />
              <button
                type="submit"
                style={{
                  padding: 9,
                  border: "1px solid #94a3b8",
                  borderRadius: 8,
                  background: "#f8fafc",
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                Remplacer cette photo
              </button>
            </form>
          </div>
        </details>

        <form
          action={removeProductImage.bind(null, id)}
          style={{
            borderTop: "1px solid #fee2e2",
            paddingTop: 10,
            display: "grid",
            gap: 8,
          }}
        >
          <input type="hidden" name="imageId" value={image.id} />

          <label
            style={{
              display: "flex",
              alignItems: "start",
              gap: 6,
              fontSize: 11,
              color: "#7f1d1d",
            }}
          >
            <input
              type="checkbox"
              name="confirmRemoval"
              value="yes"
              required
              disabled={product.images.length <= 1}
            />
            Confirmer le retrait de cette image du produit
          </label>

          <button
            type="submit"
            disabled={product.images.length <= 1}
            style={{
              padding: 9,
              borderRadius: 8,
              border: "1px solid #fecaca",
              background: "#fff1f2",
              color: "#9f1239",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Retirer cette image
          </button>
        </form>
      </article>
    ))}
  </div>
</>
              </div>
            </section>
          </aside>
          </div>
      )}
    </main>
  );
}