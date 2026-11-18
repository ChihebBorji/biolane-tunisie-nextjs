// BIOLANE_SEO_V10 — ne jamais lister les références de démonstration.
import type { MetadataRoute } from "next";
import { getSiteUrl, isSeoApproved } from "@/lib/biolane-seo";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isSeoApproved()) return [];
  const base = getSiteUrl();
  // Pages structurelles uniquement. Ajouter les produits après validation marketing.
  return ["/", "/devenir-partenaire"].map((path) => ({
    url: new URL(path, base).toString(),
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.6,
  }));
}
