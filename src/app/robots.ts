// BIOLANE_SEO_V10 — bloquer toute indexation tant que le marketing n'a pas validé.
import type { MetadataRoute } from "next";
import { getSiteUrl, isSeoApproved } from "@/lib/biolane-seo";

export default function robots(): MetadataRoute.Robots {
  if (!isSeoApproved()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/test-wordpress", "/wp-admin/"] }],
    sitemap: new URL("/sitemap.xml", getSiteUrl()).toString(),
  };
}
