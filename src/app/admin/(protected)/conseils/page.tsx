import {
  createAdvice,
  updateAdvice,
  removeAdvice,
} from "@/lib/admin-advice-actions";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const inputStyle = {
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
  padding: "12px 16px",
  border: 0,
  borderRadius: 9,
  color: "white",
  background: "#155e95",
  fontWeight: 700,
  cursor: "pointer",
} as const;

type AdviceValues = {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: string | null;
};

function AdviceFields({
  advice,
}: {
  advice?: AdviceValues;
}) {
  return (
    <>
      <label style={{ display: "grid", gap: 6 }}>
        Titre *
        <input
          name="title"
          required
          minLength={2}
          maxLength={160}
          defaultValue={advice?.title || ""}
          placeholder="Ex. Comment prendre soin de la peau de bébé"
          style={inputStyle}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        Identifiant URL *
        <input
          name="slug"
          required
          maxLength={160}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={advice?.slug || ""}
          placeholder="prendre-soin-peau-bebe"
          style={inputStyle}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        Catégorie
        <input
          name="category"
          maxLength={80}
          defaultValue={advice?.category || ""}
          placeholder="Hygiène, bain, soins..."
          style={inputStyle}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        Résumé
        <textarea
          name="excerpt"
          rows={3}
          maxLength={600}
          defaultValue={advice?.excerpt || ""}
          style={inputStyle}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        Contenu de l'article *
        <textarea
          name="content"
          rows={10}
          minLength={10}
          maxLength={30000}
          required
          defaultValue={advice?.content || ""}
          style={inputStyle}
        />
      </label>

      <label style={{ display: "grid", gap: 6 }}>
        {advice
          ? "Remplacer l'image de couverture (facultatif)"
          : "Image de couverture (facultative)"}
        <input
          type="file"
          name="imageFile"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        />
        <small style={{ color: "#64748b" }}>
          PNG, JPEG ou WebP — 5 Mo maximum.
        </small>
      </label>
    </>
  );
}

export default async function AdminAdvicePage() {
  await requireAdminAccess("manageContent");
  const adviceList = await getBiolaneAdminPrisma().advice.findMany({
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
      <header style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>
          Conseils
        </h1>
        <p style={{ color: "#64748b" }}>
          Articles et conseils Biolane Tunisie B2B.
          Les contenus créés ici restent en brouillon.
        </p>
      </header>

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
            borderRadius: 15,
            padding: 24,
          }}
        >
          <h2 style={{ marginTop: 0 }}>Nouvel article</h2>
          <form
            action={createAdvice}
            style={{ display: "grid", gap: 15 }}
          >
            <AdviceFields />
            <button type="submit" style={buttonStyle}>
              Enregistrer en brouillon
            </button>
          </form>
        </section>

        <section>
          <h2 style={{ margin: "0 0 16px" }}>
            Articles enregistrés ({adviceList.length})
          </h2>

          <div style={{ display: "grid", gap: 16 }}>
            {adviceList.map((advice) => (
              <article
                key={advice.id}
                style={{
                  background: "white",
                  border: "1px solid #e2e8f0",
                  borderRadius: 15,
                  padding: 20,
                }}
              >
                {advice.coverImagePath && (
                  <img
                    src={advice.coverImagePath}
                    alt={advice.title}
                    style={{
                      width: "100%",
                      height: 180,
                      objectFit: "contain",
                      background: "#f8fafc",
                      borderRadius: 10,
                      marginBottom: 14,
                    }}
                  />
                )}

                <h3 style={{ margin: "0 0 8px" }}>
                  {advice.title}
                </h3>

                <p
                  style={{
                    fontSize: 13,
                    color: "#64748b",
                    margin: "0 0 12px",
                  }}
                >
                  {advice.category || "Sans catégorie"} ·{" "}
                  {advice.status === "BROUILLON"
                    ? "Brouillon"
                    : advice.status === "A_VALIDER"
                      ? "À valider"
                      : "Publié en base"}
                </p>

                {advice.excerpt && (
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {advice.excerpt}
                  </p>
                )}

                {advice.status === "BROUILLON" && (
                  <>
                    <details>
                      <summary
                        style={{
                          cursor: "pointer",
                          padding: "10px 0",
                          fontWeight: 600,
                        }}
                      >
                        Modifier / remplacer la couverture
                      </summary>

                      <form
                        action={updateAdvice}
                        style={{
                          display: "grid",
                          gap: 14,
                          paddingTop: 12,
                        }}
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={advice.id}
                        />
                        <AdviceFields advice={advice} />
                        <button
                          type="submit"
                          style={buttonStyle}
                        >
                          Enregistrer les modifications
                        </button>
                      </form>
                    </details>

                    <form
                      action={removeAdvice}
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
                        value={advice.id}
                      />
                      <label style={{ fontSize: 13 }}>
                        <input
                          name="confirmRemoval"
                          type="checkbox"
                          value="yes"
                          required
                        />
                        {" "}Confirmer le retrait de l'article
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
                        Retirer cet article
                      </button>
                    </form>
                  </>
                )}
              </article>
            ))}

            {adviceList.length === 0 && (
              <div
                style={{
                  padding: 24,
                  border: "1px dashed #cbd5e1",
                  borderRadius: 12,
                  color: "#64748b",
                }}
              >
                Aucun conseil enregistré.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}