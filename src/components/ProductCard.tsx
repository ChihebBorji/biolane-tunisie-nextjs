import Link from "next/link";
import Image from "next/image";
import { getUniverse, type Product } from "@/lib/catalogue";

// BIOLANE_PRODUCT_UNIVERSE_V24_42D
// Les couleurs proviennent des memes donnees que les cartes univers.
export default function ProductCard({ product }: { product: Product }) {
  const universe = getUniverse(product.univers);

  return (
    <Link
      className={`product-card${universe ? " biolane-universe-product" : ""}`}
      href={`/produits/${product.slug}`}
      style={
        universe
          ? {
              backgroundColor: universe.fond,
              borderColor: universe.couleur,
            }
          : undefined
      }
    >
      <div className="product-image">
        {universe && (
          <span
            className="biolane-product-universe-round"
            style={{ backgroundColor: universe.couleur }}
            aria-hidden="true"
          />
        )}

        <Image
          src={product.images[0]?.url || "/placeholder.svg"}
          alt={product.nom}
          width={320}
          height={340}
          style={{ objectFit: "contain" }}
        />
      </div>

      <span className="eyebrow">Biolane · Réf. {product.id}</span>
      <strong>{product.nom}</strong>
      <span className="product-link">Découvrir la référence →</span>
    </Link>
  );
}
