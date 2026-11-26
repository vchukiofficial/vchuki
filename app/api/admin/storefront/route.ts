import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { ZodError } from "zod"
import { sessionFor } from "@/lib/mobileAuth"
import connectDB from "@/lib/mongodb"
import Storefront from "@/models/Storefront"
import { getStorefront, normalize } from "@/lib/storefront"

export const dynamic = "force-dynamic"

async function admin(request: NextRequest) {
  const session = await sessionFor(request)
  return session && session.user.role === "admin" ? session : null
}

/** Admin: the full storefront config, including switched-off and scheduled banners. */
export async function GET(request: NextRequest) {
  if (!(await admin(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  return NextResponse.json({ storefront: await getStorefront() })
}

/** Admin: replace the storefront config. Body: { storefront }. Validated; unknown fields dropped. */
export async function PUT(request: NextRequest) {
  const session = await admin(request)
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  let data
  try {
    const body = await request.json()
    data = normalize(body?.storefront)
  } catch (e) {
    const msg = e instanceof ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).slice(0, 5).join("; ") : "Invalid request"
    return NextResponse.json({ error: msg }, { status: 400 })
  }
  await connectDB()
  await Storefront.findOneAndUpdate(
    { key: "home" },
    { $set: { data, updatedBy: session.user.email || session.user.id } },
    { upsert: true, new: true },
  )
  revalidatePath("/")
  return NextResponse.json({ storefront: data })
}
