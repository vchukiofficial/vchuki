import { Metadata } from "next"
import { notFound } from "next/navigation"
import connectDB from "@/lib/mongodb"
import Product from "@/models/Product"
import ProductVariant from "@/models/ProductVariant"
import Link from "next/link"
import { Suspense } from "react"
import ProductFilters from "@/components/products/ProductFilters"
import { ShirtsVariantGrid } from "@/components/products/ShirtsVariantGrid"
import { redirect } from "next/navigation"
import {
  CATEGORY_ALIASES,
  GROUPS,
  categoriesInGroup,
  getCategory,
  getGroup,
  isGroupLaunched,
  type GroupSlug,
  type SeoCopy,
} from "@/lib/categories"

type ListingTarget =
  | { kind: "category"; slug: string; seo: SeoCopy; groupLabel: string; groupSlug: GroupSlug; categorySlugs: string[]; launched: boolean }
  | { kind: "group"; slug: GroupSlug; seo: SeoCopy; groupLabel: string; groupSlug: GroupSlug; categorySlugs: string[]; launched: boolean }

function resolveTarget(slug: string): ListingTarget | null {
  const cat = getCategory(slug)
  if (cat) {
    const group = getGroup(cat.group)!
    return { kind: "category", slug, seo: cat.seo, groupLabel: group.label, groupSlug: group.slug, categorySlugs: [cat.slug], launched: cat.launched }
  }
  const group = getGroup(slug)
  if (group) {
    return {
      kind: "group",
      slug: group.slug,
      seo: group.seo,
      groupLabel: group.label,
      groupSlug: group.slug,
      categorySlugs: categoriesInGroup(group.slug).map((c) => c.slug),
      launched: isGroupLaunched(group.slug),
    }
  }
  return null
}

interface Props {
  params: { category: string }
  searchParams: { sort?: string; price?: string; tag?: string; size?: string }
}

