/**
 * Single source of truth for VCHUKI's catalogue structure.
 *
 * Every category list on the site (navbar, footer, homepage, listing pages, sitemap,
 * admin product form, recommendations, size guide) reads from here. To add a new
 * category: add it to CATEGORIES, put it in a GROUP, and give it a size chart.
 *
 * Product.category in MongoDB stores the category `slug` (unchanged for existing products).
 */

export type GroupSlug = "shirts" | "kurtas" | "winterwear" | "bottoms"
export type SizeChartKey = "shirt" | "kurta" | "hoodie" | "sweatshirt" | "jogger"

export interface SeoCopy {
  title: string
  description: string
  h1: string
  content: string
}

export interface CategoryDef {
  slug: string
  name: string
  /** Short label used inside a group menu, e.g. "Half Sleeve" under Shirts */
  shortName: string
  group: GroupSlug
  tagline: string
  image: string
  sizeChart: SizeChartKey
  /** Shown on the PDP when a variant has no fabric set. Keep it honest — it drives returns. */
  defaultFabric: string
  care: string
  /** "Fabric Story" paragraph on the product page */
  fabricStory: string
  /**
   * false = shown in navigation with a "Soon" badge and the listing page shows a
   * "dropping soon" state. Flip to true once products are live in admin.
   */
  launched: boolean
  seo: SeoCopy
}

export interface GroupDef {
  slug: GroupSlug
  label: string
  tagline: string
  isNew?: boolean
  seo: SeoCopy
}

