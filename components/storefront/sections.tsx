import Image from "next/image"
import Link from "next/link"
import { ChevronDown, Hand, RotateCcw, Shirt, Star, Truck, Wallet, Wind } from "lucide-react"
import { getCategory } from "@/lib/categories"
import { NewsletterSignup } from "@/components/marketing/NewsletterSignup"
import { MosaicPager } from "./interactive"
import { rupee, type SfProduct, type SfReview, type SfTile } from "./types"

/** Uppercase, tracked section head with an underlined "View all" — same as the app. */
export function SectionHead({ title, href, action = "View all", eyebrow, center }: { title: string; href?: string; action?: string; eyebrow?: string; center?: boolean }) {
  return (
    <div className={`container mb-5 flex items-end gap-4 ${center ? "flex-col items-center text-center" : ""}`}>
      <div className={center ? "" : "flex-1"}>
        {eyebrow && <p className="mb-1.5 text-[11.5px] font-medium tracking-[0.3em] text-[#6B6C80]">{eyebrow}</p>}
        <h2 className={`text-[21px] font-normal uppercase tracking-[0.05em] text-[#16161D] md:text-[26px] ${center ? "normal-case tracking-[0.02em] md:text-3xl" : ""}`}>{title}</h2>
      </div>
      {href && (
        <Link href={href} className="text-sm font-medium text-[#16161D] underline underline-offset-4 hover:text-[#262C66]">
          {action}
        </Link>
      )}
    </div>
  )
}

/* ───────────── Category rail (top) ───────────── */

export function CategoryRail({ tiles, dealHref }: { tiles: SfTile[]; dealHref?: string }) {
  return (
    <nav aria-label="Categories" className="container flex gap-4 overflow-x-auto py-5 [scrollbar-width:none] md:justify-center md:gap-8 [&::-webkit-scrollbar]:hidden">
      {dealHref && (
        <Link href={dealHref} className="flex w-[82px] shrink-0 flex-col items-center md:w-24">
          <span className="flex h-[92px] w-[82px] flex-col items-center justify-center rounded-lg bg-[#04071C] md:h-[104px] md:w-24">
            <span className="text-[13px] font-bold tracking-wider text-[#3BE07B]">LIVE</span>
            <span className="text-lg font-bold tracking-wider text-white">DEAL</span>
          </span>
          <span className="mt-2 text-[14.5px] text-[#16161D]">Deals</span>
        </Link>
      )}
      {tiles.map((t) => (
        <Link key={t.slug} href={`/shop/${t.slug}`} className="group flex w-[82px] shrink-0 flex-col items-center md:w-24">
          <span className="relative h-[92px] w-[82px] overflow-hidden rounded-lg bg-[#F2F2F5] md:h-[104px] md:w-24">
            {t.image && <Image src={t.image} alt="" fill sizes="96px" className="object-cover transition-transform duration-500 group-hover:scale-105" />}
          </span>
          <span className="mt-2 line-clamp-2 max-w-full text-center text-[14px] leading-tight text-[#16161D]">{t.label}</span>
        </Link>
      ))}
    </nav>
  )
}

/* ───────────── Match the mood ───────────── */

const ZOOMS = [
  { s: 2.1, pos: "50% 18%" },
  { s: 1.8, pos: "30% 30%" },
  { s: 2.4, pos: "55% 85%" },
  { s: 1.9, pos: "15% 35%" },
  null,
  { s: 2.6, pos: "50% 60%" },
  { s: 2.2, pos: "80% 50%" },
  { s: 2.0, pos: "40% 95%" },
] as const

