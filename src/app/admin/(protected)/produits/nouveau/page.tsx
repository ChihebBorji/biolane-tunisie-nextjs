import Link from "next/link";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { requireAdminAccess } from "@/lib/admin-access";
import { createAdminProduct } from "@/lib/admin-create-product-action";

export const dynamic = "force-dynamic";

const inputStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 9,
  background: "#fff",
  color: "#172033",
} as const;

const labelStyle = {
  display: "grid",
  gap: 6,
} as const;

export default async function NewAdminProductPage() {
  await requireAdminAccess("manageContent");

  const universes = await getBiolaneAdminPrisma()
    .universe.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });

  return (
    <main style={{
      maxWidth: 900,
      padding: "24px 22px 80px",
      margin: "0 auto",
      color: "#172033",
    }}>
      <Link href="/admin/produits" style={{
        color: "#155e95",
        fontSize: 14,
      }}>
        ← Retour aux produits
      </Link>

      <h1 style={{
        fontSize: 30,
        marginTop: 18,
        marginBottom: 8,
      }}>
        Nouveau produit
      </h1>

      <p style={{
        color: "#64748b",
        marginBottom: 24,
      }}>
        Créez une fiche non publiée.
        Les images pourront être ajoutées dans la galerie
        après l'enregistrement du produit.
      </p>

      <section style={{
        padding: 24,
        border: "1px solid #e2e8f0",
        borderRadius: 15,
        background: "#fff",
      }}>
        <form action={createAdminProduct}
          style={{ display: "grid", gap: 18 }}>

          <label style={labelStyle}>
            Nom du produit *
            <input
              name="name"
              required
              minLength={2}
              maxLength={180}
              placeholder="Ex. Eau pure Biolane 350 ml"
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Identifiant URL (slug) *
            <input
              name="slug"
              required
              minLength={3}
              maxLength={180}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              placeholder="ex-eau-pure-biolane-350ml"
              style={inputStyle}
            />
            <small style={{ color: "#64748b" }}>
              Lettres minuscules, chiffres et tirets.
              Cet identifiant doit être unique.
            </small>
          </label>

          <label style={labelStyle}>
            Univers *
            <select
              name="universeId"
              required
              defaultValue=""
              style={inputStyle}
            >
              <option value="" disabled>
                Sélectionner un univers
              </option>
              {universes.map((universe) => (
                <option key={universe.id} value={universe.id}>
                  {universe.name}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Code-barres EAN-13
            <input
              name="barcode"
              maxLength={13}
              inputMode="numeric"
              pattern="[0-9]{13}"
              placeholder="13 chiffres, facultatif"
              style={inputStyle}
            />
            <small style={{ color: "#64748b" }}>
              La clé de contrôle EAN-13 est vérifiée
              côté serveur. Laissez vide si le code
              officiel n'est pas encore disponible.
            </small>
          </label>

          <label style={labelStyle}>
            Format / contenance
            <input
              name="format"
              maxLength={120}
              placeholder="Ex. 350 ml"
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Description
            <textarea
              name="description"
              rows={6}
              maxLength={5000}
              style={inputStyle}
              placeholder="Description du produit..."
            />
          </label>

          <div style={{
            padding: "14px 16px",
            border: "1px solid #bfdbfe",
            borderRadius: 10,
            background: "#eff6ff",
            color: "#1e40af",
          }}>
            Statut à la création : <strong>À valider</strong>.
            Aucune publication automatique.
          </div>

          <button
            type="submit"
            disabled={universes.length === 0}
            style={{
              padding: "13px 18px",
              border: 0,
              borderRadius: 9,
              background: "#155e95",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Créer la fiche et accéder aux images
          </button>
        </form>
      </section>
    </main>
  );
}