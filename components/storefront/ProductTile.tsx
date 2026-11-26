import Link from "next/link"
import Image from "next/image"
import { Star } from "lucide-react"
import { rupee, type SfProduct } from "./types"

/** Nobero-style product card: bordered, gold BESTSELLER flag, rating chip on the photo, savings in green. */
export function ProductTile({ product, priority }: { product: SfProduct; priority?: boolean }) {
  const save = product.comparePrice && product.comparePrice > product.basePrice ? product.comparePrice - product.basePrice : 0
  const rated = !!product.reviewCount && !!product.rating
  return (
    <Link href={`/product/${product.slug}`} className="group block border border-[#E5E5EB] bg-white transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(11,15,46,0.25)]">
      <div className="relative aspect-[1/1.42] overflow-hidden bg-[#F2F2F5]">
        {product.images?.[0] && (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        )}
        {product.images?.[1] && (
          <Image src={product.images[1]} alt="" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        )}
        {product.isFeatured && (
          <span className="absolute left-0 top-3 bg-[#E2BC4F] px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-[#1A1608]">BESTSELLER</span>
        )}
        {rated && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-white/90 px-2 py-1 text-xs font-semibold text-[#2E3047] backdrop-blur">
            <Star className="h-3 w-3 fill-[#E8A317] text-[#E8A317]" />
            {product.rating!.toFixed(1)} <span className="text-[#A2A3B3]">|</span> {product.reviewCount}
          </span>
        )}
      </div>
      <div className="px-2.5 pb-3 pt-2.5">
        <h3 className="truncate text-sm text-[#2E3047]">{product.name}</h3>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] font-semibold text-[#16161D]">{rupee(product.basePrice)}</span>
          {save > 0 && (
            <>
              <span className="text-xs text-[#A2A3B3] line-through">{rupee(product.comparePrice!)}</span>
              <span className="text-xs font-semibold text-[#1E8A43]">{rupee(save)} OFF</span>
            </>
          )}
        </div>
      </div>
    </Link>
  )
}
