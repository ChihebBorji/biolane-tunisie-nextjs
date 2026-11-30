import {
  createUniverse,
  updateUniverse,
  removeUniverse,
} from "@/lib/admin-universe-actions";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const fieldStyle = {
  display: "block",
  width: "100%",
  minWidth: 0,
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 9,
  background: "#fff",
  color: "#172033",
} as const;

const buttonStyle = {
  width: "100%",
  padding: "12px 14px",
  border: 0,
  borderRadius: 9,
  background: "#155e95",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
} as const;

export default async function AdminUniversesPage() {
  await requireAdminAccess("manageContent");
  const universes = await getBiolaneAdminPrisma().universe.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { products: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <main style={{
      maxWidth: 1200,
      margin: "0 auto",
      padding: "24px 22px 70px",
      color: "#172033",
    }}>
      <header style={{ marginBottom: 26 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>
          Univers Biolane
        </h1>
        <p style={{ color: "#64748b" }}>
          Organisez les familles de produits du catalogue B2B.
          Les univers utilisés par des produits sont protégés.
        </p>
      </header>

      <div style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(min(100%, 370px), 1fr))",
        alignItems: "start",
        gap: 22,
      }}>
        <section style={{
          background: "#fff",
          padding: 24,
          border: "1px solid #e2e8f0",
          borderRadius: 15,
        }}>
          <h2 style={{ marginTop: 0 }}>Nouvel univers</h2>

          <form action={createUniverse} style={{
            display: "grid",
            gap: 15,
          }}>
            <label style={{ display: "grid", gap: 6 }}>
              Nom de l'univers *
              <input
                name="name"
                required
                minLength={2}
                maxLength={100}
                placeholder="Ex. Hygiène"
                style={fieldStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Identifiant URL *
              <input
                name="slug"
                required
                maxLength={100}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="hygiene"
                style={fieldStyle}
              />
            </label>

            <button type="submit" style={buttonStyle}>
              Créer l'univers
            </button>
          </form>
        </section>

        <section>
          <h2 style={{ margin: "0 0 16px" }}>
            Univers enregistrés ({universes.length})
          </h2>

          <div style={{ display: "grid", gap: 14 }}>
            {universes.map((universe) => (
              <article key={universe.id} style={{
                background: "#fff",
                padding: 20,
                border: "1px solid #e2e8f0",
                borderRadius: 14,
              }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}>
                  <strong style={{ fontSize: 17 }}>
                    {universe.name}
                  </strong>
                  <span style={{
                    background: "#eff6ff",
                    color: "#155e95",
                    padding: "6px 10px",
                    borderRadius: 99,
                    fontSize: 12,
                  }}>
                    {universe._count.products} produit(s)
                  </span>
                </div>

                <p style={{
                  color: "#64748b",
                  fontSize: 13,
                  marginTop: 8,
                }}>
                  /univers/{universe.slug}
                </p>

                <details style={{
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 12,
                  marginTop: 14,
                }}>
                  <summary style={{
                    cursor: "pointer",
                    fontWeight: 600,
                  }}>
                    Modifier cet univers
                  </summary>

                  <form action={updateUniverse} style={{
                    display: "grid",
                    gap: 12,
                    marginTop: 14,
                  }}>
                    <input
                      type="hidden"
                      name="id"
                      value={universe.id}
                    />

                    <label style={{ display: "grid", gap: 5 }}>
                      Nom
                      <input
                        name="name"
                        required
                        maxLength={100}
                        defaultValue={universe.name}
                        style={fieldStyle}
                      />
                    </label>

                    <label style={{ display: "grid", gap: 5 }}>
                      Identifiant URL
                      <input
                        name="slug"
                        required
                        maxLength={100}
                        pattern="[a-z0-9]+(-[a-z0-9]+)*"
                        defaultValue={universe.slug}
                        readOnly={universe._count.products > 0}
                        style={{
                          ...fieldStyle,
                          background: universe._count.products > 0
                            ? "#f1f5f9"
                            : "#fff",
                        }}
                      />
                    </label>

                    {universe._count.products > 0 && (
                      <small style={{ color: "#64748b" }}>
                        L'URL est verrouillée car cet univers
                        contient des produits.
                      </small>
                    )}

                    <button type="submit" style={buttonStyle}>
                      Enregistrer les modifications
                    </button>
                  </form>
                </details>

                {universe._count.products === 0 ? (
                  <form action={removeUniverse} style={{
                    display: "grid",
                    gap: 10,
                    marginTop: 16,
                    paddingTop: 14,
                    borderTop: "1px solid #fee2e2",
                  }}>
                    <input
                      name="id"
                      type="hidden"
                      value={universe.id}
                    />
                    <label style={{ fontSize: 13 }}>
                      <input
                        type="checkbox"
                        name="confirmRemoval"
                        value="yes"
                        required
                      />
                      {" "}Confirmer le retrait de cet univers
                    </label>
                    <button type="submit" style={{
                      ...buttonStyle,
                      background: "#fff1f2",
                      border: "1px solid #fecaca",
                      color: "#9f1239",
                    }}>
                      Retirer cet univers
                    </button>
                  </form>
                ) : (
                  <p style={{
                    color: "#64748b",
                    fontSize: 12,
                    marginTop: 16,
                  }}>
                    Retrait désactivé : cet univers est utilisé.
                  </p>
                )}
              </article>
            ))}

            {universes.length === 0 && (
              <p>Aucun univers enregistré.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}