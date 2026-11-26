/** Plain, serialisable product shape the storefront sections render. */
export interface SfProduct {
  _id: string
  name: string
  slug: string
  basePrice: number
  comparePrice?: number
  images: string[]
  category: string
  isFeatured?: boolean
  rating?: number
  reviewCount?: number
}

export interface SfReview {
  _id: string
  rating: number
  comment?: string
  images: string[]
  verifiedPurchase: boolean
  userName: string
  product?: { name: string; slug: string; category: string }
}

export interface SfOffer {
  _id: string
  title: string
  discount: number
  validTo: string
  dealHeadline?: string
}

export interface SfTile {
  slug: string
  label: string
  image?: string
}

export const rupee = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`
