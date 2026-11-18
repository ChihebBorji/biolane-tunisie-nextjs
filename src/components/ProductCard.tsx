import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/lib/catalogue";
export default function ProductCard({ product }: {product: Product}) {
  return <Link className="product-card" href={`/produits/${product.slug}`}>
    <div className="product-image"><Image src={product.images[0]?.url || '/placeholder.svg'} alt={product.nom} width={320} height={340} style={{objectFit:'contain'}} /></div>
    <span className="eyebrow">Biolane · Réf. {product.id}</span>
    <strong>{product.nom}</strong><span className="product-link">Découvrir la référence →</span>
  </Link>;
}
