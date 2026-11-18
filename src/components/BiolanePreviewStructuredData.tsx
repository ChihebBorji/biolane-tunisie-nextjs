// BIOLANE_SCHEMA_V12 - balisage de navigation pour la preview locale uniquement.
// Aucune donnee Product n'est publiee pour les produits fictifs.
import { getSiteUrl } from "@/lib/biolane-seo";

type WpProduct = { slug?: string; title?: { rendered?: string } };

function plain(value: string): string {
  return value.replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&#039;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/\s+/g, " ").trim().slice(0, 180);
}

export default async function BiolanePreviewStructuredData({ slug }: { slug: string }) {
  // En production, ni la preview ni ses schemas ne doivent etre rendus.
  if (process.env.NODE_ENV === "production") return null;
  if (!/^[a-z0-9-]{1,160}$/i.test(slug)) return null;

  const root = getSiteUrl().origin;
  const api = (process.env.WORDPRESS_API_URL ||
    "http://biolane-cms.local/wp-json/wp/v2").replace(/\/+$/, "");
  let name = "Fiche produit Biolane";

  try {
    const response = await fetch(
      `${api}/Produits?slug=${encodeURIComponent(slug)}&_fields=slug,title&per_page=1`,
      { cache: "no-store", signal: AbortSignal.timeout(6500) },
    );
    if (response.ok) {
      const products: WpProduct[] = await response.json();
      const match = Array.isArray(products) ? products.find((p) => p.slug === slug) : null;
      if (match?.title?.rendered) name = plain(match.title.rendered);
    }
  } catch {
    // Le rendu de la page ne doit pas echouer si le CMS est arrete.
  }

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${root}/#website`,
      name: "Biolane Tunisie",
      inLanguage: "fr-TN",
      url: root + "/",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: root + "/" },
        { "@type": "ListItem", position: 2, name: "Catalogue", item: root + "/catalogue" },
        { "@type": "ListItem", position: 3, name,
          item: `${root}/produits/${encodeURIComponent(slug)}` },
      ],
    },
  ];

  // Eviter une fermeture </script> a partir de donnees CMS non fiables.
  const json = JSON.stringify(structuredData).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
