"use client"

import Link from "next/link"
import Image from "next/image"
import { Heart, ShoppingCart, Check, Eye, Star } from "lucide-react"
import { useState, useEffect } from "react"
import { useCartStore } from "@/store/cartStore"
import { useUIStore } from "@/store/uiStore"
import { useWishlistStore } from "@/store/wishlistStore"
import { buildCartItemFromVariant } from "@/lib/cart/buildCartItem"
import { QuickViewModal } from "./QuickViewModal"

interface VariantProduct {
  _id: string
  productId?: string
  name: string
  slug: string
  basePrice: number
  comparePrice?: number
  images: string[]
  category: string
  tags?: string[]
  isFeatured?: boolean
  variantColor?: { name: string; hex: string }
  variantImage?: string
  variantImageSecondary?: string
  variantPrice?: number
  variantSku?: string
  variantId?: string
  variantStock?: number
  availableSizes?: { size: string; stock: number }[]
  rating?: number
  reviewCount?: number
}

function discountPct(comparePrice: number | undefined, price: number | undefined) {
  if (!comparePrice || !price || comparePrice <= price) return 0
  return Math.round(((comparePrice - price) / comparePrice) * 100)
}

function QuickAddVariant({ product, onSizeSelect }: { product: VariantProduct; onSizeSelect?: (size: string) => void }) {
  const addItem = useCartStore((s) => s.addItem)
  const setCartOpen = useUIStore((s) => s.setCartOpen)
  const [added, setAdded] = useState(false)
  const firstInStock = product.availableSizes?.find((s) => s.stock > 0) || product.availableSizes?.[0]
  const [selectedSize, setSelectedSize] = useState(firstInStock?.size || "M")
  const selectedSizeOutOfStock = (product.availableSizes?.find((s) => s.size === selectedSize)?.stock ?? 1) <= 0

  function handleSizeClick(e: React.MouseEvent, size: string) {
    e.preventDefault()
    e.stopPropagation()
    setSelectedSize(size)
    onSizeSelect?.(size)
  }

  function handleAdd(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    addItem(buildCartItemFromVariant({
      productId: product.productId || product._id,
      variantId: product.variantId,
      name: product.name,
      slug: product.slug,
      image: product.variantImage,
      fallbackImages: product.images,
      price: product.variantPrice || product.basePrice,
      sku: product.variantSku,
      size: selectedSize,
      color: product.variantColor?.name || "Default",
    }))
    setCartOpen(true)
    setAdded(true)
  }

  return (
    <div className="space-y-2">
      {/* Size selector — larger, readable */}
      {product.availableSizes && product.availableSizes.length > 1 && (
        <div className="flex gap-1.5 flex-wrap" onClick={(e) => e.preventDefault()}>
          {product.availableSizes.map(({ size, stock }) => {
            const outOfStock = stock <= 0
            return (
              <button
                key={size}
                onClick={(e) => !outOfStock && handleSizeClick(e, size)}
                disabled={outOfStock}
                title={outOfStock ? "Out of stock" : stock <= 3 ? `Only ${stock} left` : undefined}
                className={`h-8 min-w-[2.2rem] px-2 text-xs font-semibold border transition-all relative ${
                  outOfStock
                    ? "border-white/10 text-white/30 bg-black/20 cursor-not-allowed line-through"
                    : selectedSize === size
                    ? "border-[#262C66] bg-[#262C66] text-white"
                    : "border-white/40 text-white bg-black/30 backdrop-blur-sm hover:border-[#262C66]/70"
                }`}
              >
                {size}
              </button>
            )
          })}
        </div>
      )}
      <button
        onClick={handleAdd}
        disabled={added || selectedSizeOutOfStock}
        className={`w-full py-2.5 text-xs font-medium tracking-wider uppercase transition-all duration-300 flex items-center justify-center gap-1.5 disabled:opacity-50 ${
          added
            ? "bg-emerald-600 text-white"
            : "bg-[#262C66]/90 dark:bg-[#E2BC4F]/90 backdrop-blur-sm text-[#FFFFFF] dark:text-[#1A1608] hover:bg-[#262C66] dark:hover:bg-[#262C66]"
        }`}
      >
        {added ? <><Check className="h-3.5 w-3.5" /> Added to Bag</> : selectedSizeOutOfStock ? "Out of Stock" : <><ShoppingCart className="h-3.5 w-3.5" /> Add to Bag</>}
      </button>
    </div>
  )
}

