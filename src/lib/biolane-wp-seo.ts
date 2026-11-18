// BIOLANE_SEO_DYNAMIQUE_V11 — lecture REST, uniquement pour la preview locale.
import type { Metadata } from "next";

type Product = {
  slug?: string;
  title?: { rendered?: string };
  acf?: Record<string, unknown> | unknown[];
};

function text(v: unknown): string {
  return typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";
}

function safeTitle(v: unknown): string {
  return text(v).slice(0, 120);
}

// La fiche preview est systématiquement non indexable.
const privateMetadata: Metadata = {
  robots: { index: false, follow: false },
};

export async function buildBiolaneProductMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ source?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  // Les fiches provisoires ne reçoivent pas de métadonnées publiables ici.
  if (process.env.NODE_ENV === "production" || query.source !== "wordpress") {
    return privateMetadata;
  }
  if (!/^[a-z0-9-]{1,160}$/i.test(slug)) return privateMetadata;

  const base = (process.env.WORDPRESS_API_URL ||
    "http://biolane-cms.local/wp-json/wp/v2").replace(/\/+$/, "");
  try {
    const url = `${base}/Produits?slug=${encodeURIComponent(slug)}&_fields=slug,title,acf&per_page=1`;
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) return privateMetadata;
    const products = (await response.json()) as Product[];
    if (!Array.isArray(products)) return privateMetadata;
    const product = products.find((p) => p.slug === slug);
    if (!product) return privateMetadata;
    const acf = product.acf && !Array.isArray(product.acf) ? product.acf : {};
    const name = safeTitle(product.title?.rendered) || "Produit Biolane";
    const seoTitle = safeTitle(acf.seo_title) || name;
    const description = text(acf.seo_description) || text(acf.sous_titre) ||
      "Fiche produit Biolane Tunisie, en cours de validation.";
    const ogTitle = safeTitle(acf.seo_og_title) || seoTitle;
    const ogDescription = text(acf.seo_og_description) || description;
    return {
      title: seoTitle,
      description: description.slice(0, 320),
      robots: { index: false, follow: false },
      openGraph: {
        title: ogTitle,
        description: ogDescription.slice(0, 320),
        type: "website",
        locale: "fr_TN",
        siteName: "Biolane Tunisie",
      },
      // Pas de canonical ni d'image localhost dans une preview privée.
    };
  } catch {
    return privateMetadata;
  }
}
