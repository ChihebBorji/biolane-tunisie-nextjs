import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { deleteTestAdminProduct } from "@/lib/admin-delete-test-product-action";
import { changeAdminProductVisibility } from "@/lib/admin-product-visibility-actions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

const statusLabels: Record<string, string> = {
  A_VALIDER: "À valider",
  BROUILLON: "Inactif",
  PUBLIE: "Actif",
};

export default async function AdminProductDetailPage({
  params,
}: Props) {
  const { id } = await params;
  const prisma = getBiolaneAdminPrisma();

  const product = await prisma.product.findUnique({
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
  });

  if (!product) {
    notFound();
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
      <nav style={{ marginBottom: 30 }}>
        <Link
          href="/admin/produits"
          style={{ color: "#135b9e" }}
        >
          ← Retour aux produits
        </Link>
      </nav>

      <header style={{ marginBottom: 28 }}>
        <p style={{ color: "#64748b" }}>
          Référence : {product.id}
        </p>

        <h1 style={{ fontSize: 30, marginBottom: 10 }}>
          {product.name}
        </h1>

        <strong
          style={{
            display: "inline-block",
            padding: "7px 12px",
            borderRadius: 20,
            background: "#fff7ed",
            color: "#9a3412",
          }}
        >
          {statusLabels[product.status] ?? product.status}
        </strong>
        <Link
          href={`/admin/produits/${encodeURIComponent(product.id)}/modifier`}
          style={{
            display: "inline-block",
            marginTop: 18,
            padding: "11px 18px",
            background: "#135b9e",
            color: "#fff",
            borderRadius: 9,
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Modifier la fiche
        </Link>
      </header>

      <section
        style={{
          padding: 24,
          background: "#ffffff",
          border: "1px solid #dce6ef",
          borderRadius: 14,
          marginBottom: 24,
        }}
      >
        <h2 style={{ fontSize: 21, marginBottom: 8 }}>
          Visibilité clients B2B
        </h2>

        <p style={{
          fontSize: 14,
          lineHeight: 1.6,
          color: "#64748b",
          marginBottom: 18,
        }}>
          Gérez le statut de cette fiche dans PostgreSQL.
          Le catalogue B2B public n'est pas encore connecté
          à ces statuts.
        </p>

        <div style={{
          padding: "13px 16px",
          background: "#f1f6fb",
          borderRadius: 10,
          marginBottom: 18,
        }}>
          Statut actuel :{" "}
          <strong>
            {statusLabels[product.status] ?? product.status}
          </strong>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 12,
        }}>
          {([
            {
              value: "A_VALIDER",
              label: "À valider",
              detail: "Préparer ou modifier la fiche.",
            },
            {
              value: "BROUILLON",
              label: "Inactif",
              detail: "Conserver la fiche hors catalogue.",
            },
            {
              value: "PUBLIE",
              label: "Actif",
              detail: "Autoriser sa future visibilité B2B.",
            },
          ] as const).map((option) => (
            <form
              key={option.value}
              action={changeAdminProductVisibility.bind(
                null,
                product.id
              )}
              style={{
                padding: 16,
                border: "1px solid #dce6ef",
                borderRadius: 11,
                display: "grid",
                gap: 12,
                alignContent: "start",
              }}
            >
              <input
                type="hidden"
                name="status"
                value={option.value}
              />

              <div>
                <strong style={{ display: "block" }}>
                  {option.label}
                </strong>
                <small style={{
                  display: "block",
                  marginTop: 5,
                  color: "#64748b",
                }}>
                  {option.detail}
                </small>
              </div>

              {option.value === "PUBLIE" &&
                product.status !== "PUBLIE" && (
                  <label style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    fontSize: 12,
                    lineHeight: 1.5,
                  }}>
                    <input
                      type="checkbox"
                      name="confirmActivation"
                      value="yes"
                      required
                      style={{ marginTop: 3 }}
                    />
                    Je confirme l'activation de ce produit.
                  </label>
                )}

              <button
                type="submit"
                disabled={product.status === option.value}
                style={{
                  border: 0,
                  borderRadius: 8,
                  padding: "11px 12px",
                  background:
                    product.status === option.value
                      ? "#e2e8f0"
                      : option.value === "PUBLIE"
                        ? "#176b53"
                        : "#155e95",
                  color:
                    product.status === option.value
                      ? "#64748b"
                      : "#ffffff",
                  cursor:
                    product.status === option.value
                      ? "not-allowed"
                      : "pointer",
                  fontWeight: 700,
                }}
              >
                {product.status === option.value
                  ? "Statut actuel"
                  : `Passer à : ${option.label}`}
              </button>
            </form>
          ))}
        </div>

        {product.status === "PUBLIE" && (
          <p style={{
            marginTop: 18,
            fontSize: 13,
            color: "#92400e",
          }}>
            Pour modifier les informations ou les images,
            repassez d'abord ce produit au statut « À valider ».
          </p>
        )}
      </section>

      <section
        style={{
          padding: 26,
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          marginBottom: 24,
        }}
      >
        <h2 style={{ fontSize: 22, marginBottom: 22 }}>
          Informations produit
        </h2>

        <dl
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 22,
          }}
        >
          <div>
            <dt><strong>Référence</strong></dt>
            <dd style={{ margin: "6px 0" }}>{product.id}</dd>
          </div>

          <div>
            <dt><strong>Slug</strong></dt>
            <dd style={{ margin: "6px 0" }}>{product.slug}</dd>
          </div>

          <div>
            <dt><strong>Univers</strong></dt>
            <dd style={{ margin: "6px 0" }}>
              {product.universe.name}
            </dd>
          </div>

          <div>
            <dt><strong>Format</strong></dt>
            <dd style={{ margin: "6px 0" }}>
              {product.format || "Non renseigné"}
            </dd>
          </div>

          <div>
            <dt><strong>Source</strong></dt>
            <dd style={{ margin: "6px 0" }}>
              {product.source || "Non renseignée"}
            </dd>
          </div>

          <div>
            <dt><strong>Mise en avant</strong></dt>
            <dd style={{ margin: "6px 0" }}>
              {product.featured ? "Oui" : "Non"}
            </dd>
          </div>
        </dl>

        <h3 style={{ marginTop: 28 }}>Description</h3>
        <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>
          {product.description || "Aucune description renseignée."}
        </p>
      </section>

      <section
        style={{
          padding: 26,
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
        }}
      >
        <h2 style={{ fontSize: 22 }}>
          Images ({product.images.length})
        </h2>

        {product.images.length === 0 ? (
          <p>Aucune image enregistrée.</p>
        ) : (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 20,
              marginTop: 24,
            }}
          >
            {product.images.map((image) => (
              <article
                key={image.id}
                style={{
                  width: 240,
                  padding: 16,
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                }}
              >
                <Image
                  src={image.path}
                  alt={image.alt || product.name}
                  width={208}
                  height={208}
                  unoptimized
                  style={{
                    width: "100%",
                    height: 208,
                    objectFit: "contain",
                  }}
                />

                <p style={{ fontSize: 13, overflowWrap: "anywhere" }}>
                  {image.sourceName || image.path}
                </p>

                <p style={{ fontSize: 12, color: "#64748b" }}>
                  Position : {image.position}
                </p>

                {image.promotionalVariant && (
                  <p style={{ fontSize: 12 }}>
                    Variante promotionnelle
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <p
        style={{
          marginTop: 24,
          fontSize: 13,
          color: "#64748b",
        }}
      >
        Les informations et les images se modifient depuis
        l'éditeur. La visibilité se gère depuis cette fiche.
        Le catalogue B2B public reste indépendant pour le moment.
      </p>
      {product.id === "e10e7704-00c5-4bb1-b610-5e821021f1ed" &&
        product.slug === "test-admin-biolane-v24-28" &&
        product.name === "TEST ADMIN BIOLANE — À SUPPRIMER" &&
        product.source === "admin" &&
        product.status !== "PUBLIE" &&
        product.images.length === 0 && (
          <section
            style={{
              marginTop: 24,
              padding: 24,
              background: "#fff",
              border: "1px solid #fecaca",
              borderRadius: 14,
            }}
          >
            <h2 style={{
              fontSize: 20,
              color: "#991b1b",
              marginBottom: 10,
            }}>
              Nettoyage du produit de test
            </h2>

            <p style={{
              color: "#64748b",
              fontSize: 14,
              lineHeight: 1.6,
              marginBottom: 16,
            }}>
              Cette suppression concerne uniquement la fiche
              de test locale, sans image. Elle ne touche pas
              aux 22 références officielles Biolane.
            </p>

            <form
              action={deleteTestAdminProduct.bind(
                null,
                product.id
              )}
              style={{
                display: "grid",
                gap: 12,
                maxWidth: 480,
              }}
            >
              <label style={{
                display: "grid",
                gap: 8,
                fontSize: 13,
              }}>
                Saisir exactement :
                <strong>
                  SUPPRIMER test-admin-biolane-v24-28
                </strong>
                <input
                  name="confirmation"
                  required
                  autoComplete="off"
                  placeholder="Confirmation obligatoire"
                  style={{
                    padding: 12,
                    border: "1px solid #cbd5e1",
                    borderRadius: 9,
                  }}
                />
              </label>

              <button
                type="submit"
                style={{
                  padding: "12px 16px",
                  border: 0,
                  borderRadius: 9,
                  background: "#b91c1c",
                  color: "#fff",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Supprimer définitivement ce produit de test
              </button>
            </form>
          </section>
        )}
    </main>
  );
}