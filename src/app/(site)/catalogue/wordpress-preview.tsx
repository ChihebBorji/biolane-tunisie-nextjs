// BIOLANE_WORDPRESS_GRID_V3
import Link from "next/link";

// Lecture seule du CMS local. Ce composant est uniquement appelé en développement.
type WpTerm = { id: number; name: string; slug: string; taxonomy?: string };
type WpMedia = { source_url?: string; alt_text?: string; media_details?: { sizes?: { full?: { source_url?: string } } } };
type WpProduct = {
  id: number;
  slug: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  univers_biolane?: number[];
  acf?: Record<string, unknown> | [];
  _embedded?: { "wp:featuredmedia"?: WpMedia[]; "wp:term"?: WpTerm[][] };
};

const PALETTE: Record<string, string> = {
  "peaux-atopiques": "#063E60",
  "le-bain": "#7BAED1",
  soin: "#55B7B3",
  toilette: "#E99283",
  "le-change": "#F8D950",
};
// BIOLANE_UNIVERSE_BACKGROUNDS_V6: couleurs pastel des zones image, associees au slug de la taxonomie WordPress.
const UNIVERSE_BACKGROUNDS: Record<string, string> = {
  "peaux-atopiques": "#E7F1F7",
  "le-bain": "#DDEFFA",
  "soin": "#DDF5F0",
  "toilette": "#FCE6E0",
  "le-change": "#FFF2BF",
};
const ORDER = ["peaux-atopiques", "le-bain", "soin", "toilette", "le-change"];

