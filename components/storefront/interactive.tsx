"use client"

import Image from "next/image"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { ProductTile } from "./ProductTile"
import { rupee, type SfOffer, type SfProduct } from "./types"

/* ───────────── shared ───────────── */

/** Rotated-square pager dots (the Nobero signature). */
export function DiamondDots({ count, active, onPick, dark }: { count: number; active: number; onPick?: (i: number) => void; dark?: boolean }) {
  if (count < 2) return null
  const on = dark ? "border-white bg-white" : "border-[#2E3047] bg-[#2E3047]"
  const off = dark ? "border-white" : "border-[#2E3047]"
  return (
    <div className="flex justify-center gap-2.5 py-3">
      {Array.from({ length: count }).map((_, i) => (
        <button
          key={i}
          aria-label={`Go to ${i + 1} of ${count}`}
          aria-current={i === active}
          onClick={() => onPick?.(i)}
          className={`h-[7px] w-[7px] rotate-45 border transition-colors ${i === active ? on : `${off} bg-transparent`}`}
        />
      ))}
    </div>
  )
}

/** A horizontal scroll-snap track that reports which page is in view. */
function useSnapTrack(count: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const onScroll = useCallback(() => {
    const el = ref.current
    if (!el) return
    setActive(Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth))))
  }, [count])
  const go = useCallback((i: number) => {
    const el = ref.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" })
  }, [])
  return { ref, active, onScroll, go }
}

/* ───────────── Hero banners ───────────── */

