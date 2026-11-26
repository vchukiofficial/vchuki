import { z } from "zod"
import { ANNOUNCEMENTS } from "@/lib/constants"

/* Client-safe: shared by the admin editor, the API and the storefront. Server-only reads live in lib/storefront.ts. */

/* ───────────── What an admin can manage ───────────── */

/** Every home section, in its default order. The app and website render whatever is visible, in this order. */
export const SECTION_KEYS = [
  "categoryRail",
  "hero",
  "dealStrip",
  "continue",
  "mood",
  "categoryGrid",
  "service",
  "newArrivals",
  "mostBought",
  "editorial",
  "reviews",
  "tabbedGrid",
  "vip",
] as const
export type SectionKey = (typeof SECTION_KEYS)[number]

export const SECTION_LABELS: Record<SectionKey, { label: string; hint: string; defaultTitle: string }> = {
  categoryRail: { label: "Category rail", hint: "Small category pictures under the header", defaultTitle: "" },
  hero: { label: "Hero banners", hint: "The big swipeable banner carousel", defaultTitle: "" },
  dealStrip: { label: "Live deal strip", hint: "Countdown strip, only while a combo offer is live", defaultTitle: "" },
  continue: { label: "Continue where you left", hint: "Products this shopper opened recently (app only)", defaultTitle: "Continue where you left" },
  mood: { label: "Match the mood", hint: "3×3 fabric close-up grid per category", defaultTitle: "Match the mood" },
  categoryGrid: { label: "Shop by category", hint: "Category tiles grid", defaultTitle: "Shop by category" },
  service: { label: "Service strip", hint: "Cash on delivery · Free shipping · Easy returns", defaultTitle: "" },
  newArrivals: { label: "New arrivals", hint: "Swipeable card stack of the newest products", defaultTitle: "New arrivals" },
  mostBought: { label: "Most bought", hint: "Featured products, two per page", defaultTitle: "Most bought" },
  editorial: { label: "Editorial banner", hint: "Big story banner with three perks", defaultTitle: "" },
  reviews: { label: "Customer reviews", hint: "Black review cards (approved 4★+ reviews)", defaultTitle: "Worn. Tested. Trusted." },
  tabbedGrid: { label: "Product grid with tabs", hint: "ALL / per-category product grid", defaultTitle: "" },
  vip: { label: "VIP sign-up", hint: "Join the VIP list block", defaultTitle: "First look at every drop" },
}

export const LINK_TYPES = ["shop", "category", "product", "deals", "url"] as const

const link = {
  linkType: z.enum(LINK_TYPES).default("shop"),
  linkValue: z.string().trim().max(300).default(""),
}

export const bannerSchema = z.object({
  id: z.string().min(1).max(40),
  active: z.boolean().default(true),
  image: z.string().trim().url().or(z.literal("")).default(""),
  kicker: z.string().trim().max(60).default(""),
  title: z.string().trim().max(80).default(""), // use \n for a line break
  subtitle: z.string().trim().max(140).default(""),
  ctaLabel: z.string().trim().max(24).default("SHOP NOW"),
  ...link,
  startsAt: z.string().datetime().nullable().default(null),
  endsAt: z.string().datetime().nullable().default(null),
})

export const storefrontSchema = z.object({
  announcements: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
  heroBanners: z.array(bannerSchema).max(10).default([]),
  sections: z
    .array(z.object({ key: z.enum(SECTION_KEYS), visible: z.boolean(), title: z.string().trim().max(60).default("") }))
    .default([]),
  categoryTiles: z
    .array(z.object({ slug: z.string().trim().min(1).max(60), label: z.string().trim().max(40).default(""), image: z.string().trim().url().or(z.literal("")).default("") }))
    .max(12)
    .default([]),
  editorial: z
    .object({
      image: z.string().trim().url().or(z.literal("")).default(""),
      kicker: z.string().trim().max(40).default("SHOP THE"),
      title: z.string().trim().max(40).default("LINEN\nEDIT"),
      body: z.string().trim().max(160).default("Cut for Indian summers.\nWorn all day."),
      ctaLabel: z.string().trim().max(24).default("Explore Now"),
      ...link,
    })
    .default({}),
})

export type Storefront = z.infer<typeof storefrontSchema>
export type HeroBanner = z.infer<typeof bannerSchema>

/** Fill gaps so every section key exists exactly once (new sections appear at their default spot, visible). */
export function normalize(input: unknown): Storefront {
  const sf = storefrontSchema.parse(input ?? {})
  const seen = new Set<string>()
  const sections = sf.sections.filter((s) => (seen.has(s.key) ? false : (seen.add(s.key), true)))
  SECTION_KEYS.forEach((key, i) => {
    if (!seen.has(key)) sections.splice(Math.min(i, sections.length), 0, { key, visible: true, title: "" })
  })
  return {
    ...sf,
    announcements: sf.announcements.length ? sf.announcements : [...ANNOUNCEMENTS],
    sections,
  }
}

/** What shoppers get: only banners that are switched on, have an image and are inside their schedule. */
export function publicStorefront(sf: Storefront, now = new Date()) {
  const t = now.getTime()
  return {
    ...sf,
    heroBanners: sf.heroBanners.filter(
      (b) => b.active && b.image && (!b.startsAt || Date.parse(b.startsAt) <= t) && (!b.endsAt || Date.parse(b.endsAt) > t),
    ),
  }
}

/** Turn a banner/editorial link into a website path. The app maps the same fields to its own screens. */
export function linkHref(l: { linkType: (typeof LINK_TYPES)[number]; linkValue: string }): string {
  switch (l.linkType) {
    case "category":
      return l.linkValue ? `/products?category=${encodeURIComponent(l.linkValue)}` : "/products"
    case "product":
      return l.linkValue ? `/product/${encodeURIComponent(l.linkValue)}` : "/products"
    case "deals":
      return "/products"
    case "url":
      return l.linkValue.startsWith("/") ? l.linkValue : "/products"
    default:
      return "/products"
  }
}