function value(x: unknown): string {
  return typeof x === "string" || typeof x === "number" ? String(x).trim() : "";
}
function plain(x: unknown): string {
  return value(x).replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&").replace(/&#(?:0?39);|&apos;/gi, "'")
    .replace(/&quot;/gi, '"').replace(/\s+/g, " ").trim();
}
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} (${new URL(url).pathname})`);
  return (await res.json()) as T;
}

export default async function WordPressCataloguePreview({ universSlug }: { universSlug?: string }) {
  const base = (process.env.WORDPRESS_API_URL || "http://biolane-cms.local/wp-json/wp/v2").replace(/\/+$/, "");
  let products: WpProduct[] = [];
  let univers: WpTerm[] = [];
  let error = "";
  try {
    [products, univers] = await Promise.all([
      // Important : ce CPT utilise une route /Produits avec un P MAJUSCULE.
      getJson<WpProduct[]>(`${base}/Produits?per_page=100&_embed`),
      getJson<WpTerm[]>(`${base}/univers-biolane?per_page=100`),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : "Connexion impossible";
  }
  const sortedUnivers = [...univers].sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug));
  // WordPress fournit également les termes attachés au produit sous _embedded["wp:term"].
  // Utiliser leurs slugs évite les correspondances erronées si les ID divergent.
  const embeddedUnivers = (p: WpProduct): WpTerm[] =>
    (p._embedded?.["wp:term"] ?? []).flat().filter(t => t.taxonomy === "univers_biolane");
  const belongsTo = (p: WpProduct, term: WpTerm): boolean => {
    const attached = embeddedUnivers(p);
    if (attached.length > 0) return attached.some(t => t.slug === term.slug);
    return p.univers_biolane?.includes(term.id) ?? false;
  };
  const selected = univers.find(u => u.slug === universSlug);
  // BIOLANE_ACF_PRODUCT_SORT_V7 : ordre croissant depuis ACF, sans changer les fiches WordPress.
  // Si un ordre est absent ou invalide, le produit vient apres les produits ordonnes.
  const productOrder = (p: WpProduct): number => {
    const acf = p.acf && !Array.isArray(p.acf) ? p.acf : {};
    const raw = acf.ordre_daffichage ?? acf.ordre_affichage;
    const parsed = Number(value(raw).replace(",", "."));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : Number.POSITIVE_INFINITY;
  };
  const visible = (selected ? products.filter(p => belongsTo(p, selected)) : [...products])
    .sort((a, b) => {
      const difference = productOrder(a) - productOrder(b);
      if (!Number.isNaN(difference) && difference !== 0) return difference;
      const nameDifference = plain(a.title?.rendered).localeCompare(plain(b.title?.rendered), "fr");
      return nameDifference || a.id - b.id;
    });
  const count = (slug: string) => {
    const term = univers.find(u => u.slug === slug);
    return term ? products.filter(p => belongsTo(p, term)).length : 0;
  };
  return (
    <main className="container section" style={{ paddingTop: 50, paddingBottom: 90 }}>
      <p className="eyebrow">CATALOGUE PROFESSIONNEL · CMS LOCAL</p>
      <h1>Catalogue Biolane connecté à WordPress</h1>
      <p className="muted" style={{ maxWidth: 760 }}>
        Prévisualisation technique en lecture seule. Les références de démonstration ne sont pas des données commerciales validées.
      </p>
      <div style={{ margin: "24px 0", padding: "15px 18px", background: "#eef8fb", border: "1px solid #d2e7ed", borderRadius: 14 }}>
        <strong>WordPress local :</strong> {products.length} produit(s) publié(s) · {univers.length} univers · Aucune modification des fiches dans le CMS.
      </div>
      {error ? (
        <div role="alert" style={{ padding: 22, borderRadius: 14, background: "#fff4ed", color: "#813c20" }}>
          <strong>Connexion WordPress indisponible : {error}</strong>
          <p>Démarre Biolane CMS dans LocalWP. Vérifie l’API locale et, si nécessaire, WORDPRESS_API_URL dans .env.local.</p>
        </div>
      ) : (
        <>
          <nav aria-label="Filtrer les produits par univers" style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "26px 0 32px" }}>
            <Link href="/catalogue?source=wordpress" style={{ padding: "10px 15px", borderRadius: 20, border: "1px solid #c8dce5", fontWeight: !selected ? 700 : 500, background: !selected ? "#063E60" : "white", color: !selected ? "white" : "#063E60" }}>
              Tous ({products.length})
            </Link>
            {sortedUnivers.map(u => (
              <Link key={u.id} href={`/catalogue?source=wordpress&univers=${encodeURIComponent(u.slug)}`}
                style={{ padding: "10px 15px", borderRadius: 20, border: `1px solid ${PALETTE[u.slug] || "#89a7b5"}`, background: selected?.id === u.id ? (PALETTE[u.slug] || "#063E60") : "white", color: selected?.id === u.id ? (u.slug === "le-change" ? "#063E60" : "white") : "#063E60", fontWeight: 600 }}>
                {plain(u.name)} ({count(u.slug)})
              </Link>
            ))}
          </nav>
          {visible.length === 0 ? (
            <p style={{ padding: 28, background: "#f4f9fb", borderRadius: 14 }}>Aucun produit publié dans cette sélection. Ajoute une fiche dans WordPress, puis actualise cette page.</p>
          ) : (
            <div className="biolane-wp-preview-grid">
              {visible.map(p => {
                const acf = p.acf && !Array.isArray(p.acf) ? p.acf : {};
                const media = p._embedded?.["wp:featuredmedia"]?.[0];
                const img = media?.media_details?.sizes?.full?.source_url || media?.source_url;
                const ref = value(acf.reference_produit);
                const format = value(acf.contenance);
                const order = value(acf.ordre_daffichage ?? acf.ordre_affichage);
                const attached = embeddedUnivers(p);
                const productUnivers = attached.length > 0
                  ? univers.filter(u => attached.some(t => t.slug === u.slug))
                  : univers.filter(u => p.univers_biolane?.includes(u.id));
                const color = PALETTE[productUnivers[0]?.slug] || "#063E60";
                const isTest = /TEST/i.test([ref, format, value(acf.sous_titre)].join(" "));
                return (
                  <article key={p.id} className="biolane-wp-preview-card" style={{ overflow: "hidden", border: "1px solid #dce9ef", borderRadius: 17, background: "white", boxShadow: "0 8px 22px rgba(6,62,96,.05)" }}>
                    <div style={{ position: "relative", background: UNIVERSE_BACKGROUNDS[productUnivers[0]?.slug] || "#F3F8FA", height: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: 15, borderTop: `5px solid ${color}` }}>
                      {img ? (
                        // Le fichier PNG officiel est chargé depuis WordPress, sans recadrage.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt={media?.alt_text || plain(p.title?.rendered)} style={{ width: "100%", height: "100%", maxWidth: 290, objectFit: "contain", objectPosition: "center", transform: p.id === 12 ? "scale(1.45)" : undefined }} />
                      ) : <span style={{ color: "#647d8b" }}>Image à ajouter dans WordPress</span>}
                    </div>
                    <div style={{ padding: 19 }}>
                      <p style={{ color, fontWeight: 700, fontSize: 12, letterSpacing: ".05em" }}>{productUnivers.map(u => plain(u.name)).join(" · ") || "Univers non attribué"}</p>
                      <h2 style={{ fontSize: 21, lineHeight: 1.2, margin: "9px 0" }}>{plain(p.title?.rendered) || "Produit sans titre"}</h2>
                      {isTest && <p style={{ color: "#a14d22", fontWeight: 700, fontSize: 12 }}>FICHE DE DÉMONSTRATION — NE PAS PUBLIER</p>}
                      {ref && <p style={{ margin: "6px 0", fontSize: 14 }}><strong>Réf. :</strong> {ref}</p>}
                      {format && <p style={{ margin: "6px 0", fontSize: 14 }}><strong>Format :</strong> {format}</p>}
                      {value(acf.sous_titre) && <p style={{ margin: "9px 0", color: "#5d7585", fontSize: 14 }}>{plain(acf.sous_titre)}</p>}
                      {order && <p style={{ fontSize: 12, color: "#7890a0" }}>Ordre : {order}</p>}
                      <Link href={`/produits/${encodeURIComponent(p.slug)}?source=wordpress`} style={{ display: "inline-block", marginTop: 12, fontWeight: 700, color: "#063E60" }}>Voir la fiche WordPress →</Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
      <p style={{ marginTop: 34 }}><Link href="/catalogue">← Revenir au catalogue provisoire</Link></p>
    </main>
  );
}
