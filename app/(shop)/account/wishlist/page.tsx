"use client"

import { useWishlistStore } from "@/store/wishlistStore"
import { useEffect, useState } from "react"
import Link from "next/link"
import { ProductTile } from "@/components/storefront/ProductTile"
import { Heart, ShoppingCart, Trash2 } from "lucide-react"
import { useCartStore } from "@/store/cartStore"

interface WishlistProduct {
  _id: string
  name: string
  slug: string
  basePrice: number
  comparePrice?: number
  images: string[]
  category: string
}

export default function WishlistPage() {
  const { items: wishlistIds, load, toggle } = useWishlistStore()
  const addItem = useCartStore((s) => s.addItem)
  const [products, setProducts] = useState<WishlistProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (wishlistIds.length > 0) {
      fetch(`/api/products?ids=${wishlistIds.join(",")}&limit=50`)
        .then((r) => r.json())
        .then((data) => { setProducts(data.products || []); setLoading(false) })
        .catch(() => setLoading(false))
    } else {
      setProducts([])
      setLoading(false)
    }
  }, [wishlistIds])

  function handleRemove(productId: string) {
    toggle(productId)
  }

  function handleAddToCart(product: WishlistProduct) {
    addItem({
      _id: product._id,
      name: product.name,
      slug: product.slug,
      images: product.images,
      price: product.basePrice,
      quantity: 1,
      sku: `${product.slug}-default`,
      variantId: product._id,
      size: "M",
      color: "Default",
    })
  }

  if (loading) return <div className="container py-20 text-center text-sm text-muted-foreground animate-pulse">Loading wishlist...</div>

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] md:text-[28px] font-normal uppercase tracking-[0.05em] text-[#16161D]">Saved</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{wishlistIds.length} items saved</p>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-16 border border-border">
          <Heart className="h-8 w-8 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground mb-4">Your wishlist is empty</p>
          <Link href="/shop" className="inline-block px-6 py-2.5 border border-[#262C66] text-[#262C66] text-xs font-medium uppercase tracking-wider hover:bg-[#262C66]/5 transition-colors">
            Browse Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {products.map((product) => (
            <div key={product._id} className="flex flex-col">
              <ProductTile
                product={{
                  _id: product._id,
                  name: product.name,
                  slug: product.slug,
                  basePrice: product.basePrice,
                  comparePrice: product.comparePrice || undefined,
                  images: product.images || [],
                  category: (product as any).category || "",
                }}
              />
              <div className="flex border-x border-b border-[#E5E5EB] bg-white">
                <button
                  onClick={() => handleAddToCart(product)}
                  className="flex flex-1 items-center justify-center gap-1.5 bg-[#262C66] py-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-white hover:opacity-90"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Add to bag
                </button>
                <button
                  onClick={() => handleRemove(product._id)}
                  aria-label="Remove from saved"
                  className="flex w-11 items-center justify-center text-[#6B6C80] hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
