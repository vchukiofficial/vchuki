"use client"

import Link from "next/link"
import Image from "next/image"
import { useRef, useState } from "react"
import { Star } from "lucide-react"
import { rupee, type SfProduct } from "./types"

/**
 * Nobero-style product card: bordered, gold BESTSELLER flag, rating chip, and a photo strip you can swipe
 * (on desktop, hovering slides to the next photo). The pill bottom-right shows which photo is showing.
 */
export function ProductTile({ product, priority }: { product: SfProduct; priority?: boolean }) {
  const save = product.comparePrice && product.comparePrice > product.basePrice ? product.comparePrice - product.basePrice : 0
  const rated = !!product.reviewCount && !!product.rating
  const photos = (product.images || []).filter(Boolean).slice(0, 5)
  const track = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(0)
  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" })

  return (
    <Link
      href={`/product/${product.slug}`}
      onMouseEnter={() => photos.length > 1 && go(1)}
      onMouseLeave={() => photos.length > 1 && go(0)}
      className="group block border border-[#E5E5EB] bg-white transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(11,15,46,0.25)]">
      <div className="relative aspect-[1/1.42] overflow-hidden bg-[#F2F2F5]">
        <div
          ref={track}
          onScroll={(e) => setShown(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
          className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((src, i) => (
            <div key={`${i}-${src}`} className="relative h-full w-full shrink-0 snap-start">
              <Image src={src} alt={i === 0 ? product.name : ""} fill priority={priority && i === 0} sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
            </div>
          ))}
        </div>
        {product.isFeatured && (
          <span className="absolute left-0 top-3 bg-[#E2BC4F] px-2.5 py-1 text-[11px] font-medium tracking-[0.16em] text-[#1A1608]">BESTSELLER</span>
        )}
        {rated && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-white/90 px-2 py-1 text-[13px] font-semibold text-[#262C66] backdrop-blur">
            <Star className="h-3.5 w-3.5 fill-[#E8A317] text-[#E8A317]" />
            {product.rating!.toFixed(1)} <span className="text-[#A2A3B3]">|</span> {product.reviewCount}
          </span>
        )}
        {photos.length > 1 && (
          <span aria-hidden className="pointer-events-none absolute bottom-2.5 right-2 flex items-center gap-[3px] rounded-full bg-[#28282E]/60 px-1.5 py-1">
            {photos.map((_, i) => (
              <span key={i} className={`h-1 rounded-full transition-all duration-300 ${i === shown ? "w-3 bg-white" : "w-1 bg-white/60"}`} />
            ))}
          </span>
        )}
      </div>
      <div className="px-2.5 pb-3 pt-2.5">
        <h3 className="truncate text-[15px] text-[#4A4E78] md:text-base">{product.name}</h3>
        {/* One line, always — so every card in a row is the same height, like Nobero's grid */}
        <div className="mt-1 flex items-baseline gap-x-1.5 overflow-hidden whitespace-nowrap">
          <span className="text-[16px] font-bold text-[#16161D] md:text-[17px]">{rupee(product.basePrice)}</span>
          {save > 0 && (
            <>
              <span className="text-[12px] text-[#A2A3B3] line-through md:text-[13px]">{rupee(product.comparePrice!)}</span>
              <span className="truncate text-[12.5px] font-semibold text-[#1E8A43] md:text-[13.5px]">{rupee(save)} OFF</span>
            </>
          )}
        </div>
      </div>
    </Link>
  )
}
