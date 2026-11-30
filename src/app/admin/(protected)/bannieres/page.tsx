import {
  createBanner,
  saveBanner,
  removeBanner,
} from "@/lib/admin-banner-actions";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const inputStyle = {
  width: "100%",
  minWidth: 0,
  border: "1px solid #cbd5e1",
  borderRadius: 9,
  padding: "11px 12px",
  background: "#fff",
  color: "#172033",
} as const;

const buttonStyle = {
  border: 0,
  borderRadius: 9,
  padding: "12px 16px",
  background: "#155e95",
  color: "white",
  fontWeight: 700,
  cursor: "pointer",
} as const;

function Placement({
  value,
}: {
  value: string;
}) {
  return (
    <select name="placement" defaultValue={value} style={inputStyle}>
      <option value="accueil">Accueil</option>
      <option value="catalogue">Catalogue</option>
      <option value="conseils">Conseils</option>
    </select>
  );
}

export default async function AdminBannersPage() {
  await requireAdminAccess("manageContent");
  const banners = await getBiolaneAdminPrisma().banner.findMany({
    orderBy: [
      { placement: "asc" },
      { position: "asc" },
      { createdAt: "desc" },
    ],
  });

  return (
    <main
      style={{
        maxWidth: 1200,
        margin: "0 auto",
        padding: "24px 22px 70px",
        color: "#172033",
      }}
    >
      <header style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>
          Bannières
        </h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          Visuels de l'accueil, du catalogue et des conseils.
          Toutes les bannières créées ici restent en brouillon.
        </p>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 380px), 1fr))",
          gap: 20,
          alignItems: "start",
        }}
      >
        <section
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: 16,
            padding: 24,
            background: "white",
          }}
        >
          <h2 style={{ fontSize: 20, marginTop: 0 }}>
            Nouvelle bannière
          </h2>

          <form
            action={createBanner}
            style={{ display: "grid", gap: 15 }}
          >
            <label style={{ display: "grid", gap: 6 }}>
              Titre *
              <input
                name="title"
                required
                maxLength={140}
                style={inputStyle}
                placeholder="Ex. Découvrez la gamme Biolane"
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Image *
              <input
                type="file"
                name="imageFile"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                required
              />
              <small style={{ color: "#64748b" }}>
                PNG, JPEG ou WebP, 5 Mo maximum.
              </small>
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Texte alternatif
              <input name="altText" style={inputStyle} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Lien interne
              <input
                name="targetUrl"
                placeholder="/catalogue"
                style={inputStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Emplacement
              <Placement value="accueil" />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Ordre
              <input
                name="position"
                type="number"
                min={0}
                max={9999}
                defaultValue={0}
                required
                style={inputStyle}
              />
            </label>

            <button type="submit" style={buttonStyle}>
              Enregistrer en brouillon
            </button>
          </form>
        </section>

        <section>
          <h2 style={{ fontSize: 20, margin: "0 0 16px" }}>
            Bannières enregistrées ({banners.length})
          </h2>

          <div style={{ display: "grid", gap: 16 }}>
            {banners.map((banner) => (
              <article
                key={banner.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 16,
                  padding: 20,
                  background: "#fff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    marginBottom: 14,
                  }}
                >
                  <strong>{banner.title}</strong>
                  <span
                    style={{
                      fontSize: 12,
                      background: "#f1f5f9",
                      borderRadius: 30,
                      padding: "5px 9px",
                    }}
                  >
                    {banner.status === "BROUILLON"
                      ? "Brouillon"
                      : banner.status === "A_VALIDER"
                        ? "À valider"
                        : "Publié en base"}
                  </span>
                </div>

                {banner.imagePath && (
                  <img
                    src={banner.imagePath}
                    alt={banner.altText || banner.title}
                    style={{
                      width: "100%",
                      height: 190,
                      borderRadius: 10,
                      objectFit: "contain",
                      background: "#f8fafc",
                      marginBottom: 15,
                    }}
                  />
                )}

                {banner.status === "BROUILLON" && (
                  <>
                    <details>
                      <summary
                        style={{
                          cursor: "pointer",
                          fontWeight: 600,
                          padding: "10px 0",
                        }}
                      >
                        Modifier / remplacer l'image
                      </summary>

                      <form
                        action={saveBanner}
                        style={{
                          display: "grid",
                          gap: 12,
                          paddingTop: 10,
                        }}
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={banner.id}
                        />

                        <label style={{ display: "grid", gap: 5 }}>
                          Titre
                          <input
                            name="title"
                            defaultValue={banner.title}
                            required
                            style={inputStyle}
                          />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Texte alternatif
                          <input
                            name="altText"
                            defaultValue={banner.altText || ""}
                            style={inputStyle}
                          />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Lien interne
                          <input
                            name="targetUrl"
                            defaultValue={banner.targetUrl || ""}
                            style={inputStyle}
                          />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Emplacement
                          <Placement value={banner.placement} />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Ordre
                          <input
                            type="number"
                            name="position"
                            min={0}
                            max={9999}
                            required
                            defaultValue={banner.position}
                            style={inputStyle}
                          />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Remplacer l'image (facultatif)
                          <input
                            type="file"
                            name="imageFile"
                            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                          />
                        </label>

                        <button type="submit" style={buttonStyle}>
                          Enregistrer les modifications
                        </button>
                      </form>
                    </details>

                    <form
                      action={removeBanner}
                      style={{
                        display: "grid",
                        gap: 10,
                        marginTop: 16,
                        paddingTop: 14,
                        borderTop: "1px solid #fee2e2",
                      }}
                    >
                      <input
                        name="id"
                        type="hidden"
                        value={banner.id}
                      />
                      <label style={{ fontSize: 13 }}>
                        <input
                          type="checkbox"
                          name="confirmRemoval"
                          value="yes"
                          required
                        />
                        {" "}Confirmer le retrait de cette bannière
                      </label>

                      <button
                        type="submit"
                        style={{
                          ...buttonStyle,
                          background: "#fff1f2",
                          color: "#9f1239",
                          border: "1px solid #fecaca",
                        }}
                      >
                        Retirer la bannière
                      </button>
                    </form>
                  </>
                )}
              </article>
            ))}

            {banners.length === 0 && (
              <div
                style={{
                  padding: 25,
                  border: "1px dashed #cbd5e1",
                  borderRadius: 14,
                  color: "#64748b",
                }}
              >
                Aucune bannière créée pour le moment.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}