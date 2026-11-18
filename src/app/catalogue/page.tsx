import WordPressCataloguePreview from "./wordpress-preview"; // BIOLANE_WORDPRESS_CATALOGUE_PREVIEW_V1
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import {getProducts,univers} from "@/lib/catalogue";
export default async function Catalogue({ searchParams }: { searchParams: Promise<{ source?: string; univers?: string }> }) {
  const params = await searchParams;
  if (process.env.NODE_ENV !== "production" && params.source === "wordpress") {
    return <WordPressCataloguePreview universSlug={params.univers} />;
  }
const products=await getProducts();return <main className="container section"><p className="eyebrow">CATALOGUE PROFESSIONNEL</p><h1>Les références Biolane</h1><p className="muted">Catalogue provisoire : classification et disponibilité en attente de validation.</p><div className="filter-tags">{univers.map(u=><Link href={`/univers/${u.slug}`} key={u.slug} style={{borderColor:u.couleur}}>{u.nom}</Link>)}</div><div className="products-grid">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div></main>}
