import Link from "next/link";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const statusLabels = {
  BROUILLON: "Brouillon",
  A_VALIDER: "À valider",
  PUBLIE: "Publié",
} as const;

export default async function AdminDashboard() {
  const db = getBiolaneAdminPrisma();

  const [
    totalProducts,
    pendingProducts,
    draftProducts,
    publishedProducts,
    totalUniverses,
    totalImages,
    products,
  ] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { status: "A_VALIDER" } }),
    db.product.count({ where: { status: "BROUILLON" } }),
    db.product.count({ where: { status: "PUBLIE" } }),
    db.universe.count(),
    db.productImage.count(),
    db.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        universe: { select: { name: true } },
      },
      orderBy: { name: "asc" },
      take: 8,
    }),
  ]);

  const stats = [
    { label: "Produits", value: totalProducts },
    { label: "À valider", value: pendingProducts },
    { label: "Brouillons", value: draftProducts },
    { label: "Publiés en base", value: publishedProducts },
    { label: "Univers", value: totalUniverses },
    { label: "Images associées", value: totalImages },
  ];

  return (
    <main
      style={{
        maxWidth: 1240,
        margin: "0 auto",
        padding: "22px 24px 64px",
        color: "#172033",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <div>
          <h1 style={{ fontSize: 30, margin: "0 0 8px" }}>
            Tableau de bord
          </h1>
          <p style={{ color: "#64748b", margin: 0 }}>
            Suivi réel du catalogue Biolane Tunisie B2B
          </p>
        </div>

        <Link
          href="/admin/produits"
          style={{
            background: "#155e95",
            color: "white",
            padding: "12px 18px",
            borderRadius: 9,
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Gérer les produits
        </Link>
      </header>

      <section
        aria-label="Indicateurs du catalogue"
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(165px, 1fr))",
          gap: 14,
          marginBottom: 28,
        }}
      >
        {stats.map((stat) => (
          <article
            key={stat.label}
            style={{
              background: "white",
              padding: 20,
              borderRadius: 14,
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                fontSize: 13,
                color: "#64748b",
                marginBottom: 12,
              }}
            >
              {stat.label}
            </div>
            <strong style={{ fontSize: 30 }}>
              {stat.value}
            </strong>
          </article>
        ))}
      </section>

      <section
        style={{
          background: "white",
          borderRadius: 14,
          padding: 24,
          border: "1px solid #e2e8f0",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 20,
          }}
        >
          <div>
            <h2 style={{ fontSize: 21, margin: "0 0 6px" }}>
              Références du catalogue
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: "#64748b",
              }}
            >
              Aperçu de 8 produits enregistrés dans PostgreSQL
            </p>
          </div>
          <Link href="/admin/produits">
            Voir tous les produits
          </Link>
        </div>

        <div style={{ display: "grid", gap: 0 }}>
          {products.map((product) => (
            <div
              key={product.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
                flexWrap: "wrap",
                padding: "15px 0",
                borderTop: "1px solid #edf2f7",
              }}
            >
              <div style={{ display: "grid", gap: 5 }}>
                <strong>{product.name}</strong>
                <small style={{ color: "#64748b" }}>
                  {product.universe.name} · {product.slug}
                </small>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    background: "#f1f5f9",
                    color: "#334155",
                    padding: "6px 10px",
                    borderRadius: 20,
                    fontSize: 12,
                  }}
                >
                  {statusLabels[product.status]}
                </span>

                <Link
                  href={`/admin/produits/${encodeURIComponent(product.id)}`}
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#155e95",
                  }}
                >
                  Voir la fiche
                </Link>
              </div>
            </div>
          ))}

          {products.length === 0 && (
            <p style={{ color: "#64748b" }}>
              Aucun produit enregistré.
            </p>
          )}
        </div>
      </section>

      <p
        style={{
          marginTop: 22,
          color: "#64748b",
          fontSize: 13,
        }}
      >
        Environnement local. Les statuts reflètent PostgreSQL ;
        aucun produit n'est publié automatiquement sur le site B2B.
      </p>
    </main>
  );
}