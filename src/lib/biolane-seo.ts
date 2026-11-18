// BIOLANE_SEO_V10 — configurations de préproduction sûres par défaut.
const DEFAULT_URL = "http://localhost:3000";

export function getSiteUrl(): URL {
  const raw = process.env.BIOLANE_SITE_URL || DEFAULT_URL;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") return new URL(DEFAULT_URL);
    return new URL(parsed.origin);
  } catch {
    return new URL(DEFAULT_URL);
  }
}

export function isSeoApproved(): boolean {
  const url = getSiteUrl();
  const host = url.hostname.toLowerCase();
  return process.env.BIOLANE_SEO_READY === "true" &&
    process.env.NODE_ENV === "production" &&
    url.protocol === "https:" &&
    (host === "biolanetunisie.tn" || host === "www.biolanetunisie.tn");
}