export function ShirtsVariantGrid({ products }: { products: VariantProduct[] }) {
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({})
  const { items: wishlistItems, toggle: toggleWishlist, load: loadWishlist } = useWishlistStore()
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const [quickViewProduct, setQuickViewProduct] = useState<VariantProduct | null>(null)

  useEffect(() => { loadWishlist() }, [loadWishlist])

  const quickViewSiblings = quickViewProduct
    ? products.filter((p) => p._id !== quickViewProduct._id && p.productId && p.productId === quickViewProduct.productId)
    : []

  async function handleWishlistToggle(e: React.MouseEvent, productId: string) {
    e.preventDefault()
    e.stopPropagation()
    const prevItems = [...wishlistItems]
    await toggleWishlist(productId)
    // If store reverted (meaning API returned 401), show login prompt
    setTimeout(() => {
      const current = useWishlistStore.getState().items
      const wasInList = prevItems.includes(productId)
      const isInList = current.includes(productId)
      if (wasInList === isInList && !wasInList) {
        setShowLoginPrompt(true)
        setTimeout(() => setShowLoginPrompt(false), 3000)
      }
    }, 600)
  }

  function handleSizeSelect(productId: string, size: string) {
    setSelectedSizes((prev) => ({ ...prev, [productId]: size }))
  }

  // Colours available per product, so each card can show its sibling swatches
  const coloursByProduct = new Map<string, { name: string; hex: string }[]>()
  for (const p of products) {
    if (!p.productId || !p.variantColor?.hex) continue
    const key = String(p.productId)
    if (!coloursByProduct.has(key)) coloursByProduct.set(key, [])
    coloursByProduct.get(key)!.push(p.variantColor)
  }

  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {products.map((product) => {
        const isVariant = !!product.variantColor
        const displayImage = isVariant
          ? product.variantImage
          : product.images?.[0] || "/placeholder-product.svg"
        const displayPrice = isVariant ? product.variantPrice : product.basePrice

        // Build product link with color and size params
        const linkParams = new URLSearchParams()
        if (isVariant && product.variantColor?.name) {
          linkParams.set("color", product.variantColor.name)
        }
        const sizeForLink = selectedSizes[product._id] || product.availableSizes?.[0]?.size
        if (sizeForLink) {
          linkParams.set("size", sizeForLink)
        }
        const productHref = `/product/${product.slug}${linkParams.toString() ? `?${linkParams.toString()}` : ""}`
        const off = discountPct(product.comparePrice, displayPrice)
        const swatches = product.productId ? coloursByProduct.get(String(product.productId)) || [] : []

        return (
          <div key={product._id} className="group border border-[#E5E5EB] bg-white transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(11,15,46,0.25)]">
            <Link href={productHref} className="block">
              <div className="relative aspect-[1/1.42] overflow-hidden bg-[#F2F2F5]">
                {displayImage && (
                  <Image
                    src={displayImage}
                    alt={`${product.name}${isVariant ? ` - ${product.variantColor!.name}` : ""}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                )}
                {product.variantImageSecondary && product.variantImageSecondary !== displayImage && (
                  <Image
                    src={product.variantImageSecondary}
                    alt={`${product.name}${isVariant ? ` - ${product.variantColor!.name}` : ""} alternate view`}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="hidden object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block"
                    loading="lazy"
                  />
                )}
                {/* One flag, Nobero-style: gold BESTSELLER, else indigo NEW */}
                {product.tags?.includes("bestseller") || product.isFeatured ? (
                  <span className="absolute left-0 top-3 bg-[#E2BC4F] px-2.5 py-1 text-[11px] font-medium tracking-[0.16em] text-[#1A1608]">BESTSELLER</span>
                ) : product.tags?.includes("new-launch") ? (
                  <span className="absolute left-0 top-3 bg-[#262C66] px-2.5 py-1 text-[11px] font-medium tracking-[0.16em] text-white">NEW</span>
                ) : null}
                {/* Only real reviews — nothing shown until the product has at least one */}
                {!!product.reviewCount && product.reviewCount > 0 && (
                  <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-white/90 px-2 py-1 text-[13px] font-semibold text-[#262C66] backdrop-blur">
                    <Star className="h-3.5 w-3.5 fill-[#E8A317] text-[#E8A317]" />
                    {(product.rating || 0).toFixed(1)} <span className="text-[#A2A3B3]">|</span> {product.reviewCount}
                  </span>
                )}
                {/* Wishlist */}
                <button
                  aria-label="Save to wishlist"
                  className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-all ${
                    wishlistItems.includes(product.productId || product._id.split("-")[0]) ? "bg-white/90" : "bg-white/85"
                  }`}
                  onClick={(e) => handleWishlistToggle(e, product.productId || product._id.split("-")[0])}
                >
                  <Heart className={`h-4 w-4 ${
                    wishlistItems.includes(product.productId || product._id.split("-")[0]) ? "fill-red-500 text-red-500" : "text-[#16161D]"
                  }`} />
                </button>
                {/* Quick view */}
                <button
                  aria-label="Quick view"
                  className="absolute right-2.5 top-12 hidden h-8 w-8 items-center justify-center rounded-full bg-white/85 opacity-0 backdrop-blur-sm transition-all group-hover:opacity-100 md:flex"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setQuickViewProduct(product) }}
                  title="Quick view"
                >
                  <Eye className="h-4 w-4 text-[#16161D]" />
                </button>
                {/* Desktop hover quick add */}
                <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-gradient-to-t from-black/70 via-black/40 to-transparent p-3 pt-8 transition-transform duration-300 group-hover:translate-y-0 md:block">
                  <QuickAddVariant product={product} onSizeSelect={(size) => handleSizeSelect(product._id, size)} />
                </div>
              </div>
            </Link>
            {/* Product info */}
            <div className="px-2.5 pb-3 pt-2.5">
              <Link href={productHref}>
                <h2 className="line-clamp-1 text-[15.5px] font-normal text-[#4A4E78]">
                  {product.name}
                  {isVariant && product.variantColor?.name ? <span className="text-[#A2A3B3]"> · {product.variantColor.name}</span> : null}
                </h2>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                  <p className="text-[17px] font-bold text-[#16161D]">₹{displayPrice?.toLocaleString("en-IN")}</p>
                  {off > 0 && <p className="text-[13px] text-[#A2A3B3] line-through">₹{product.comparePrice!.toLocaleString("en-IN")}</p>}
                  {off > 0 && (
                    <span className="text-[13.5px] font-semibold text-[#1E8A43]">₹{(product.comparePrice! - (displayPrice || 0)).toLocaleString("en-IN")} OFF</span>
                  )}
                </div>
              </Link>
              {/* Other colours of this shirt */}
              {swatches.length > 1 && (
                <div className="mt-2 flex items-center gap-1">
                  {swatches.slice(0, 5).map((c) => (
                    <Link
                      key={c.name}
                      href={`/product/${product.slug}?color=${encodeURIComponent(c.name)}`}
                      title={c.name}
                      aria-label={`${product.name} in ${c.name}`}
                      className={`h-4 w-4 rounded-full border ${c.name === product.variantColor?.name ? "border-[#262C66] ring-1 ring-[#262C66]/40 ring-offset-1" : "border-[#E5E5EB]"}`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                  {swatches.length > 5 && <span className="ml-0.5 text-[11px] text-[#6B6C80]">+{swatches.length - 5}</span>}
                </div>
              )}
            </div>
          </div>
        )
      })}

      {/* Login prompt toast */}
      {showLoginPrompt && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-foreground text-background px-4 py-3 text-xs font-medium shadow-xl animate-in fade-in slide-in-from-bottom-4 flex items-center gap-3">
          <Heart className="h-3.5 w-3.5" />
          <span>Please <a href="/auth/login" className="underline text-[#262C66]">sign in</a> to save items to wishlist</span>
        </div>
      )}

      <QuickViewModal
        product={quickViewProduct}
        siblings={quickViewSiblings}
        onClose={() => setQuickViewProduct(null)}
        onSelectSibling={(sib) => setQuickViewProduct(sib as VariantProduct)}
      />
    </div>
  )
}
