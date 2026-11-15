"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useCartStore } from "@/store/cartStore"
import { useUIStore } from "@/store/uiStore"
import { useWishlistStore } from "@/store/wishlistStore"
import { Star, ShoppingCart, Heart, Check, Truck, RotateCcw, Shield, MessageCircle } from "lucide-react"
import type { Product, ProductVariant, Review } from "@/types"
import { motion, AnimatePresence } from "framer-motion"
import { SizeGuide } from "./SizeGuide"
import { ComboOfferWidget } from "./ComboOfferWidget"
import { StealDeals } from "./StealDeals"
import { buildCartItemFromVariant } from "@/lib/cart/buildCartItem"
import { DEFAULT_FABRIC, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from "@/lib/constants"
import { track } from "@/lib/analytics"
import { getCategory } from "@/lib/categories"

/** Products are a cotton-linen blend. Older variants were saved as "100% Premium Linen",
 * which over-promises and drives returns — show the honest blend label instead until the
 * stored value is corrected (see scripts/fixFabricLabels.ts). */
function fabricLabel(stored?: string, fallback: string = DEFAULT_FABRIC) {
  if (!stored || /100\s*%\s*(premium\s*)?linen/i.test(stored)) return fallback
  return stored
}

interface Props {
  product: Product
  variants: ProductVariant[]
  reviews: Review[]
  siblingColors?: { name: string; hex: string; slug: string }[]
}

export default function ProductDetailClient({ product, variants, reviews, siblingColors = [] }: Props) {
  const categoryDef = getCategory(product.category)
  const addItem = useCartStore((s) => s.addItem)
  const setCartOpen = useUIStore((s) => s.setCartOpen)
  const searchParams = useSearchParams()
  const { items: wishlistItems, toggle: toggleWishlist, load: loadWishlist } = useWishlistStore()

  useEffect(() => { loadWishlist() }, [loadWishlist])
  useEffect(() => {
    track.viewItem({ id: product.slug, name: product.name, price: product.basePrice })
  }, [product.slug, product.name, product.basePrice])

  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size))], [variants])
  const colors = useMemo(() => [...new Map(variants.map((v) => [v.color.name, v.color])).values()], [variants])

  // Pre-select color and size from URL params (passed from listing page)
  const urlColor = searchParams.get("color")
  const urlSize = searchParams.get("size")

  const initialColor = (urlColor && colors.find((c) => c.name === urlColor)) ? urlColor : colors[0]?.name || ""
  const initialSize = (urlSize && sizes.includes(urlSize)) ? urlSize : sizes[0] || ""

  const [selectedSize, setSelectedSize] = useState(initialSize)
  const [selectedColor, setSelectedColor] = useState(initialColor)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [added, setAdded] = useState(false)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [showStickyBar, setShowStickyBar] = useState(false)
  const [deliveryWindow, setDeliveryWindow] = useState("")
  const addToBagRef = useRef<HTMLDivElement>(null)

  // 3–7 business days (see shipping policy), skipping Sundays
  useEffect(() => {
    const addBusinessDays = (days: number) => {
      const d = new Date()
      while (days > 0) {
        d.setDate(d.getDate() + 1)
        if (d.getDay() !== 0) days--
      }
      return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
    }
    setDeliveryWindow(`${addBusinessDays(3)} – ${addBusinessDays(7)}`)
  }, [])

  useEffect(() => {
    const el = addToBagRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      // Only show once the button has scrolled above the viewport — not before it's been reached
      ([entry]) => setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { rootMargin: "-80px 0px 0px 0px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const selectedVariant = useMemo(
    () => variants.find((v) => v.size === selectedSize && v.color.name === selectedColor),
    [variants, selectedSize, selectedColor]
  )

  const displayImages = useMemo(() => {
    const productImages = product.images || []
    const variantImages = selectedVariant?.images?.length ? selectedVariant.images : []
    const all = [...new Set([...productImages, ...variantImages])].filter(
      (img) => img.startsWith("http")
    )
    return all.length > 0 ? all : productImages.length > 0 ? productImages : ["/placeholder-product.svg"]
  }, [selectedVariant, product.images])

  const price = product.basePrice + (selectedVariant?.priceAdjustment || 0)
  const inStock = (selectedVariant?.stock || 0) > 0
  const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0

  function handleColorChange(colorName: string) {
    setSelectedColor(colorName)
    setActiveImageIndex(0)
  }

  function handleAddToCart() {
    if (!selectedVariant) return
    addItem(buildCartItemFromVariant({
      productId: product._id,
      variantId: selectedVariant._id,
      name: product.name,
      slug: product.slug,
      fallbackImages: displayImages,
      price,
      sku: selectedVariant.sku,
      size: selectedSize,
      color: selectedColor,
    }))
    setCartOpen(true)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="container pb-20 md:pb-12">
      <div className="grid md:grid-cols-2 gap-6 lg:gap-12">
        {/* Image Gallery */}
        <div className="space-y-2 md:space-y-0 md:flex md:flex-row-reverse md:gap-3">
          {/* Main Image - swipeable on mobile */}
          <div
            className="relative aspect-[3/4] md:aspect-[4/5] md:flex-1 bg-card overflow-hidden border border-border touch-pan-y"
            onTouchStart={(e) => {
              const touch = e.touches[0]
              ;(e.currentTarget as any)._touchStartX = touch.clientX
            }}
            onTouchEnd={(e) => {
              const startX = (e.currentTarget as any)._touchStartX
              const endX = e.changedTouches[0].clientX
              const diff = startX - endX
              if (Math.abs(diff) > 50) {
                if (diff > 0 && activeImageIndex < displayImages.length - 1) setActiveImageIndex(activeImageIndex + 1)
                if (diff < 0 && activeImageIndex > 0) setActiveImageIndex(activeImageIndex - 1)
              }
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={displayImages[activeImageIndex]}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0"
              >
                {displayImages[activeImageIndex]?.match(/\.(mp4|webm|mov)$/i) ? (
                  <video
                    src={displayImages[activeImageIndex]}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <Image
                    src={displayImages[activeImageIndex]}
                    alt={`${product.name} - ${selectedColor}`}
                    fill
                    className="object-cover"
                    priority
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                )}
              </motion.div>
            </AnimatePresence>
            {/* Dot indicators on mobile */}
            {displayImages.length > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 md:hidden">
                {displayImages.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImageIndex(i)}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${activeImageIndex === i ? "bg-[#c4956a] w-4" : "bg-white/50"}`}
                  />
                ))}
              </div>
            )}
            <div className="absolute bottom-3 right-3 bg-[#2a1f14]/70 backdrop-blur-sm text-[#f5e6d3] text-[10px] px-2 py-1 hidden md:block">
              {activeImageIndex + 1} / {displayImages.length}
            </div>
            <div className="absolute top-3 left-3 w-5 h-5 border-t border-l border-[#c4956a]/30" />
            <div className="absolute bottom-3 left-3 w-5 h-5 border-b border-l border-[#c4956a]/30 hidden md:block" />
          </div>

          {/* Thumbnails - hidden on mobile, vertical rail on the left on desktop */}
          {displayImages.length > 1 && (
            <div className="hidden md:flex md:flex-col gap-2 md:w-20 md:flex-shrink-0 md:max-h-[560px] lg:max-h-[640px] overflow-y-auto no-scrollbar">
              {displayImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImageIndex(i)}
                  onMouseEnter={() => setActiveImageIndex(i)}
                  className={`relative h-20 w-20 flex-shrink-0 overflow-hidden border transition-all ${
                    activeImageIndex === i ? "border-[#c4956a] ring-1 ring-[#c4956a]/30 scale-105" : "border-border opacity-60 hover:opacity-100"
                  }`}
                >
                  {img.match(/\.(mp4|webm|mov)$/i) ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-muted">
                      <span className="text-[10px] text-[#c4956a] font-bold">▶</span>
                    </div>
                  ) : (
                    <Image src={img} alt="" fill className="object-cover" sizes="80px" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-5 md:sticky md:top-20 md:self-start">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#c4956a] font-medium">{categoryDef?.name ?? product.category}</p>
            <h1 className="text-xl md:text-2xl font-medium mt-1 tracking-tight text-foreground">{product.name}</h1>
            {reviews.length > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <div className="flex">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className={`h-3.5 w-3.5 ${i < Math.round(avgRating) ? "fill-[#c4956a] text-[#c4956a]" : "text-muted-foreground/20"}`} />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">({reviews.length} reviews)</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <p className="text-2xl font-semibold tracking-tight text-foreground">₹{price.toLocaleString()}</p>
            {product.comparePrice && product.comparePrice > price && (
              <>
                <p className="text-lg text-muted-foreground line-through">₹{product.comparePrice.toLocaleString()}</p>
                <span className="text-xs px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
                  {Math.round(((product.comparePrice - price) / product.comparePrice) * 100)}% OFF
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>

          {/* Color Selection */}
          {(colors.length > 0 || siblingColors.length > 0) && (
            <div>
              <p className="text-xs font-medium mb-2.5 text-foreground">
                Color: <span className="text-[#c4956a] font-normal">{selectedColor}</span>
              </p>
              <div className="flex gap-2.5 flex-wrap">
                {/* Current product's colors */}
                {colors.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => handleColorChange(color.name)}
                    className={`h-9 w-9 rounded-full transition-all relative ${
                      selectedColor === color.name ? "ring-2 ring-[#c4956a] ring-offset-2 ring-offset-background scale-110" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  >
                    {(color.hex === "#FFFFFF" || color.hex === "#F5E6D3" || color.hex === "#f5e6d3" || color.hex === "#F5F3EE") && (
                      <span className="absolute inset-0 rounded-full border border-border" />
                    )}
                  </button>
                ))}
                {/* Sibling product colors (navigate to other product) */}
                {siblingColors.map((sib) => (
                  <Link
                    key={sib.slug}
                    href={`/product/${sib.slug}?color=${encodeURIComponent(sib.name)}&size=${selectedSize}`}
                    className="h-9 w-9 rounded-full transition-all relative hover:scale-105 border-2 border-border hover:border-[#c4956a]/50"
                    style={{ backgroundColor: sib.hex }}
                    title={sib.name}
                  >
                    {(sib.hex === "#FFFFFF" || sib.hex === "#F5F3EE") && (
                      <span className="absolute inset-0 rounded-full border border-border" />
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Size Selection */}
          {sizes.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-medium text-foreground">
                  Size: <span className="text-muted-foreground font-normal">{selectedSize}</span>
                </p>
                <button onClick={() => setSizeGuideOpen(true)} className="text-[10px] text-[#c4956a] underline underline-offset-2">Size Guide</button>
              </div>
              <div className="flex gap-2 flex-wrap">
                {sizes.map((size) => {
                  const variant = variants.find((v) => v.size === size && v.color.name === selectedColor)
                  const stock = variant?.stock || 0
                  const available = stock > 0
                  const lowStock = available && stock <= 5
                  return (
                    <button
                      key={size}
                      onClick={() => available && setSelectedSize(size)}
                      disabled={!available}
                      title={!available ? "Out of stock" : lowStock ? `Only ${stock} left` : undefined}
                      className={`relative h-10 min-w-[3rem] px-3 border text-xs font-medium transition-all ${
                        selectedSize === size
                          ? "border-[#c4956a] bg-[#c4956a] text-white"
                          : available
                          ? "border-border text-foreground hover:border-[#c4956a]/50"
                          : "border-border/30 text-muted-foreground/30 cursor-not-allowed line-through"
                      }`}
                    >
                      {size}
                      {lowStock && (
                        <span className="absolute -top-1.5 -right-1.5 h-2 w-2 rounded-full bg-amber-500" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Stock */}
          {selectedVariant && (
            <p className={`text-xs font-medium ${inStock ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
              {inStock ? (selectedVariant.stock <= 5 ? `Only ${selectedVariant.stock} left — selling fast` : "✓ In Stock") : "Out of Stock"}
            </p>
          )}

          {/* Add to Cart — kept directly under size/stock so purchase is one screen, no scrolling past upsells */}
          <div ref={addToBagRef} className="flex gap-3 pt-2">
            <button
              disabled={!inStock || added}
              onClick={handleAddToCart}
              className={`flex-1 h-12 flex items-center justify-center gap-2 text-xs font-medium tracking-wider uppercase transition-all ${
                added
                  ? "bg-emerald-600 text-white"
                  : "bg-[#2a1f14] dark:bg-[#c4956a] text-[#f5e6d3] dark:text-[#2a1f14] hover:opacity-90"
              } disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              {added ? <><Check className="h-4 w-4" /> Added to Bag</> : <><ShoppingCart className="h-4 w-4" /> Add to Bag</>}
            </button>
            <button
              onClick={() => toggleWishlist(product._id)}
              className={`h-12 w-12 border flex items-center justify-center transition-colors ${
                wishlistItems.includes(product._id)
                  ? "border-red-500/50 bg-red-500/5"
                  : "border-border hover:border-[#c4956a]/50"
              }`}
            >
              <Heart className={`h-4 w-4 ${
                wishlistItems.includes(product._id)
                  ? "fill-red-500 text-red-500"
                  : "text-foreground/70"
              }`} />
            </button>
          </div>

          {/* WhatsApp Styling Help */}
          <div className="flex gap-2">
            <a
              href="https://wa.me/919252891189?text=Hi! I need styling help with the product"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-500/10 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Help
            </a>
          </div>

          {/* Delivery promise — dates computed on the client so server and browser agree */}
          {deliveryWindow && (
            <div className="flex items-start gap-2 px-3 py-2.5 border border-border bg-card/50 text-xs">
              <Truck className="h-4 w-4 text-[#c4956a] flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="text-foreground">Get it by <span className="font-semibold">{deliveryWindow}</span></p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Ships from Jodhpur · {price >= FREE_SHIPPING_THRESHOLD ? "Free shipping" : `₹${SHIPPING_FEE} shipping (free above ₹${FREE_SHIPPING_THRESHOLD.toLocaleString()})`} · COD available
                </p>
              </div>
            </div>
          )}

          {/* Trust Badges */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
            <div className="text-center">
              <Truck className="h-4 w-4 mx-auto text-[#c4956a]" strokeWidth={1.5} />
              <p className="text-[10px] text-foreground mt-1.5 font-medium">Free Shipping</p>
              <p className="text-[9px] text-muted-foreground">Above ₹1,599</p>
            </div>
            <div className="text-center">
              <RotateCcw className="h-4 w-4 mx-auto text-[#c4956a]" strokeWidth={1.5} />
              <p className="text-[10px] text-foreground mt-1.5 font-medium">Easy Returns</p>
              <p className="text-[9px] text-muted-foreground">7 days · Original condition</p>
            </div>
            <div className="text-center">
              <Shield className="h-4 w-4 mx-auto text-[#c4956a]" strokeWidth={1.5} />
              <p className="text-[10px] text-foreground mt-1.5 font-medium">Secure Payment</p>
              <p className="text-[9px] text-muted-foreground">SSL Encrypted</p>
            </div>
          </div>

          {/* Product Details */}
          <details className="border-t border-border pt-4 group">
            <summary className="text-xs font-medium cursor-pointer flex items-center justify-between text-foreground">
              Product Details
              <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
            </summary>
            <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
              <p>Fabric: {fabricLabel(selectedVariant?.fabric, categoryDef?.defaultFabric)}</p>
              <p>Fit: <span className="capitalize">{selectedVariant?.fit || "Regular"}</span></p>
              <p>SKU: {selectedVariant?.sku || "—"}</p>
              <p>Care: {categoryDef?.care ?? "Machine wash cold, tumble dry low"}</p>
              <p>Made in India — Jodhpur, Rajasthan</p>
            </div>
          </details>

          {/* Fabric Story */}
          <details className="border-t border-border pt-4 group">
            <summary className="text-xs font-medium cursor-pointer flex items-center justify-between text-foreground">
              Fabric Story
              <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
            </summary>
            <div className="mt-3 text-xs text-muted-foreground leading-relaxed">
              <p>{categoryDef?.fabricStory ?? "Each VCHUKI piece is handcrafted in Jodhpur and passes 47 quality checks before it reaches you."}</p>
            </div>
          </details>

          {/* Upsells sit below the product facts so they don't crowd the buy decision */}
          <ComboOfferWidget category={product.category} productName={product.name} />
          <StealDeals currentProductId={product._id} currentCategory={product.category} />
        </div>
      </div>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="mt-16 md:mt-24 border-t border-border pt-10">
          <h2 className="text-lg font-medium mb-6 text-foreground">Customer Reviews ({reviews.length})</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {reviews.map((review: any) => (
              <div key={review._id} className="p-4 border border-border hover:border-[#c4956a]/20 transition-colors">
                <div className="flex items-center gap-2">
                  <div className="flex">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`h-3 w-3 ${i < review.rating ? "fill-[#c4956a] text-[#c4956a]" : "text-muted-foreground/20"}`} />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-foreground">{review.user?.name || "Customer"}</span>
                  {review.verifiedPurchase && (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5">Verified</span>
                  )}
                </div>
                {review.comment && <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{review.comment}</p>}
                {/* Review Images */}
                {review.images && review.images.length > 0 && (
                  <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
                    {review.images.map((img: string, i: number) => (
                      <div key={i} className="relative w-16 h-16 flex-shrink-0 border border-border overflow-hidden">
                        <Image src={img} alt={`Review photo ${i + 1}`} fill className="object-cover" sizes="64px" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky CTA */}
      <div className="fixed bottom-14 left-0 right-0 z-40 md:hidden bg-background/98 backdrop-blur-md border-t border-border p-3">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">₹{price.toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">{selectedSize} / {selectedColor}</p>
          </div>
          <button
            disabled={!inStock || added}
            onClick={handleAddToCart}
            className={`px-6 py-3 text-xs font-medium tracking-wider uppercase disabled:opacity-40 transition-all ${
              added ? "bg-emerald-600 text-white" : "bg-[#2a1f14] dark:bg-[#c4956a] text-[#f5e6d3] dark:text-[#2a1f14]"
            }`}
          >
            {added ? "Added ✓" : "Add to Bag"}
          </button>
        </div>
      </div>

      {/* Desktop Sticky CTA — appears once the primary add-to-bag button scrolls out of view */}
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="hidden md:flex fixed top-0 inset-x-0 z-40 bg-background/98 backdrop-blur-md border-b border-border"
          >
            <div className="container flex items-center gap-4 py-3">
              <div className="relative h-12 w-12 flex-shrink-0 border border-border overflow-hidden">
                <Image src={displayImages[0]} alt={product.name} fill className="object-cover" sizes="48px" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{product.name}</p>
                <p className="text-xs text-muted-foreground">₹{price.toLocaleString()} · {selectedSize} / {selectedColor}</p>
              </div>
              <button
                disabled={!inStock || added}
                onClick={handleAddToCart}
                className={`px-6 py-2.5 text-xs font-medium tracking-wider uppercase disabled:opacity-40 transition-all flex items-center gap-2 ${
                  added ? "bg-emerald-600 text-white" : "bg-[#2a1f14] dark:bg-[#c4956a] text-[#f5e6d3] dark:text-[#2a1f14] hover:opacity-90"
                }`}
              >
                {added ? <><Check className="h-3.5 w-3.5" /> Added</> : <><ShoppingCart className="h-3.5 w-3.5" /> Add to Bag</>}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Size Guide Modal */}
      <SizeGuide isOpen={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} category={product.category} />
    </div>
  )
}