export const GROUPS: GroupDef[] = [
  {
    slug: "shirts",
    label: "Shirts",
    tagline: "Breathable cotton-linen",
    seo: {
      title: "Cotton Linen Shirts for Men | Half & Full Sleeve | VCHUKI",
      description: "Shop VCHUKI's premium cotton-linen shirts for men — half sleeve and full sleeve, handcrafted in Jodhpur. Free shipping above ₹1,599.",
      h1: "Cotton Linen Shirts for Men",
      content: "VCHUKI's cotton-linen shirts are breathable, soft and made for Indian weather. Handcrafted in Jodhpur, in colours drawn from the Rajasthan landscape.",
    },
  },
  {
    slug: "kurtas",
    label: "Kurtas",
    tagline: "Modern short kurtas",
    seo: {
      title: "Short Kurtas for Men | Cotton Linen | VCHUKI",
      description: "Modern hip-length short kurtas for men in cotton-linen, half and full sleeve. Handcrafted in Jodhpur. Free shipping above ₹1,599.",
      h1: "Short Kurtas for Men",
      content: "Hip-length short kurtas that sit between a shirt and a traditional kurta. Easy for festivals, office ethnic days and weekends.",
    },
  },
  {
    slug: "winterwear",
    label: "Winterwear",
    tagline: "Hoodies & sweatshirts",
    isNew: true,
    seo: {
      title: "Hoodies & Sweatshirts for Men | Premium Winterwear | VCHUKI",
      description: "Shop premium hoodies and sweatshirts for men from VCHUKI. Soft fleece, considered fits, made in India. Free shipping above ₹1,599. COD available.",
      h1: "Men's Winterwear — Hoodies & Sweatshirts",
      content: "VCHUKI's winterwear brings the same attention to fabric and finish as our shirts — soft brushed fleece, clean silhouettes and colours that work every day of the season.",
    },
  },
  {
    slug: "bottoms",
    label: "Joggers",
    tagline: "Everyday comfort",
    isNew: true,
    seo: {
      title: "Joggers for Men | Premium Cotton Joggers | VCHUKI",
      description: "Shop premium cotton joggers for men from VCHUKI. Tapered fit, soft fabric, deep pockets. Pair with our hoodies. Free shipping above ₹1,599.",
      h1: "Joggers for Men",
      content: "Tapered joggers in soft cotton fleece, built to pair with VCHUKI hoodies and sweatshirts — or a linen shirt on a cool evening.",
    },
  },
]

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "linen-half-sleeve",
    name: "Linen Half Sleeve Shirts",
    shortName: "Half Sleeve",
    group: "shirts",
    tagline: "Summer ease",
    image: "/Beige.png",
    sizeChart: "shirt",
    defaultFabric: "Cotton-linen blend",
    care: "Machine wash cold, tumble dry low",
    fabricStory: "Each VCHUKI shirt is cut from a breathable cotton-linen blend: the linen keeps it cool, the cotton keeps it soft and less prone to creasing. The fabric undergoes 47 quality checks before it reaches you — ensuring breathability, softness, and a luxurious drape that gets better with every wash.",
    launched: true,
    seo: {
      title: "Half Sleeve Cotton Linen Shirts for Men | Summer Essentials | VCHUKI",
      description: "Buy premium half sleeve cotton-linen shirts for men online at VCHUKI. Perfect for Indian summers. Lightweight, breathable & handcrafted in Jodhpur. Free shipping.",
      h1: "Half Sleeve Cotton Linen Shirts",
      content: "Embrace summer with VCHUKI's half sleeve cotton-linen shirts. Lightweight, breathable LEE fabric designed for the modern Indian man who values comfort without compromising on style. Handcrafted in Jodhpur with 47 quality checks.",
    },
  },
  {
    slug: "linen-full-sleeve",
    name: "Linen Full Sleeve Shirts",
    shortName: "Full Sleeve",
    group: "shirts",
    tagline: "Breathable luxury",
    image: "/skyblue.png",
    sizeChart: "shirt",
    defaultFabric: "Cotton-linen blend",
    care: "Machine wash cold, tumble dry low",
    fabricStory: "Each VCHUKI shirt is cut from a breathable cotton-linen blend: the linen keeps it cool, the cotton keeps it soft and less prone to creasing. The fabric undergoes 47 quality checks before it reaches you — ensuring breathability, softness, and a luxurious drape that gets better with every wash.",
    launched: true,
    seo: {
      title: "Full Sleeve Cotton Linen Shirts for Men | Premium Breathable Shirts | VCHUKI",
      description: "Shop premium full sleeve cotton-linen shirts for men at VCHUKI. Breathable, lightweight & handcrafted in Jodhpur. Free shipping above ₹1,599. 7-day returns.",
      h1: "Full Sleeve Cotton Linen Shirts",
      content: "Stay cool and stylish with VCHUKI's premium full sleeve cotton-linen shirts. Made from LEE fabric — a premium cotton-linen blend that's breathable, soft, and perfect for Indian summers. Handcrafted in Jodhpur with Rajasthan's finest textile heritage.",
    },
  },
  {
    slug: "kurta-half-sleeve",
    name: "Short Kurtas Half Sleeve",
    shortName: "Half Sleeve",
    group: "kurtas",
    tagline: "Ethnic modern",
    image: "/shortsleevgoldenduneshortkurta.png",
    sizeChart: "kurta",
    defaultFabric: "Cotton-linen blend",
    care: "Machine wash cold, tumble dry low",
    fabricStory: "Each VCHUKI short kurta is cut from a breathable cotton-linen blend: the linen keeps it cool, the cotton keeps it soft and less prone to creasing. The fabric undergoes 47 quality checks before it reaches you — ensuring breathability, softness, and a luxurious drape that gets better with every wash.",
    launched: true,
    seo: {
      title: "Premium Short Kurta Half Sleeve for Men | Cotton Linen | VCHUKI",
      description: "Buy premium cotton-linen short kurtas with half sleeves at VCHUKI. Modern ethnic wear for Indian men. Handcrafted in Jodhpur. Free shipping above ₹1,599.",
      h1: "Short Kurta Half Sleeve — Premium Cotton Linen",
      content: "VCHUKI's half sleeve short kurtas bring effortless ethnic style to your wardrobe. Breathable LEE cotton-linen fabric, comfortable and handcrafted with 47 quality checks. Perfect for casual ethnic occasions, festivals, and relaxed weekends.",
    },
  },
  {
    slug: "kurta-full-sleeve",
    name: "Short Kurtas Full Sleeve",
    shortName: "Full Sleeve",
    group: "kurtas",
    tagline: "Heritage craft",
    image: "/shortsleevolivegreenshortkurta.png",
    sizeChart: "kurta",
    defaultFabric: "Cotton-linen blend",
    care: "Machine wash cold, tumble dry low",
    fabricStory: "Each VCHUKI short kurta is cut from a breathable cotton-linen blend: the linen keeps it cool, the cotton keeps it soft and less prone to creasing. The fabric undergoes 47 quality checks before it reaches you — ensuring breathability, softness, and a luxurious drape that gets better with every wash.",
    launched: true,
    seo: {
      title: "Premium Short Kurta Full Sleeve for Men | Cotton Linen Ethnic Wear | VCHUKI",
      description: "Shop premium cotton-linen short kurtas with full sleeves at VCHUKI. Modern ethnic wear handcrafted in Jodhpur. Not a long kurta — a modern short kurta for everyday style. Free shipping.",
      h1: "Short Kurta Full Sleeve — Premium Cotton Linen",
      content: "Discover VCHUKI's modern short kurtas with full sleeves. A perfect fusion of Rajasthani heritage and contemporary fashion. Made from premium LEE cotton-linen fabric. Note: these are short kurtas (hip-length), not traditional long kurtas.",
    },
  },
  {
    slug: "hoodies",
    name: "Hoodies",
    shortName: "Hoodies",
    group: "winterwear",
    tagline: "Brushed fleece warmth",
    image: "/Beige.png", // TODO: replace with a hoodie product image
    sizeChart: "hoodie",
    // TODO: confirm exact composition and GSM with your supplier
    defaultFabric: "Cotton-rich brushed fleece",
    care: "Machine wash cold inside out. Do not tumble dry. Do not iron on prints.",
    fabricStory: "Cut from a cotton-rich fleece, brushed on the inside for warmth without bulk. Rib-knit cuffs and hem hold their shape wash after wash.",
    launched: false,
    seo: {
      title: "Hoodies for Men | Premium Fleece Hoodies Online India | VCHUKI",
      description: "Shop premium hoodies for men at VCHUKI. Soft brushed fleece, regular and oversized fits. Free shipping above ₹1,599. COD available across India.",
      h1: "Premium Hoodies for Men",
      content: "VCHUKI hoodies are cut from soft brushed fleece with a lined hood, ribbed cuffs and a kangaroo pocket. Pair with our joggers for an easy winter set.",
    },
  },
  {
    slug: "sweatshirts",
    name: "Sweatshirts",
    shortName: "Sweatshirts",
    group: "winterwear",
    tagline: "Clean crew necks",
    image: "/skyblue.png", // TODO: replace with a sweatshirt product image
    sizeChart: "sweatshirt",
    // TODO: confirm exact composition and GSM with your supplier
    defaultFabric: "Cotton-rich brushed fleece",
    care: "Machine wash cold inside out. Do not tumble dry. Do not iron on prints.",
    fabricStory: "Cut from a cotton-rich fleece, brushed on the inside for warmth without bulk. Rib-knit neck, cuffs and hem hold their shape wash after wash.",
    launched: false,
    seo: {
      title: "Sweatshirts for Men | Crew Neck Sweatshirts Online India | VCHUKI",
      description: "Buy premium crew neck sweatshirts for men at VCHUKI. Soft fleece, clean fits, everyday winter layering. Free shipping above ₹1,599.",
      h1: "Premium Sweatshirts for Men",
      content: "Crew neck sweatshirts in soft fleece — layer over a VCHUKI shirt or wear on their own through the season.",
    },
  },
  {
    slug: "joggers",
    name: "Joggers",
    shortName: "Joggers",
    group: "bottoms",
    tagline: "Tapered & soft",
    image: "/Yellow.png", // TODO: replace with a jogger product image
    sizeChart: "jogger",
    // TODO: confirm exact composition and GSM with your supplier
    defaultFabric: "Cotton-rich fleece",
    care: "Machine wash cold inside out. Do not tumble dry.",
    fabricStory: "Soft cotton-rich fleece with an elastic drawcord waist and ribbed cuffs that keep the tapered shape through the day.",
    launched: false,
    seo: {
      title: "Joggers for Men | Premium Cotton Joggers Online India | VCHUKI",
      description: "Shop premium cotton joggers for men at VCHUKI. Tapered fit, elastic waist with drawcord, zip pockets. Free shipping above ₹1,599.",
      h1: "Premium Joggers for Men",
      content: "Tapered joggers with an elastic drawcord waist and deep pockets. Built to pair with VCHUKI hoodies and sweatshirts.",
    },
  },
]

