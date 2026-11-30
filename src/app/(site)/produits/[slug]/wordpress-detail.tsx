// BIOLANE_WP_DETAIL_PREVIEW_V4 — uniquement sur le poste de developpement.
import Link from "next/link";

type Term = { id: number; slug: string; name: string; taxonomy?: string };
type Media = { source_url?: string; alt_text?: string; media_details?: { sizes?: { full?: { source_url?: string } } } };
type Product = {
  id: number; slug: string; title?: { rendered?: string };
  acf?: Record<string, unknown> | [];
  univers_biolane?: number[];
  _embedded?: { "wp:featuredmedia"?: Media[]; "wp:term"?: Term[][] };
};
const COLORS: Record<string, string> = {
  "peaux-atopiques": "#063E60", "le-bain": "#7BAED1", soin: "#55B7B3",
  toilette: "#E99283", "le-change": "#F8D950",
};
function txt(v: unknown): string {
  return typeof v === "string" || typeof v === "number" ? String(v).trim() : "";
}
function plain(v: unknown): string {
  return txt(v).replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&").replace(/&#(?:0?39);|&apos;/gi, "'")
    .replace(/&quot;/gi, '"').replace(/\s+/g, " ").trim();
}
export default async function WordPressProductPreview({slug}: {slug: string}) {
  const base = (process.env.WORDPRESS_API_URL || "http://biolane-cms.local/wp-json/wp/v2").replace(/\/+$/, "");
  let product: Product | undefined;
  let terms: Term[] = [];
  let error = "";
  try {
    const [pr, tr] = await Promise.all([
      fetch(`${base}/Produits?slug=${encodeURIComponent(slug)}&_embed&per_page=1`, {
        cache: "no-store", signal: AbortSignal.timeout(12000),
      }),
      fetch(`${base}/univers-biolane?per_page=100`, {
        cache: "no-store", signal: AbortSignal.timeout(12000),
      }),
    ]);
    if (!pr.ok || !tr.ok) throw new Error(`API WordPress : HTTP ${!pr.ok ? pr.status : tr.status}`);
    const products = (await pr.json()) as Product[];
    product = products.find(p => p.slug === slug);
    terms = (await tr.json()) as Term[];
  } catch (e) {
    error = e instanceof Error ? e.message : "Connexion impossible";
  }
  const acf = product?.acf && !Array.isArray(product.acf) ? product.acf : {};
  const media = product?._embedded?.["wp:featuredmedia"]?.[0];
  const image = media?.media_details?.sizes?.full?.source_url || media?.source_url;
  const attached = (product?._embedded?.["wp:term"] || []).flat().filter(t => t.taxonomy === "univers_biolane");
  const assigned = attached.length
    ? terms.filter(t => attached.some(a => a.slug === t.slug))
    : terms.filter(t => product?.univers_biolane?.includes(t.id));
// BIOLANE_UNIVERSE_BACKGROUNDS_V6: couleurs pastel des zones image, associees au slug de la taxonomie WordPress.
const UNIVERSE_BACKGROUNDS: Record<string, string> = {
  "peaux-atopiques": "#E7F1F7",
  "le-bain": "#DDEFFA",
  "soin": "#DDF5F0",
  "toilette": "#FCE6E0",
  "le-change": "#FFF2BF",
};
  const color = COLORS[assigned[0]?.slug] || "#063E60";
  const reference = txt(acf.reference_produit);
  const format = txt(acf.contenance);
  const subtitle = plain(acf.sous_titre);
  const benefits = plain(acf.benefices);
  const advice = plain(acf.conseils_dutilisation ?? acf.conseils_utilisation);
  const order = txt(acf.ordre_daffichage ?? acf.ordre_affichage);
  const isDemo = /TEST|démonstration|demonstration/i.test([reference, format, subtitle, benefits, advice].join(" "));
  return (
    <main className="container section" style={{paddingTop: 44, paddingBottom: 80}}>
      <p className="eyebrow">FICHE PRODUIT · PRÉVISUALISATION CMS LOCAL</p>
      <p><Link href="/catalogue?source=wordpress">← Retour au catalogue WordPress</Link></p>
      {error ? (
        <div role="alert" style={{padding: 22, background: "#fff3ec", borderRadius: 14}}>
          <strong>Connexion au CMS impossible : {error}</strong>
          <p>Vérifie que Biolane CMS fonctionne dans LocalWP.</p>
        </div>
      ) : !product ? (
        <div role="status" style={{padding: 22, background: "#f0f8fb", borderRadius: 14}}>
          Aucun produit WordPress publié avec ce slug : {slug}
        </div>
      ) : (
        <>
          <p className="wp-detail-warning">{isDemo ? "FICHE DE DÉMONSTRATION — NE PAS PUBLIER" : "PRÉVISUALISATION LOCALE — CONTENU À VALIDER"}</p>
          <div className="biolane-wp-detail-grid">
            <div className="biolane-wp-detail-visual" style={{borderTop: `5px solid ${color}`, backgroundColor: UNIVERSE_BACKGROUNDS[assigned[0]?.slug] || "#F3F8FA"}}>
              {image ? (
                // L'image source WordPress est conservee entiere, sans crop ni deformation.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt={media?.alt_text || plain(product.title?.rendered)} />
              ) : <span>Image officielle à ajouter dans WordPress</span>}
            </div>
            <div className="biolane-wp-detail-content">
              <p className="eyebrow" style={{color}}>{assigned.map(t => plain(t.name)).join(" · ") || "Univers non attribué"}</p>
              <h1>{plain(product.title?.rendered) || "Produit sans titre"}</h1>
              {subtitle && <p className="muted">{subtitle}</p>}
              {reference && <p><strong>Référence :</strong> {reference}</p>}
              {format && <p><strong>Format :</strong> {format}</p>}
              {benefits && <section><h2>Bénéfices produit</h2><p>{benefits}</p></section>}
              {advice && <section><h2>Conseils d’utilisation</h2><p>{advice}</p></section>}
              {order && <p style={{color: "#678191", fontSize: 13}}>Ordre d’affichage : {order}</p>}
              <p className="muted" style={{fontSize: 13}}>Source : WordPress local · Produit #{product.id}. Aucune commande en ligne.</p>
              <Link className="button" href="/devenir-partenaire">Contacter l’équipe commerciale →</Link>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