export interface HeroSlide {
  key: string
  image?: string
  kicker: string
  title: string
  subtitle: string
  cta: string
  href: string
}

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const { ref, active, onScroll, go } = useSnapTrack(slides.length)
  const hover = useRef(false)
  useEffect(() => {
    if (slides.length < 2) return
    const id = setInterval(() => {
      if (!hover.current && document.visibilityState === "visible") go((active + 1) % slides.length)
    }, 5500)
    return () => clearInterval(id)
  }, [active, go, slides.length])

  return (
    <section aria-roledescription="carousel" aria-label="Featured" onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}>
      <div className="relative">
        <div ref={ref} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {slides.map((s, i) => (
            <Link
              key={s.key}
              href={s.href}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}: ${s.title.replace("\n", " ")}`}
              className="relative block aspect-[1/1.02] w-full shrink-0 snap-start overflow-hidden bg-[#1E2350] md:aspect-[16/6.2]">
              {s.image && <Image src={s.image} alt="" fill priority={i === 0} sizes="100vw" className="object-cover md:object-[center_30%]" />}
              <div className="absolute inset-0 bg-gradient-to-r from-[#080A1E]/75 via-[#080A1E]/25 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080A1E]/45 via-transparent to-transparent" />
              <div className="absolute right-4 top-4 flex h-[76px] w-[76px] -rotate-[10deg] flex-col items-center justify-center rounded-full border-[1.5px] border-[#E2BC4F] bg-[#1E2350]/80 md:right-10 md:top-8 md:h-24 md:w-24">
                <span className="text-[8px] font-semibold tracking-[0.2em] text-[#E2BC4F] md:text-[9px]">HAND</span>
                <span className="text-[17px] font-bold leading-tight tracking-wider text-white md:text-xl">MADE</span>
                <span className="text-[8px] font-semibold tracking-[0.2em] text-[#E2BC4F] md:text-[9px]">JODHPUR</span>
              </div>
              <div className="absolute bottom-9 left-5 max-w-[72%] text-white md:bottom-auto md:left-16 md:top-1/2 md:max-w-xl md:-translate-y-1/2">
                {s.kicker && <p className="text-xs font-semibold tracking-[0.22em] md:text-sm">{s.kicker}</p>}
                <h2 className="mt-2 whitespace-pre-line font-condensed text-[54px] font-extrabold uppercase leading-[0.98] md:text-8xl">{s.title}</h2>
                <div className="mt-4 h-0.5 w-12 bg-[#E2BC4F]" />
                {s.subtitle && <p className="mt-3 text-[13.5px] text-white/90 md:text-base">{s.subtitle}</p>}
                <span className="mt-5 inline-block rounded-full bg-[#E2BC4F] px-5 py-2.5 text-[13px] font-bold tracking-wider text-[#1A1608] md:px-7 md:py-3 md:text-sm">{s.cta}</span>
              </div>
            </Link>
          ))}
        </div>
        {slides.length > 1 && (
          <>
            <button aria-label="Previous" onClick={() => go((active - 1 + slides.length) % slides.length)} className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#262C66] shadow md:grid">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button aria-label="Next" onClick={() => go((active + 1) % slides.length)} className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#262C66] shadow md:grid">
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      <DiamondDots count={slides.length} active={active} onPick={go} />
    </section>
  )
}

/* ───────────── Live deal strip ───────────── */

const pad = (n: number) => String(n).padStart(2, "0")

function useLeft(endsAt: string) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  if (now === null) return null
  const s = Math.max(0, Math.floor((Date.parse(endsAt) - now) / 1000))
  return { done: s === 0, d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

export function DealStrip({ offer, href }: { offer: SfOffer; href: string }) {
  const left = useLeft(offer.validTo)
  if (left?.done) return null
  const clock = !left ? "··:··:··" : left.d > 0 ? `${left.d}d ${pad(left.h)}h ${pad(left.m)}m` : `${pad(left.h)}:${pad(left.m)}:${pad(left.s)}`
  return (
    <div className="container">
      <Link href={href} className="flex h-16 items-center gap-3 overflow-hidden rounded bg-gradient-to-r from-[#0B1647] to-[#04071C] px-4 text-white md:h-[72px] md:px-6">
        <span className="rounded-sm bg-[#E5232E] px-1.5 py-0.5 text-[10.5px] font-bold tracking-wide">● LIVE</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold tracking-wide md:text-base">
            {(offer.dealHeadline || offer.title).toUpperCase()} · {offer.discount}% OFF
          </p>
          <p className="text-[11.5px] text-white/60">Ends in</p>
        </div>
        <span className="font-bold tabular-nums text-[#3BE07B] [text-shadow:0_0_14px_rgba(59,224,123,0.45)] md:text-2xl">{clock}</span>
      </Link>
    </div>
  )
}

/* ───────────── New arrivals: swipeable card stack ───────────── */

export function CardStack({ products }: { products: SfProduct[] }) {
  const items = products.slice(0, 8)
  const [i, setI] = useState(0)
  const drag = useRef<{ x: number; dx: number } | null>(null)
  const [dx, setDx] = useState(0)
  const p = items[i]
  const next = () => setI((v) => Math.min(items.length - 1, v + 1))
  const prev = () => setI((v) => Math.max(0, v - 1))
  if (!p) return null
  const save = p.comparePrice && p.comparePrice > p.basePrice ? p.comparePrice : 0

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative h-[clamp(360px,86vw,540px)] w-[clamp(240px,62vw,380px)] select-none touch-pan-y"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, dx: 0 }
          ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          drag.current.dx = e.clientX - drag.current.x
          setDx(drag.current.dx)
        }}
        onPointerUp={() => {
          const d = drag.current?.dx || 0
          drag.current = null
          setDx(0)
          if (d < -50) next()
          else if (d > 50) prev()
        }}
        onPointerCancel={() => {
          drag.current = null
          setDx(0)
        }}>
        {items.map((x, k) => {
          const rel = k - i
          if (rel < -1 || rel > 3) return null
          const parked = rel < 0
          const live = rel === 0 ? dx : 0
          const style: React.CSSProperties = parked
            ? { transform: "translateX(calc(-100% - 28px)) scale(0.9) rotate(-3deg)", opacity: 0.55, zIndex: 50 }
            : {
                transform: `translate(${rel * 14 + live}px, ${-rel * 12}px) scale(${1 - rel * 0.035}) rotate(${live / 40}deg)`,
                opacity: rel > 2 ? 0 : 1,
                zIndex: 40 - rel,
              }
          return (
            <Link
              key={x._id}
              href={`/product/${x.slug}`}
              draggable={false}
              onClick={(e) => {
                if (Math.abs(dx) > 5 || rel !== 0) e.preventDefault()
                if (rel > 0) setI(k)
                if (rel < 0) prev()
              }}
              aria-label={`${x.name}, ${rupee(x.basePrice)}`}
              tabIndex={rel === 0 ? 0 : -1}
              className="absolute inset-0 overflow-hidden border border-[#D6D6DD] bg-[#E9E9EE] shadow-[0_10px_30px_-12px_rgba(11,15,46,0.35)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={{ ...style, transitionDuration: drag.current ? "0ms" : undefined }}>
              {x.images?.[0] && <Image src={x.images[0]} alt="" fill sizes="380px" className="pointer-events-none object-cover" draggable={false} />}
              <span className="absolute left-0 top-3 bg-[#262C66] px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.16em] text-white">NEW</span>
            </Link>
          )
        })}
      </div>
      <div className="mt-5 flex items-center gap-5">
        <button aria-label="Previous" onClick={prev} disabled={i === 0} className="grid h-10 w-10 place-items-center rounded-full border border-[#E5E5EB] text-[#262C66] disabled:opacity-30">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="min-w-[200px] text-center" aria-live="polite">
          <p className="truncate text-[17px] text-[#16161D]">{p.name}</p>
          <p className="mt-0.5">
            <span className="text-lg font-bold">{rupee(p.basePrice)}</span>
            {!!save && <span className="ml-2 text-sm text-[#A2A3B3] line-through">{rupee(save)}</span>}
          </p>
        </div>
        <button aria-label="Next" onClick={next} disabled={i === items.length - 1} className="grid h-10 w-10 place-items-center rounded-full border border-[#E5E5EB] text-[#262C66] disabled:opacity-30">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <DiamondDots count={items.length} active={i} onPick={setI} />
    </div>
  )
}

/* ───────────── Paged product pairs (mobile) / 4-up grid (desktop) ───────────── */

export function PagedProducts({ products }: { products: SfProduct[] }) {
  const pages = useMemo(() => {
    const out: SfProduct[][] = []
    for (let k = 0; k < Math.min(products.length, 8); k += 2) out.push(products.slice(k, k + 2))
    return out
  }, [products])
  const { ref, active, onScroll, go } = useSnapTrack(pages.length)
  return (
    <>
      <div className="md:hidden">
        <div ref={ref} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {pages.map((pg, k) => (
            <div key={k} className="grid w-full shrink-0 snap-start grid-cols-2 gap-2 px-4">
              {pg.map((p) => (
                <ProductTile key={p._id} product={p} />
              ))}
            </div>
          ))}
        </div>
        <DiamondDots count={pages.length} active={active} onPick={go} />
      </div>
      <div className="container hidden grid-cols-4 gap-4 md:grid">
        {products.slice(0, 8).map((p) => (
          <ProductTile key={p._id} product={p} />
        ))}
      </div>
    </>
  )
}

/* ───────────── Mood mosaic pages ───────────── */

export function MosaicPager({ pages }: { pages: { key: string; node: ReactNode }[] }) {
  const { ref, active, onScroll, go } = useSnapTrack(pages.length)
  return (
    <>
      <div ref={ref} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {pages.map((p) => (
          <div key={p.key} className="w-full shrink-0 snap-start">
            {p.node}
          </div>
        ))}
      </div>
      <DiamondDots count={pages.length} active={active} onPick={go} />
    </>
  )
}

/* ───────────── Tabbed product grid ───────────── */

export function TabbedGrid({ tabs, products }: { tabs: { slug: string; label: string }[]; products: SfProduct[] }) {
  const [tab, setTab] = useState("")
  const shown = (tab ? products.filter((p) => p.category === tab) : products).slice(0, 8)
  const current = tab ? tabs.find((t) => t.slug === tab) : undefined
  return (
    <div>
      <div role="tablist" className="flex gap-7 overflow-x-auto px-5 [scrollbar-width:none] md:justify-center [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => (
          <button
            key={t.label}
            role="tab"
            aria-selected={tab === t.slug}
            onClick={() => setTab(t.slug)}
            className={`shrink-0 pb-2 text-[17px] tracking-[0.08em] transition-colors md:text-lg ${tab === t.slug ? "text-[#16161D]" : "text-[#6B6C80] hover:text-[#16161D]"}`}>
            {t.label}
            <span className={`mt-2 block h-0.5 w-1/2 ${tab === t.slug ? "bg-[#16161D]" : "bg-transparent"}`} />
          </button>
        ))}
      </div>
      <div className="container mt-5 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-4">
        {shown.map((p) => (
          <ProductTile key={p._id} product={p} />
        ))}
      </div>
      <div className="container">
        <Link
          href={tab ? `/shop/${tab}` : "/shop"}
          className="mx-auto mt-6 flex h-12 max-w-md items-center justify-center border border-[#262C66] text-[13.5px] font-semibold tracking-[0.16em] text-[#262C66] transition-colors hover:bg-[#262C66] hover:text-white">
          VIEW ALL {current ? current.label : "PRODUCTS"}
        </Link>
      </div>
    </div>
  )
}