/** Old aggregate slugs that still get traffic. */
export const CATEGORY_ALIASES: Record<string, GroupSlug> = {
  linen: "shirts",
}

// ---------- Size charts ----------

export interface SizeChart {
  title: string
  columns: { key: string; label: string }[]
  rows: Record<string, string>[]
  note: string
  /** false = template values, not yet measured from a finished garment. Must be true before launch. */
  verified: boolean
}

export const SIZE_CHARTS: Record<SizeChartKey, SizeChart> = {
  shirt: {
    title: "Shirt",
    columns: [
      { key: "shoulder", label: "Shoulder" },
      { key: "chest", label: "Chest" },
      { key: "length", label: "Length" },
    ],
    rows: [
      { size: "S", shoulder: '16.5"', chest: '41.5"', length: '29"' },
      { size: "M", shoulder: '17.25"', chest: '43.5"', length: '29.5"' },
      { size: "L", shoulder: '18"', chest: '45.5"', length: '30"' },
      { size: "XL", shoulder: '19"', chest: '48.5"', length: '31"' },
      { size: "XXL", shoulder: '20"', chest: '51.5"', length: '32"' },
    ],
    note: "All measurements are of the finished garment. If between sizes, go one size up for a relaxed fit.",
    verified: true,
  },
  kurta: {
    title: "Short Kurta",
    columns: [
      { key: "shoulder", label: "Shoulder" },
      { key: "chest", label: "Chest" },
      { key: "length", label: "Length" },
    ],
    rows: [
      { size: "S", shoulder: '16.5"', chest: '41.5"', length: '29"' },
      { size: "M", shoulder: '17.25"', chest: '43.5"', length: '29.5"' },
      { size: "L", shoulder: '18"', chest: '45.5"', length: '30"' },
      { size: "XL", shoulder: '19"', chest: '48.5"', length: '31"' },
      { size: "XXL", shoulder: '20"', chest: '51.5"', length: '32"' },
    ],
    note: "Hip-length short kurta. All measurements are of the finished garment.",
    verified: true,
  },
  // TODO(before launch): replace with measurements taken from your finished hoodie samples.
  hoodie: {
    title: "Hoodie",
    columns: [
      { key: "chest", label: "Chest" },
      { key: "length", label: "Length" },
      { key: "shoulder", label: "Shoulder" },
      { key: "sleeve", label: "Sleeve" },
    ],
    rows: [
      { size: "S", chest: '40"', length: '26.5"', shoulder: '17"', sleeve: '24"' },
      { size: "M", chest: '42"', length: '27"', shoulder: '17.5"', sleeve: '24.5"' },
      { size: "L", chest: '44"', length: '28"', shoulder: '18"', sleeve: '25"' },
      { size: "XL", chest: '46"', length: '29"', shoulder: '18.5"', sleeve: '25.5"' },
      { size: "XXL", chest: '48"', length: '30"', shoulder: '19"', sleeve: '26"' },
    ],
    note: "Finished garment measurements. Oversized styles are cut roomier — size down for a closer fit.",
    verified: false,
  },
  // TODO(before launch): replace with measurements taken from your finished sweatshirt samples.
  sweatshirt: {
    title: "Sweatshirt",
    columns: [
      { key: "chest", label: "Chest" },
      { key: "length", label: "Length" },
      { key: "shoulder", label: "Shoulder" },
      { key: "sleeve", label: "Sleeve" },
    ],
    rows: [
      { size: "S", chest: '40"', length: '26"', shoulder: '17"', sleeve: '24"' },
      { size: "M", chest: '42"', length: '26.5"', shoulder: '17.5"', sleeve: '24.5"' },
      { size: "L", chest: '44"', length: '27.5"', shoulder: '18"', sleeve: '25"' },
      { size: "XL", chest: '46"', length: '28.5"', shoulder: '18.5"', sleeve: '25.5"' },
      { size: "XXL", chest: '48"', length: '29.5"', shoulder: '19"', sleeve: '26"' },
    ],
    note: "Finished garment measurements. Ribbed hem and cuffs stretch slightly.",
    verified: false,
  },
  // TODO(before launch): replace with measurements taken from your finished jogger samples.
  jogger: {
    title: "Jogger",
    columns: [
      { key: "waist", label: "Waist (relaxed–stretched)" },
      { key: "hip", label: "Hip" },
      { key: "length", label: "Length" },
      { key: "inseam", label: "Inseam" },
    ],
    rows: [
      { size: "S", waist: '28–32"', hip: '38"', length: '38"', inseam: '28"' },
      { size: "M", waist: '30–34"', hip: '40"', length: '39"', inseam: '29"' },
      { size: "L", waist: '32–36"', hip: '42"', length: '40"', inseam: '30"' },
      { size: "XL", waist: '34–38"', hip: '44"', length: '41"', inseam: '30.5"' },
      { size: "XXL", waist: '36–40"', hip: '46"', length: '42"', inseam: '31"' },
    ],
    note: "Elastic waist with drawcord. Pick by your usual trouser waist size.",
    verified: false,
  },
}

// ---------- Helpers ----------

export function getCategory(slug: string | undefined | null): CategoryDef | undefined {
  if (!slug) return undefined
  return CATEGORIES.find((c) => c.slug === slug)
}

export function getGroup(slug: string | undefined | null): GroupDef | undefined {
  if (!slug) return undefined
  return GROUPS.find((g) => g.slug === slug)
}

export function categoriesInGroup(group: GroupSlug): CategoryDef[] {
  return CATEGORIES.filter((c) => c.group === group)
}

export function allCategorySlugs(): string[] {
  return CATEGORIES.map((c) => c.slug)
}

export function launchedCategorySlugs(): string[] {
  return CATEGORIES.filter((c) => c.launched).map((c) => c.slug)
}

export function isGroupLaunched(group: GroupSlug): boolean {
  return categoriesInGroup(group).some((c) => c.launched)
}

export function sizeChartFor(categorySlug: string | undefined | null): SizeChart {
  const cat = getCategory(categorySlug)
  return SIZE_CHARTS[cat?.sizeChart ?? "shirt"]
}

/** Public listing URL for a category or group slug. */
export function shopHref(slug?: string): string {
  return slug ? `/shop/${slug}` : "/shop"
}
