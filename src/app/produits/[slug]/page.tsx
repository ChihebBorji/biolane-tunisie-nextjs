import BiolanePreviewStructuredData from "@/components/BiolanePreviewStructuredData"; // BIOLANE_SCHEMA_V12
import { buildBiolaneProductMetadata } from "@/lib/biolane-wp-seo";
import WordPressProductPreview from "./wordpress-detail"; // BIOLANE_WP_DETAIL_PREVIEW_V4
import Image from "next/image";
import Link from "next/link";
import {notFound} from "next/navigation";
import {getProduct,getUniverse} from "@/lib/catalogue";
export default async function ProductPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{source?:string}>}){const {slug}=await params;const query=await searchParams;if(process.env.NODE_ENV !== "production" && query.source === "wordpress")return <><BiolanePreviewStructuredData slug={slug} /><WordPressProductPreview slug={slug} /></>;const p=await getProduct(slug);if(!p)notFound();const u=getUniverse(p.univers);return <main className="container section"><p className="eyebrow"><Link href="/catalogue">Catalogue</Link> / {u?.nom}</p><div className="detail"><div className="product-showcase"><Image src={p.images[0]?.url || '/placeholder.svg'} alt={p.nom} width={600} height={600} style={{objectFit:'contain',maxWidth:'100%',height:'auto'}}/></div><div><p className="eyebrow">RÉFÉRENCE {p.id}</p><h1>{p.nom}</h1><div className="cat-pill" style={{background:u?.fond}}>{u?.nom}</div><p className="muted">Informations produit, disponibilité et allégations à confirmer avec l’équipe Biolane avant publication officielle.</p><Link className="button" href="/devenir-partenaire">Contacter l’équipe commerciale →</Link></div></div></main>}

// BIOLANE_SEO_DYNAMIQUE_V11 : metadata preview uniquement (noindex).
export async function generateMetadata(args: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  return buildBiolaneProductMetadata(args);
}