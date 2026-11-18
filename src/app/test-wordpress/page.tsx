import { notFound } from "next/navigation";
import Link from "next/link";

// Page de diagnostic locale : n'affecte pas le catalogue public.
export const dynamic = "force-dynamic";

type WPText = { rendered?: string };
type WPTerm = { id: number; name: string; slug: string };
type WPProduct = {
  id: number;
  slug: string;
  title?: WPText;
  excerpt?: WPText;
  acf?: Record<string, unknown>;
  univers_biolane?: number[];
  featured_media?: number;
  _embedded?: { "wp:featuredmedia"?: Array<{ source_url?: string; alt_text?: string; media_details?: { sizes?: Record<string, { source_url?: string }> } }> };
};

const stripHtml = (value: unknown) =>
  typeof value === "string" ? value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').trim() : "";
const asText = (value: unknown) => typeof value === "string" || typeof value === "number" ? String(value) : "";

async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} pour ${new URL(url).pathname}`);
  return response.json() as Promise<T>;
}

export default async function TestWordPress() {
  // N'expose pas un CMS local depuis une version de production.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const api = (process.env.WORDPRESS_API_URL || "http://biolane-cms.local/wp-json/wp/v2").replace(/\/+$/, "");
  let products: WPProduct[] = [];
  let terms: WPTerm[] = [];
  let error = "";
  try {
    [products, terms] = await Promise.all([
      readJson<WPProduct[]>(`${api}/Produits?per_page=20&_embed`),
      readJson<WPTerm[]>(`${api}/univers-biolane?per_page=100`),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : "Connexion impossible";
  }
  const names = new Map(terms.map(t => [t.id, t.name]));

  return (
    <main className="container section" style={{minHeight:"65vh", paddingTop:48, paddingBottom:72}}>
      <p className="eyebrow">DIAGNOSTIC CMS LOCAL</p>
      <h1>WordPress connecté à Next.js</h1>
      <p style={{maxWidth:750, color:"#536e80", marginTop:12}}>
        Prévisualisation en lecture seule. Aucune modification de la homepage ou du catalogue existant.
      </p>
      <div style={{margin:"22px 0", padding:18, border:"1px solid #d5e7ed", borderRadius:14, background:"#f3fafc"}}>
        <strong>API utilisée :</strong> <code style={{overflowWrap:"anywhere"}}>{api}</code>
        <p style={{margin:"8px 0 0"}}>Univers lus : <strong>{terms.length}</strong> · Produits publiés : <strong>{products.length}</strong></p>
      </div>
      {error ? (
        <div role="alert" style={{padding:20,borderRadius:12,background:"#fff1ed",color:"#9d351e"}}>
          <strong>Impossible de lire WordPress : {error}</strong>
          <p>Vérifie que LocalWP est démarré, puis ouvre <code>{api}/produits?_embed</code> dans ton navigateur.</p>
          <p>Si ton WordPress utilise HTTPS, ajuste WORDPRESS_API_URL dans .env.local et redémarre Next.js.</p>
        </div>
      ) : products.length === 0 ? (
        <div style={{padding:20,borderRadius:12,background:"#f3fafc"}}>
          <strong>API accessible, mais aucun produit publié.</strong>
          <p>Dans WordPress → Produits, vérifie que la première fiche a bien le statut « Publié ». Les brouillons ne sont pas visibles sans authentification.</p>
        </div>
      ) : (
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:20,marginTop:30}}>
          {products.map(product => {
            const media = product._embedded?.["wp:featuredmedia"]?.[0];
            const src = media?.media_details?.sizes?.full?.source_url || media?.source_url;
            const acf = product.acf || {};
            return (
              <article key={product.id} style={{border:"1px solid #dcebf0",borderRadius:18,overflow:"hidden",background:"#fff",boxShadow:"0 8px 20px rgba(5,54,77,.05)"}}>
                <div style={{height:240,background:"#f4f9fb",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
                  {src ? <img src={src} alt={media?.alt_text || stripHtml(product.title?.rendered)} style={{maxWidth:"100%",maxHeight:"100%",objectFit:"contain"}} /> : <span style={{color:"#647d8b"}}>Image mise en avant non définie</span>}
                </div>
                <div style={{padding:20}}>
                  <p style={{fontSize:12,color:"#428ba7",fontWeight:700,letterSpacing:1}}>PRODUIT WORDPRESS · #{product.id}</p>
                  <h2 style={{fontSize:21,margin:"8px 0 12px"}}>{stripHtml(product.title?.rendered)}</h2>
                  <p style={{fontSize:13,color:"#526b7a"}}><strong>Univers :</strong> {product.univers_biolane?.map(id=>names.get(id)||`ID ${id}`).join(", ") || "Non attribué"}</p>
                  <p style={{fontSize:13,color:"#526b7a"}}><strong>Référence :</strong> {asText(acf.reference_produit)||"—"}</p>
                  <p style={{fontSize:13,color:"#526b7a"}}><strong>Contenance :</strong> {asText(acf.contenance)||"—"}</p>
                  <p style={{fontSize:13,color:"#526b7a"}}><strong>Sous-titre :</strong> {asText(acf.sous_titre)||"—"}</p>
                  <p style={{fontSize:13,color:"#526b7a"}}><strong>Ordre :</strong> {asText(acf.ordre_daffichage ?? acf.ordre_affichage)||"—"}</p>
                  {asText(acf.benefices) && <p style={{fontSize:13,color:"#526b7a",whiteSpace:"pre-wrap"}}><strong>Bénéfices :</strong> {asText(acf.benefices)}</p>}
                  {asText(acf.conseils_dutilisation ?? acf.conseils_utilisation) && <p style={{fontSize:13,color:"#526b7a",whiteSpace:"pre-wrap"}}><strong>Conseils :</strong> {asText(acf.conseils_dutilisation ?? acf.conseils_utilisation)}</p>}
                  {!product.acf && <p style={{fontSize:12,color:"#a54825"}}>Champs ACF absents : activer « Afficher dans l’API REST » pour le groupe ACF.</p>}
                  <p style={{fontSize:11,color:"#8a9da6",marginTop:16}}>Slug : {product.slug}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p style={{marginTop:35}}><Link href="/catalogue">← Retour au catalogue provisoire</Link></p>
    </main>
  );
}
