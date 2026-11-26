import { NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import Product from "@/models/Product"
import HeroVideo from "@/models/HeroVideo"
import ComboOffer from "@/models/ComboOffer"
import Blog from "@/models/Blog"
import Review from "@/models/Review"
import "@/models/User"
import { ANNOUNCEMENTS, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE, COD_FEE, DELIVERY_DAYS, DEFAULT_FABRIC, BUSINESS } from "@/lib/constants"
import { isUpiConfigured } from "@/lib/upi"
import { getStorefront, publicStorefront } from "@/lib/storefront"

export const dynamic = "force-dynamic"

/** Home screen feed + the store rules the app must agree with (fees, thresholds). */
export async function GET() {
  await connectDB()
  const now = new Date()
  const [featured, latest, videos, offers, journal, reviews, storefront] = await Promise.all([
    Product.find({ isActive: true, isFeatured: true }).sort({ createdAt: -1 }).limit(10).lean(),
    Product.find({ isActive: true }).sort({ createdAt: -1 }).limit(10).lean(),
    HeroVideo.find({
      isActive: true,
      $and: [
        { $or: [{ scheduledStart: { $exists: false } }, { scheduledStart: null }, { scheduledStart: { $lte: now } }] },
        { $or: [{ scheduledEnd: { $exists: false } }, { scheduledEnd: null }, { scheduledEnd: { $gte: now } }] },
      ],
    }).sort({ order: 1 }).lean(),
    ComboOffer.find({ isActive: true, validTo: { $gt: now } }).sort({ createdAt: -1 }).lean(),
    Blog.find({ isPublished: true }).sort({ createdAt: -1 }).limit(4).select("title slug excerpt coverImage readTime category createdAt").lean(),
    // "Loved by customers" rail: approved reviews, featured first, 4★+ only
    Review.find({ status: "approved", rating: { $gte: 4 } })
      .sort({ featured: -1, createdAt: -1 })
      .limit(8)
      .populate("user", "name")
      .populate("product", "name slug category")
      .lean(),
    getStorefront(),
  ])
  const sf = publicStorefront(storefront, now)

  return NextResponse.json({
    heroVideos: videos.map((v: any) => ({ _id: v._id, title: v.title, url: v.url })),
    featured,
    latest,
    comboOffers: offers.map((o: any) => ({
      _id: o._id, title: o.title, description: o.description, discount: o.discount,
      categories: o.categories, sizeGroup: o.sizeGroup, minQty: o.minQty,
      originalPrice: o.originalPrice, sellingPrice: o.sellingPrice, validFrom: o.validFrom, validTo: o.validTo,
      dealHeadline: o.dealHeadline || "", dealSubtitle: o.dealSubtitle || "", dealImage: o.dealImage || "", dealProductSlugs: o.dealProductSlugs || [],
    })),
    reviews: reviews
      .filter((r: any) => r.product)
      .map((r: any) => ({
        _id: r._id,
        rating: r.rating,
        comment: r.comment,
        images: r.images || [],
        verifiedPurchase: !!r.verifiedPurchase,
        // First name only — never show a customer's full name in a public rail
        userName: String(r.user?.name || "VCHUKI customer").trim().split(/\s+/)[0],
        product: { name: r.product.name, slug: r.product.slug, category: r.product.category },
      })),
    journal,
    storefront: sf,
    config: {
      announcements: sf.announcements.length ? sf.announcements : ANNOUNCEMENTS,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      shippingFee: SHIPPING_FEE,
      codFee: COD_FEE,
      deliveryDays: DELIVERY_DAYS,
      defaultFabric: DEFAULT_FABRIC,
      upiEnabled: isUpiConfigured(),
      supportEmail: BUSINESS.email.support,
      supportPhone: BUSINESS.phone,
      instagram: BUSINESS.social.instagram,
      siteUrl: BUSINESS.domain,
    },
  })
}
