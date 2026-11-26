import type { ReactNode } from "react"
import { CATEGORIES as ALL_CATEGORIES, getCategory, getGroup } from "@/lib/categories"
import connectDB from "@/lib/mongodb"
import Product from "@/models/Product"
import ComboOffer from "@/models/ComboOffer"
import Review from "@/models/Review"
import "@/models/User"
import { FREE_SHIPPING_THRESHOLD } from "@/lib/constants"
import { getStorefront, linkHref, publicStorefront, type SectionKey } from "@/lib/storefront"
import { CardStack, DealStrip, HeroCarousel, PagedProducts, TabbedGrid, type HeroSlide } from "@/components/storefront/interactive"
import { CategoryGrid, CategoryRail, Editorial, MoodMosaic, Reviews, SectionHead, ServiceBand, VipBlock } from "@/components/storefront/sections"
import type { SfOffer, SfProduct, SfReview, SfTile } from "@/components/storefront/types"

// The page is rebuilt at most once a minute; saving in Admin → Storefront also refreshes it straight away.
export const revalidate = 60

const LAUNCHED = ALL_CATEGORIES.filter((c) => c.launched)

/** Short tile/tab label; when two categories share one ("Half Sleeve"), prefix the group ("Kurta Half Sleeve"). */
function shortLabel(slug: string) {
  const c = getCategory(slug)
  if (!c) return slug
  const short = c.shortName || c.name
  const dup = ALL_CATEGORIES.some((o) => o.slug !== c.slug && o.launched && (o.shortName || o.name) === short)
  return dup ? `${(getGroup(c.group)?.label || "").replace(/s$/, "")} ${short}`.trim() : short
}

const AUTO_COPY: Record<string, { kicker: string; title: string; subtitle: string }> = {
  "linen-full-sleeve": { kicker: "NEW SEASON", title: "LINEN\nFULL SLEEVE", subtitle: "Breathable cotton-linen · Made in Jodhpur" },
  "linen-half-sleeve": { kicker: "SUMMER READY", title: "HALF\nSLEEVE", subtitle: "Light, airy, cut for Indian summers" },
  "kurta-full-sleeve": { kicker: "THE FESTIVE EDIT", title: "SHORT\nKURTAS", subtitle: "Festive, quietly" },
  "kurta-half-sleeve": { kicker: "EVERYDAY ETHNIC", title: "KURTA\nHALF SLEEVE", subtitle: "Ethnic ease for every day" },
}

const toProduct = (p: any): SfProduct => ({
  _id: String(p._id),
  name: p.name,
  slug: p.slug,
  basePrice: p.basePrice,
  comparePrice: p.comparePrice || undefined,
  images: (p.images || []).filter(Boolean),
  category: p.category,
  isFeatured: !!p.isFeatured,
  rating: p.rating || 0,
  reviewCount: p.reviewCount || 0,
})

async function getData() {
  await connectDB()
  const now = new Date()
  const [featured, latest, offers, reviews, storefront] = await Promise.all([
    Product.find({ isActive: true, isFeatured: true, "images.0": { $exists: true } }).sort({ createdAt: -1 }).limit(12).lean(),
    Product.find({ isActive: true, "images.0": { $exists: true } }).sort({ createdAt: -1 }).limit(16).lean(),
    ComboOffer.find({ isActive: true, validFrom: { $lte: now }, validTo: { $gt: now } }).sort({ validTo: 1 }).limit(1).lean(),
    Review.find({ status: "approved", rating: { $gte: 4 } })
      .sort({ featured: -1, createdAt: -1 })
      .limit(8)
      .populate("user", "name")
      .populate("product", "name slug category")
      .lean(),
    getStorefront(),
  ])
  const seen = new Set<string>()
  const all = [...featured, ...latest].map(toProduct).filter((p) => (seen.has(p._id) ? false : (seen.add(p._id), true)))
  const o = offers[0] as any
  return {
    sf: publicStorefront(storefront, now),
    featured: featured.map(toProduct),
    latest: latest.map(toProduct),
    all,
    offer: o ? ({ _id: String(o._id), title: o.title, discount: o.discount, validTo: new Date(o.validTo).toISOString(), dealHeadline: o.dealHeadline || "" } as SfOffer) : null,
    reviews: (reviews as any[])
      .filter((r) => r.product)
      .map(
        (r): SfReview => ({
          _id: String(r._id),
          rating: r.rating,
          comment: r.comment,
          images: r.images || [],
          verifiedPurchase: !!r.verifiedPurchase,
          // First name only in a public rail
          userName: String(r.user?.name || "VCHUKI customer").trim().split(/\s+/)[0],
          product: { name: r.product.name, slug: r.product.slug, category: r.product.category },
        }),
      ),
  }
}

