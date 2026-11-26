import connectDB from "@/lib/mongodb"
import Storefront from "@/models/Storefront"
import { normalize, type Storefront as StorefrontData } from "@/lib/storefront-shared"

export * from "@/lib/storefront-shared"

export async function getStorefront(): Promise<StorefrontData> {
  await connectDB()
  const doc = await Storefront.findOne({ key: "home" }).lean<{ data?: unknown }>()
  try {
    return normalize(doc?.data)
  } catch {
    return normalize({}) // a bad saved document must never take the shop down
  }
}