export function MoodMosaic({ products, title }: { products: SfProduct[]; title: string }) {
  const groups = new Map<string, SfProduct[]>()
  for (const p of products) if (p.images?.length) groups.set(p.category, [...(groups.get(p.category) || []), p])
  const pages = [...groups.entries()].map(([slug, ps]) => {
    const pool = [...new Set(ps.flatMap((p) => p.images))]
    const tiles = Array.from({ length: 8 }, (_, i) => pool[i % pool.length])
    const name = getCategory(slug)?.name || slug
    return {
      key: slug,
      node: (
        <div className="mx-auto grid max-w-3xl grid-cols-3">
          {ZOOMS.map((z, i) =>
            z ? (
              <Link key={i} href={`/shop/${slug}`} tabIndex={-1} aria-hidden className="relative aspect-square overflow-hidden bg-[#F2F2F5]">
                <Image src={tiles[i]} alt="" fill sizes="(max-width: 768px) 33vw, 256px" className="object-cover" style={{ transform: `scale(${z.s})`, objectPosition: z.pos }} />
              </Link>
            ) : (
              <Link key={i} href={`/shop/${slug}`} tabIndex={-1} aria-hidden className="relative aspect-square bg-white p-3">
                <span className="relative block h-full w-full">
                  <Image src={ps[0].images[0]} alt="" fill sizes="(max-width: 768px) 33vw, 256px" className="object-contain" />
                </span>
              </Link>
            ),
          )}
          <Link href={`/shop/${slug}`} className="flex aspect-square flex-col justify-center px-4 md:px-6">
            <span className="whitespace-pre-line text-[19px] leading-snug text-[#16161D] md:text-2xl">{name.replace(/^(Linen|Short Kurtas?) /, "$1\n")}</span>
            <span className="mt-2 text-[13.5px] font-medium text-[#16161D] underline underline-offset-4">View all</span>
          </Link>
        </div>
      ),
    }
  })
  if (!pages.length) return null
  return (
    <section className="mt-8">
      <SectionHead title={title} />
      <MosaicPager pages={pages} />
    </section>
  )
}

/* ───────────── Shop by category ───────────── */

