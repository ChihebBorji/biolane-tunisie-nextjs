import localProducts from "../../data/catalogue-provisoire.json";
import localUnivers from "../../data/univers.json";

export type Product = (typeof localProducts)[number];
export type Universe = (typeof localUnivers)[number];
export const univers = localUnivers;

// Adapter headless à terminer une fois le type de contenu WordPress validé.
// Ne remplace PAS automatiquement les données locales tant que l'API et le mapping
// des champs n'ont pas été testés. Jamais de secrets dans ce fichier.
export async function wordpressApiHealthcheck(): Promise<boolean> {
  const base = process.env.WORDPRESS_API_URL;
  if (!base) return false;
  try {
    const response = await fetch(`${base}/wp-json/`, { next: { revalidate: 300 } });
    return response.ok;
  } catch { return false; }
}
export async function getProducts(): Promise<Product[]> { return localProducts; }
export async function getProduct(slug: string): Promise<Product | undefined> {
  return localProducts.find(p => p.slug === slug);
}
export async function getUniverseProducts(slug: string): Promise<Product[]> {
  return localProducts.filter(p => p.univers === slug);
}
export function getUniverse(slug: string): Universe | undefined {
  return univers.find(u => u.slug === slug);
}
