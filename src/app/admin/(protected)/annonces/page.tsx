import {
  createAnnouncement,
  updateAnnouncement,
  removeAnnouncement,
} from "@/lib/admin-announcement-actions";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const fieldStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  background: "white",
  color: "#172033",
} as const;

const buttonStyle = {
  padding: "12px 16px",
  borderRadius: 8,
  border: 0,
  background: "#155e95",
  color: "white",
  fontWeight: 700,
  cursor: "pointer",
} as const;

export default async function AdminAnnouncementsPage() {
  await requireAdminAccess("manageContent");
  const announcements =
    await getBiolaneAdminPrisma().announcement.findMany({
      orderBy: { createdAt: "desc" },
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
      <h1 style={{ fontSize: 30, marginBottom: 8 }}>
        Annonces
      </h1>
      <p style={{ color: "#64748b", marginBottom: 28 }}>
        Communications Biolane B2B.
        Les nouvelles annonces restent en brouillon.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 390px), 1fr))",
          gap: 20,
          alignItems: "start",
        }}
      >
        <section
          style={{
            background: "white",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            padding: 24,
          }}
        >
          <h2 style={{ marginTop: 0 }}>
            Nouvelle annonce
          </h2>

          <form
            action={createAnnouncement}
            style={{ display: "grid", gap: 15 }}
          >
            <label style={{ display: "grid", gap: 6 }}>
              Titre *
              <input
                name="title"
                required
                maxLength={160}
                style={fieldStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Identifiant URL *
              <input
                name="slug"
                placeholder="nouvelle-gamme-biolane"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                required
                maxLength={160}
                style={fieldStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Résumé
              <textarea
                name="summary"
                rows={3}
                maxLength={500}
                style={fieldStyle}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Contenu *
              <textarea
                name="content"
                rows={9}
                required
                minLength={10}
                maxLength={20000}
                style={fieldStyle}
              />
            </label>

            <button type="submit" style={buttonStyle}>
              Enregistrer en brouillon
            </button>
          </form>
        </section>

        <section>
          <h2 style={{ margin: "0 0 16px" }}>
            Annonces enregistrées ({announcements.length})
          </h2>

          <div style={{ display: "grid", gap: 14 }}>
            {announcements.map((announcement) => (
              <article
                key={announcement.id}
                style={{
                  background: "white",
                  border: "1px solid #e2e8f0",
                  borderRadius: 14,
                  padding: 20,
                }}
              >
                <strong>{announcement.title}</strong>
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  {announcement.slug} ·{" "}
                  {announcement.status === "BROUILLON"
                    ? "Brouillon"
                    : announcement.status === "A_VALIDER"
                      ? "À valider"
                      : "Publié en base"}
                </p>

                {announcement.summary && (
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {announcement.summary}
                  </p>
                )}

                {announcement.status === "BROUILLON" && (
                  <>
                    <details>
                      <summary
                        style={{
                          cursor: "pointer",
                          fontWeight: 600,
                        }}
                      >
                        Modifier l'annonce
                      </summary>

                      <form
                        action={updateAnnouncement}
                        style={{
                          display: "grid",
                          gap: 12,
                          paddingTop: 16,
                        }}
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={announcement.id}
                        />

                        <label style={{ display: "grid", gap: 5 }}>
                          Titre
                          <input
                            name="title"
                            defaultValue={announcement.title}
                            required
                            style={fieldStyle}
                          />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Identifiant URL
                          <input
                            name="slug"
                            defaultValue={announcement.slug}
                            required
                            pattern="[a-z0-9]+(-[a-z0-9]+)*"
                            style={fieldStyle}
                          />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Résumé
                          <textarea
                            name="summary"
                            rows={3}
                            defaultValue={announcement.summary || ""}
                            style={fieldStyle}
                          />
                        </label>

                        <label style={{ display: "grid", gap: 5 }}>
                          Contenu
                          <textarea
                            name="content"
                            rows={9}
                            required
                            minLength={10}
                            defaultValue={announcement.content}
                            style={fieldStyle}
                          />
                        </label>

                        <button type="submit" style={buttonStyle}>
                          Enregistrer les modifications
                        </button>
                      </form>
                    </details>

                    <form
                      action={removeAnnouncement}
                      style={{
                        display: "grid",
                        gap: 10,
                        marginTop: 18,
                        paddingTop: 14,
                        borderTop: "1px solid #fee2e2",
                      }}
                    >
                      <input
                        type="hidden"
                        name="id"
                        value={announcement.id}
                      />

                      <label style={{ fontSize: 13 }}>
                        <input
                          type="checkbox"
                          name="confirmRemoval"
                          value="yes"
                          required
                        />
                        {" "}Confirmer le retrait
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
                        Retirer l'annonce
                      </button>
                    </form>
                  </>
                )}
              </article>
            ))}

            {announcements.length === 0 && (
              <p
                style={{
                  border: "1px dashed #cbd5e1",
                  borderRadius: 12,
                  padding: 24,
                  color: "#64748b",
                }}
              >
                Aucune annonce enregistrée.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}