export const revalidate = 0

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const target = resolveTarget(params.category)
  if (!target) return { title: "Not Found" }
  return {
    title: target.seo.title,
    description: target.seo.description,
    alternates: { canonical: `https://vchuki.com/shop/${target.slug}` },
    // Don't let Google index an empty "coming soon" page
    robots: target.launched ? undefined : { index: false, follow: true },
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const alias = CATEGORY_ALIASES[params.category]
  if (alias) redirect(`/shop/${alias}`)

  const target = resolveTarget(params.category)
  if (!target) notFound()
  const meta = target.seo

  await connectDB()

  // Handle aggregate categories
  const query: Record<string, any> = { isActive: true }
  query.category = { $in: target.categorySlugs }

  if (searchParams.tag) {
    query.tags = { $in: [searchParams.tag] }
  }
  if (searchParams.price) {
    const [min, max] = searchParams.price.split("-").map(Number)
    query.basePrice = { $gte: min, $lte: max }
  }

  let sort: Record<string, any> = { createdAt: -1 }
  switch (searchParams.sort) {
    case "price-asc": sort = { basePrice: 1 }; break
    case "price-desc": sort = { basePrice: -1 }; break
    case "rating": sort = { rating: -1 }; break
  }

  let products = await Product.find(query).sort(sort).lean()

  // Fallback: if tag filter returns 0, show all products in category
  if (products.length === 0 && searchParams.tag) {
    const fallbackQuery: Record<string, any> = { isActive: true }
    fallbackQuery.category = { $in: target.categorySlugs }
    if (searchParams.price) {
      const [min, max] = searchParams.price.split("-").map(Number)
      fallbackQuery.basePrice = { $gte: min, $lte: max }
    }
    products = await Product.find(fallbackQuery).sort(sort).lean()
  }

  // FIX #9: Batch fetch all variants in ONE query (eliminates N+1)
  const productIds = products.map((p: any) => p._id)
  const allVariants = await ProductVariant.find({ product: { $in: productIds }, stock: { $gt: 0 } }).lean()

  const variantsByProduct = new Map<string, any[]>()
  for (const v of allVariants) {
    const pid = (v as any).product.toString()
    if (!variantsByProduct.has(pid)) variantsByProduct.set(pid, [])
    variantsByProduct.get(pid)!.push(v)
  }

  // Expand into variant cards
  const variantCards: any[] = []
  for (const product of products) {
    const p = product as any
    const variants = variantsByProduct.get(p._id.toString()) || []

    if (variants.length === 0) {
      variantCards.push({ ...p, _id: p._id.toString() })
      continue
    }

    const colorMap = new Map<string, any>()
    for (const v of variants) {
      const vAny = v as any
      const colorName = vAny.color?.name || "Default"
      if (!colorMap.has(colorName)) {
        colorMap.set(colorName, {
          ...p,
          _id: `${p._id}-${colorName}`,
          productId: p._id.toString(),
          comparePrice: p.comparePrice || 0,
          variantColor: vAny.color,
          variantImage: p.images?.[0] || vAny.images?.[0],
          variantImageSecondary: vAny.images?.[1] || p.images?.[1],
          variantPrice: p.basePrice + (vAny.priceAdjustment || 0),
          variantSku: vAny.sku,
          variantId: vAny._id?.toString(),
          variantStock: vAny.stock,
          availableSizes: [{ size: vAny.size, stock: vAny.stock }],
        })
      } else {
        const existing = colorMap.get(colorName)
        if (!existing.availableSizes.some((s: any) => s.size === vAny.size)) {
          existing.availableSizes.push({ size: vAny.size, stock: vAny.stock })
        }
      }
    }

    if (searchParams.size) {
      for (const [, card] of colorMap) {
        if (card.availableSizes.some((s: any) => s.size === searchParams.size)) {
          variantCards.push({ ...card, availableSizes: card.availableSizes.filter((s: any) => s.size === searchParams.size) })
        }
      }
    } else {
      variantCards.push(...colorMap.values())
    }
  }

  // Shuffle variant cards for fresh display
  const seed = new Date().toDateString().split("").reduce((a, c) => a + c.charCodeAt(0), 0)
  for (let i = variantCards.length - 1; i > 0; i--) {
    const j = (seed * (i + 1) * 7919) % (i + 1)
    ;[variantCards[i], variantCards[j]] = [variantCards[j], variantCards[i]]
  }

  const serialized = JSON.parse(JSON.stringify(variantCards))

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://vchuki.com" },
      { "@type": "ListItem", position: 2, name: "Shop", item: "https://vchuki.com/shop" },
      { "@type": "ListItem", position: 3, name: meta.h1, item: `https://vchuki.com/shop/${target.slug}` },
    ],
  }

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: meta.h1,
    description: meta.description,
    url: `https://vchuki.com/shop/${target.slug}`,
    isPartOf: { "@type": "WebSite", name: "VCHUKI", url: "https://vchuki.com" },
    breadcrumb: breadcrumbSchema,
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }} />
    <div className="container py-4 md:py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-muted-foreground mb-4">
        <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
        <span className="mx-1.5 text-border">/</span>
        <Link href="/shop" className="hover:text-foreground transition-colors">Shop</Link>
        <span className="mx-1.5 text-border">/</span>
        {target.kind === "category" && (
          <>
            <Link href={`/shop/${target.groupSlug}`} className="hover:text-foreground transition-colors">{target.groupLabel}</Link>
            <span className="mx-1.5 text-border">/</span>
          </>
        )}
        <span className="text-foreground">{meta.h1}</span>
      </nav>

      {/* Header */}
      <div className="mb-5">
        <h1 className="text-[22px] md:text-[28px] font-normal uppercase tracking-[0.05em] text-[#16161D]">{meta.h1}</h1>
        <p className="text-xs text-muted-foreground mt-1">{serialized.length} variants available · Free shipping above ₹1,599</p>
      </div>

      {/* Pills: All · categories in this group · other groups */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-5 pb-1">
        {(() => {
          const filterParams = new URLSearchParams()
          if (searchParams.sort) filterParams.set("sort", searchParams.sort)
          if (searchParams.price) filterParams.set("price", searchParams.price)
          if (searchParams.size) filterParams.set("size", searchParams.size)
          const qs = filterParams.toString() ? `?${filterParams.toString()}` : ""
          const pillClass = (active: boolean) =>
            `px-4 py-2 text-[10px] uppercase tracking-wider font-medium border whitespace-nowrap transition-colors ${
              active ? "border-[#262C66] bg-[#262C66]/10 text-[#262C66]" : "border-border text-muted-foreground hover:border-[#262C66]/40 hover:text-foreground"
            }`
          const siblings = categoriesInGroup(target.groupSlug)
          const otherGroups = GROUPS.filter((g) => g.slug !== target.groupSlug)
          return (
            <>
              {siblings.length > 1 && (
                <Link href={`/shop/${target.groupSlug}${qs}`} className={pillClass(target.kind === "group")}>
                  All {target.groupLabel}
                </Link>
              )}
              {siblings.map((cat) => (
                <Link key={cat.slug} href={`/shop/${cat.slug}${qs}`} className={pillClass(target.slug === cat.slug)}>
                  {cat.shortName}
                </Link>
              ))}
              <span className="w-px bg-border mx-1 flex-shrink-0" aria-hidden />
              {otherGroups.map((g) => (
                <Link key={g.slug} href={`/shop/${g.slug}${qs}`} className={pillClass(false)}>
                  {g.label}
                  {g.isNew && <span className="ml-1.5 text-[8px] text-[#262C66]">New</span>}
                </Link>
              ))}
            </>
          )
        })()}
      </div>

      {/* Filters + Products Grid (bottom padding clears the mobile Sort | Filter bar) */}
      <div className="flex gap-0 pb-12 md:pb-0">
        <Suspense fallback={null}>
          <ProductFilters />
        </Suspense>

        <div className="flex-1 md:pl-6">
          {/* Products Grid */}
          <ShirtsVariantGrid products={serialized} />

          {serialized.length === 0 && !target.launched && (
            <div className="text-center py-16 px-6 border border-[#262C66]/30 bg-[#262C66]/5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#262C66] font-medium">Dropping soon</p>
              <p className="text-base text-foreground mt-2">{meta.h1} are on their way.</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">Follow @vchukiofficial on Instagram for the first look. Meanwhile, explore what&apos;s in stock.</p>
              <Link href="/shop" className="text-xs text-[#262C66] mt-4 inline-block hover:underline">Shop the collection →</Link>
            </div>
          )}

          {serialized.length === 0 && target.launched && (
            <div className="text-center py-16 border border-border">
              <p className="text-muted-foreground text-sm">No products match your filters.</p>
              <Link href={`/shop/${target.slug}`} className="text-xs text-[#262C66] mt-2 inline-block hover:underline">Clear filters →</Link>
            </div>
          )}
        </div>
      </div>

      {/* SEO */}
      <section className="mt-12 text-sm text-muted-foreground max-w-2xl">
        <h2 className="text-base font-medium text-foreground mb-2">{meta.h1} at VCHUKI</h2>
        <p>{meta.content}</p>
      </section>
    </div>
    </>
  )
}