export function CategoryGrid({ tiles, title, bestsellerCover, newCover }: { tiles: SfTile[]; title: string; bestsellerCover?: string; newCover?: string }) {
  const items = [
    ...tiles.map((t) => ({ key: t.slug, label: t.label, image: t.image, href: `/shop/${t.slug}` })),
    { key: "best", label: "Bestsellers", image: bestsellerCover, href: "/shop?tag=bestseller" },
    { key: "new", label: "New In", image: newCover, href: "/shop?tag=new-launch" },
  ]
  return (
    <section className="mt-6">
      <SectionHead title={title} />
      <div className="container grid grid-cols-3 gap-x-2 gap-y-6 md:grid-cols-6 md:gap-x-4">
        {items.map((it) => (
          <Link key={it.key} href={it.href} className="group text-center">
            <span className="relative block aspect-[1/1.05] overflow-hidden rounded-lg bg-[#F2F2F5]">
              {it.image && <Image src={it.image} alt="" fill sizes="(max-width: 768px) 33vw, 16vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />}
            </span>
            <span className="mt-2.5 block truncate text-[15px] text-[#16161D]">{it.label}</span>
          </Link>
        ))}
      </div>
      <div className="container">
        <Link href="/shop" className="mx-auto mt-8 flex h-[50px] max-w-[240px] items-center justify-center gap-2 border border-[#E5E5EB] text-[15px] font-medium tracking-wide text-[#16161D] hover:border-[#262C66]">
          Show All Categories <ChevronDown className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}

/* ───────────── Service band ───────────── */

export function ServiceBand({ threshold }: { threshold: number }) {
  const items = [
    { Icon: Wallet, label: "Cash on\nDelivery" },
    { Icon: Truck, label: `Free Shipping\nabove ${rupee(threshold)}` },
    { Icon: RotateCcw, label: "Easy\nReturns" },
  ]
  return (
    <div className="mt-7 bg-[#F2F2F5]">
      <div className="container grid grid-cols-3 py-5">
        {items.map(({ Icon, label }, i) => (
          <div key={i} className={`flex items-center justify-center gap-2.5 px-1 ${i ? "border-l border-[#D8D8DE]" : ""}`}>
            <Icon className="h-6 w-6 shrink-0 text-[#2E3047]" strokeWidth={1.3} />
            <span className="whitespace-pre-line text-[13px] leading-tight text-[#16161D] md:text-sm">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ───────────── Editorial banner ───────────── */

export function Editorial({ image, kicker, title, body, cta, href, threshold }: { image?: string; kicker: string; title: string; body: string; cta: string; href: string; threshold: number }) {
  const perks = [
    { Icon: Wind, label: "Breathable\nCotton-Linen" },
    { Icon: Hand, label: "Hand-finished\nin Jodhpur" },
    { Icon: Shirt, label: `Free shipping\nabove ${rupee(threshold)}` },
  ]
  return (
    <section className="mt-10">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-[#E9DFD2] md:aspect-[16/6]">
        {image && (
          <span className="absolute inset-y-0 left-0 right-[38%] md:right-[45%]">
            <Image src={image} alt="" fill sizes="(max-width: 768px) 62vw, 55vw" className="object-cover" />
          </span>
        )}
        <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(233,223,210,0)_38%,rgba(233,223,210,1)_62%)] md:bg-[linear-gradient(90deg,rgba(233,223,210,0)_45%,rgba(233,223,210,1)_62%)]" />
        <span className="absolute right-5 top-[20%] w-[40%] text-[#3B2C20] md:right-[10%] md:top-1/2 md:w-[28%] md:-translate-y-1/2">
          <span className="block text-[13px] font-medium tracking-[0.26em]">{kicker}</span>
          <span className="mt-1.5 block whitespace-pre-line font-condensed text-[58px] font-extrabold uppercase leading-[0.95] md:text-8xl">{title}</span>
          <span className="mt-3.5 block h-px w-[85%] bg-[#3B2C20]" />
          <span className="mt-3 block whitespace-pre-line text-[14.5px] leading-relaxed text-[#4A3A2E] md:text-lg">{body}</span>
          <span className="mt-4 block text-base font-medium underline underline-offset-4">{cta}</span>
        </span>
      </Link>
      <div className="bg-[#F4EFE9]">
        <div className="container grid grid-cols-3 py-6">
          {perks.map(({ Icon, label }) => (
            <div key={label} className="flex flex-col items-center text-center">
              <span className="grid h-[70px] w-[70px] place-items-center rounded-full bg-[#E6D6C4]">
                <Icon className="h-[26px] w-[26px] text-[#16161D]" strokeWidth={1.3} />
              </span>
              <span className="mt-2.5 whitespace-pre-line text-[13.5px] leading-snug text-[#16161D]">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ───────────── Reviews ───────────── */

export function Reviews({ reviews, title }: { reviews: SfReview[]; title: string }) {
  return (
    <section className="mt-12">
      <SectionHead center eyebrow="LOVED BY CUSTOMERS" title={title} />
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:justify-center [&::-webkit-scrollbar]:hidden">
        {reviews.map((r) => (
          <Link key={r._id} href={r.product?.slug ? `/product/${r.product.slug}` : "/shop"} className="flex min-h-[250px] w-[80vw] max-w-[380px] shrink-0 snap-center flex-col bg-[#111114] p-5 text-white">
            <div className="flex gap-3">
              <div className="min-w-0 flex-1">
                {r.product?.category && <span className="inline-block rounded-sm bg-[#3A3A40] px-2 py-1 text-xs">{getCategory(r.product.category)?.name || "VCHUKI"}</span>}
                <div className="mt-3.5 flex gap-1" aria-label={`${r.rating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`h-3.5 w-3.5 ${n <= r.rating ? "fill-white" : ""} text-white`} strokeWidth={1.4} />
                  ))}
                </div>
                <p className="mt-3.5 line-clamp-2 text-[15px] leading-relaxed">{r.comment || `Loved my ${r.product?.name || "VCHUKI piece"}.`}</p>
                <span className="mt-2.5 inline-block text-[13.5px] text-white/75 underline">Read more</span>
              </div>
              {r.images?.[0] && (
                <span className="relative mt-7 h-[74px] w-[62px] shrink-0">
                  <span className="absolute h-[68px] w-14 rotate-[8deg] border-2 border-white bg-[#555] opacity-60" />
                  <span className="absolute h-[68px] w-14 -rotate-3 overflow-hidden border-2 border-white">
                    <Image src={r.images[0]} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                </span>
              )}
            </div>
            <p className="mt-auto pt-4 text-sm text-white/85">
              - {r.userName}
              {r.verifiedPurchase ? "  ·  Verified buyer" : ""}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}

/* ───────────── VIP ───────────── */

export function VipBlock({ title }: { title: string }) {
  return (
    <section className="container mt-12">
      <div className="mx-auto max-w-3xl rounded bg-[#1E2350] p-6 text-white md:p-10">
        <p className="text-[11.5px] font-medium tracking-[0.3em] text-[#E2BC4F]">THE VIP LIST</p>
        <h2 className="mt-2 text-[22px] font-semibold tracking-wide md:text-3xl">{title}</h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/70 md:text-base">New colours, restocks and members-only offers. The first 100 get 10% off.</p>
        <div className="mt-5">
          <NewsletterSignup />
        </div>
      </div>
    </section>
  )
}
