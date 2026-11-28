"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ProductTile } from "@/components/storefront/ProductTile"
import { launchedCategorySlugs } from "@/lib/categories"

interface Variant {
  _id: string
  color: { name: string; hex: string }
  size: string
  stock: number
  sku: string
  images: string[]
  priceAdjustment: number
}

interface RecommendedProduct {
  _id: string
  name: string
  slug: string
  basePrice: number
  comparePrice: number
  images: string[]
  category: string
  variants: Variant[]
}

interface Props {
  currentProductId: string
  currentCategory: string
}

export default function ProductRecommendations({ currentProductId, currentCategory }: Props) {
  const [products, setProducts] = useState<RecommendedProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchRecommendations() {
      try {
        // Fetch from other categories
        const allCategories = launchedCategorySlugs()
        const otherCategories = allCategories.filter((c) => c !== currentCategory)

        const results: RecommendedProduct[] = []

        for (const cat of otherCategories) {
          const res = await fetch(`/api/products?category=${cat}&limit=3`)
          if (!res.ok) continue
          const data = await res.json()

          for (const product of data.products || []) {
            if (product._id === currentProductId) continue
            const varRes = await fetch(`/api/products/${product._id}/variants`)
            if (!varRes.ok) continue
            const varData = await varRes.json()
            const variants = (varData.variants || []).filter((v: any) => v.stock > 0)
            if (variants.length > 0) {
              results.push({ ...product, variants })
            }
          }
        }

        setProducts(results.slice(0, 8))
      } catch {
        // silent fail
      }
      setLoading(false)
    }

    fetchRecommendations()
  }, [currentProductId, currentCategory])

  if (loading) {
    return (
      <section className="container py-12 md:py-16 border-t border-border mt-12">
        <div className="h-6 w-48 bg-muted animate-pulse mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-muted animate-pulse" />
          ))}
        </div>
      </section>
    )
  }

  if (products.length === 0) return null

  return (
    <section className="mt-12 border-t border-[#E5E5EB] py-10 md:py-14">
      <div className="container mb-5 flex items-end gap-4">
        <div className="flex-1">
          <p className="mb-1.5 text-[11.5px] font-medium tracking-[0.3em] text-[#6B6C80]">COMPLETE YOUR LOOK</p>
          <h2 className="text-[21px] font-normal uppercase tracking-[0.05em] text-[#16161D] md:text-[26px]">You may also like</h2>
        </div>
        <Link href="/shop" className="text-sm font-medium text-[#16161D] underline underline-offset-4 hover:text-[#262C66]">
          View all
        </Link>
      </div>
      <div className="container grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-4">
        {products.map((product) => {
          const firstVariant = product.variants?.[0]
          const images = [...(product.images || []), ...product.variants.flatMap((v) => v.images || [])].filter(Boolean)
          return (
            <ProductTile
              key={product._id}
              product={{
                _id: product._id,
                name: product.name,
                slug: product.slug,
                basePrice: product.basePrice + (firstVariant?.priceAdjustment || 0),
                comparePrice: product.comparePrice || undefined,
                images: [...new Set(images)],
                category: product.category,
              }}
            />
          )
        })}
      </div>
    </section>
  )
}
