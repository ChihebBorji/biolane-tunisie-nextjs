import {
  saveAdminSettings,
  uploadBrandAsset,
  prepareOfficialAdminBranding,
  generateBrandIconFromLogo,
} from "@/lib/admin-settings-actions";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const inputStyle = {
  display: "block",
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 9,
  background: "white",
  color: "#172033",
} as const;

const buttonStyle = {
  border: 0,
  background: "#155e95",
  color: "white",
  padding: "11px 18px",
  borderRadius: 9,
  fontWeight: 700,
  cursor: "pointer",
} as const;

export default async function AdminSettingsPage() {
  await requireAdminAccess("manageSettings");

  const settings = await getBiolaneAdminPrisma()
    .adminSettings.findUnique({ where: { id: "main" } });

  const assets = [
    {
      slot: "b2bLogo",
      title: "Logo B2B",
      detail: "En-tête du site professionnel",
      filename: settings?.b2bLogoPath,
    },
    {
      slot: "b2bIcon",
      title: "Icône B2B",
      detail: "Favicon du navigateur",
      filename: settings?.b2bIconPath,
    },
    {
      slot: "adminLogo",
      title: "Logo Admin",
      detail: "Identité du panneau d'administration",
      filename: settings?.adminLogoPath,
    },
    {
      slot: "adminIcon",
      title: "Icône Admin",
      detail: "Favicon du panneau d'administration",
      filename: settings?.adminIconPath,
    },
  ] as const;

  return (
    <main style={{
      maxWidth: 1200,
      margin: "0 auto",
      padding: "24px 22px 80px",
      color: "#172033",
    }}>
      <header style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>
          Paramètres
        </h1>
        <p style={{ color: "#64748b" }}>
          Configuration interne et identité visuelle du
          catalogue B2B et du panneau Admin Biolane Tunisie.
        </p>
      </header>

      <section style={{
        padding: 24,
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 15,
        marginBottom: 26,
      }}>
        <h2 style={{ marginTop: 0 }}>Informations générales</h2>

        <form
          action={saveAdminSettings}
          style={{
            display: "grid",
            gap: 15,
            maxWidth: 650,
          }}
        >
          <label style={{ display: "grid", gap: 6 }}>
            Nom de l'entreprise
            <input
              name="companyName"
              required
              minLength={2}
              maxLength={120}
              defaultValue={
                settings?.companyName || "Biolane Tunisie"
              }
              style={inputStyle}
            />
          </label>

          <label style={{ display: "grid", gap: 6 }}>
            E-mail professionnel
            <input
              name="contactEmail"
              type="email"
              maxLength={160}
              defaultValue={settings?.contactEmail || ""}
              style={inputStyle}
            />
          </label>

          <label style={{ display: "grid", gap: 6 }}>
            Téléphone
            <input
              name="contactPhone"
              maxLength={40}
              defaultValue={settings?.contactPhone || ""}
              style={inputStyle}
            />
          </label>

          <label style={{ display: "grid", gap: 6 }}>
            Notes internes
            <textarea
              name="internalNotes"
              rows={4}
              maxLength={3000}
              defaultValue={settings?.internalNotes || ""}
              style={inputStyle}
            />
          </label>

          <button type="submit" style={buttonStyle}>
            Enregistrer les paramètres
          </button>
        </form>
      </section>

      <section style={{
        padding: 22,
        marginBottom: 24,
        background: "#f0f7fc",
        border: "1px solid #c7dfee",
        borderRadius: 14,
      }}>
        <h2 style={{ marginTop: 0 }}>
          Identité Admin depuis le logo officiel
        </h2>
        <p style={{ color: "#475569" }}>
          Réutiliser le logo Biolane déjà présent dans le projet.
          Génère un logo Admin et une icône carrée, sans import
          et sans changer le site B2B.
        </p>
        <form action={prepareOfficialAdminBranding}>
          <button type="submit" style={buttonStyle}>
            Utiliser le logo officiel Biolane
          </button>
        </form>
      </section>
      <section>
        <h2 style={{ fontSize: 24, marginBottom: 8 }}>
          Identité visuelle
        </h2>
        <p style={{
          color: "#64748b",
          marginBottom: 20,
        }}>
          Importez vos logos et icônes séparément.
          Les visuels restent privés et ne sont pas
          automatiquement appliqués au site public.
        </p>

        <div style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: 18,
        }}>
          {assets.map((asset) => (
            <article key={asset.slot} style={{
              padding: 22,
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 15,
              display: "grid",
              gap: 14,
            }}>
              <div>
                <h3 style={{ margin: "0 0 6px" }}>
                  {asset.title}
                </h3>
                <p style={{
                  margin: 0,
                  color: "#64748b",
                  fontSize: 13,
                }}>
                  {asset.detail}
                </p>
              </div>

              <div style={{
                minHeight: 155,
                border: "1px dashed #cbd5e1",
                background: "#f8fafc",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 18,
              }}>
                {asset.filename ? (
                  <img
                    src={
                      "/api/admin/branding/" +
                      encodeURIComponent(asset.filename)
                    }
                    alt={`Aperçu ${asset.title}`}
                    style={{
                      maxWidth: "100%",
                      maxHeight: 140,
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <span style={{
                    color: "#64748b",
                    fontSize: 13,
                  }}>
                    Aucun visuel importé
                  </span>
                )}
              </div>

              {(asset.slot === "b2bLogo" ||
                asset.slot === "adminLogo") &&
                asset.filename && (
                  <form
                    action={generateBrandIconFromLogo}
                    style={{ display: "grid", gap: 8 }}
                  >
                    <input
                      type="hidden"
                      name="slot"
                      value={asset.slot}
                    />
                    <button
                      type="submit"
                      style={{
                        ...buttonStyle,
                        background: "#eaf3fc",
                        color: "#155e95",
                        border: "1px solid #bfd8ee",
                      }}
                    >
                      Générer l'icône depuis ce logo
                    </button>
                    <small style={{ color: "#64748b" }}>
                      PNG 192 × 192, fond transparent.
                      Le logo d'origine est conservé.
                    </small>
                  </form>
                )}
              <form
                action={uploadBrandAsset}
                style={{ display: "grid", gap: 12 }}
              >
                <input
                  type="hidden"
                  name="slot"
                  value={asset.slot}
                />
                <label style={{
                  display: "grid",
                  gap: 7,
                  fontSize: 14,
                }}>
                  Choisir une image
                  <input
                    type="file"
                    name="image"
                    accept="image/png,image/jpeg,image/webp"
                    required
                  />
                </label>
                <small style={{ color: "#64748b" }}>
                  PNG, JPEG ou WebP · 5 Mo maximum.
                </small>
                <button type="submit" style={buttonStyle}>
                  {asset.filename
                    ? "Remplacer le visuel"
                    : "Importer le visuel"}
                </button>
              </form>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}