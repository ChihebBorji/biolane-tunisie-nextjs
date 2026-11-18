import {notFound} from "next/navigation";
import ProductCard from "@/components/ProductCard";
import {getUniverse,getUniverseProducts,univers} from "@/lib/catalogue";
export function generateStaticParams(){return univers.map(u=>({slug:u.slug}));}
export default async function UniversePage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const u=getUniverse(slug);if(!u)notFound();const products=await getUniverseProducts(slug);return <main><section className="universe-hero" style={{background:u.fond,borderBottom:`8px solid ${u.couleur}`}}><div className="container"><p className="eyebrow">UNIVERS BIOLANE</p><h1>{u.nom}</h1><p>Découvrez les produits de cet univers et leurs visuels. Classement provisoire soumis à validation.</p></div></section><section className="container section"><h2>Les références de la gamme</h2><div className="products-grid">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div></section></main>}