export default async function HomePage() {
  const { sf, featured, latest, all, offer, reviews } = await getData()
  const coverFor = (slug: string) => all.find((p) => p.category === slug)?.images[0]
  const title = (key: SectionKey, fallback: string) => sf.sections.find((s) => s.key === key)?.title || fallback

  const tiles: SfTile[] = sf.categoryTiles.length
    ? sf.categoryTiles.map((t) => ({ slug: t.slug, label: t.label || shortLabel(t.slug), image: t.image || coverFor(t.slug) }))
    : LAUNCHED.map((c) => ({ slug: c.slug, label: shortLabel(c.slug), image: coverFor(c.slug) })).filter((t) => t.image)

  const slides: HeroSlide[] = sf.heroBanners.length
    ? sf.heroBanners.map((b) => ({ key: b.id, image: b.image, kicker: b.kicker, title: b.title, subtitle: b.subtitle, cta: b.ctaLabel || "SHOP NOW", href: linkHref(b) }))
    : [
        {
          key: "brand",
          image: all[0]?.images[0],
          kicker: "INDIA'S LINEN, FROM JODHPUR",
          title: "LINEN THAT\nBREATHES",
          subtitle: `Shirts & short kurtas · Free shipping above ₹${FREE_SHIPPING_THRESHOLD.toLocaleString("en-IN")}`,
          cta: "SHOP NOW",
          href: "/shop",
        },
        ...LAUNCHED.flatMap((c) => {
          const p = all.find((x) => x.category === c.slug)
          const copy = AUTO_COPY[c.slug]
          return p && copy ? [{ key: c.slug, image: p.images[1] || p.images[0], cta: "SHOP NOW", href: `/shop/${c.slug}`, ...copy }] : []
        }),
      ]

  const tabs = [{ slug: "", label: "ALL" }, ...LAUNCHED.filter((c) => all.some((p) => p.category === c.slug)).map((c) => ({ slug: c.slug, label: shortLabel(c.slug).toUpperCase() }))]

  // Same keys as Admin → Storefront → Home sections. "continue" is app-only (it needs the phone's history).
  const blocks: Record<string, ReactNode> = {
    categoryRail: <CategoryRail tiles={tiles} dealHref={offer ? "/shop" : undefined} />,
    hero: slides.length ? <HeroCarousel slides={slides} /> : null,
    dealStrip: offer ? <DealStrip offer={offer} href="/shop" /> : null,
    mood: <MoodMosaic products={all} title={title("mood", "Match the mood")} />,
    categoryGrid: <CategoryGrid tiles={tiles} title={title("categoryGrid", "Shop by category")} bestsellerCover={featured[0]?.images[0]} newCover={latest[0]?.images[0]} />,
    service: <ServiceBand threshold={FREE_SHIPPING_THRESHOLD} />,
    newArrivals: latest.length ? (
      <section className="mt-10 overflow-hidden">
        <SectionHead title={title("newArrivals", "New arrivals")} href="/shop?tag=new-launch" />
        <CardStack products={latest} />
      </section>
    ) : null,
    mostBought: (featured.length || latest.length) ? (
      <section className="mt-8">
        <SectionHead title={title("mostBought", "Most bought")} href="/shop?tag=bestseller" />
        <PagedProducts products={featured.length ? featured : latest} />
      </section>
    ) : null,
    editorial: (
      <Editorial
        image={sf.editorial.image || featured[1]?.images[0] || latest[1]?.images[0]}
        kicker={sf.editorial.kicker}
        title={sf.editorial.title}
        body={sf.editorial.body}
        cta={sf.editorial.ctaLabel}
        href={linkHref(sf.editorial)}
        threshold={FREE_SHIPPING_THRESHOLD}
      />
    ),
    reviews: reviews.length ? <Reviews reviews={reviews} title={title("reviews", "Worn. Tested. Trusted.")} /> : null,
    tabbedGrid: all.length ? (
      <section className="mt-12">
        <TabbedGrid tabs={tabs} products={all} />
      </section>
    ) : null,
    vip: <VipBlock title={title("vip", "First look at every drop")} />,
  }

  return (
    <>
      {/* H1 for SEO — the visual headline lives in the banners */}
      <h1 className="sr-only">VCHUKI — Premium Menswear from Jodhpur: Cotton Linen Shirts, Short Kurtas, Hoodies &amp; Joggers</h1>
      <div className="pb-12">
        {sf.sections
          .filter((s) => s.visible && s.key in blocks)
          .map((s) => (
            <div key={s.key}>{blocks[s.key]}</div>
          ))}
      </div>
    </>
  )
}
