import { NextResponse } from "next/server"
import { getLatestAndroid } from "@/lib/app-release"

export const dynamic = "force-dynamic"

/** Stable link to the newest APK: vchuki.com/download/android → the current file in Vercel Blob. */
export async function GET() {
  const r = await getLatestAndroid()
  if (!r) return new NextResponse("The VCHUKI Android app is not available yet.", { status: 404, headers: { "Cache-Control": "no-store" } })
  return NextResponse.redirect(r.url, { status: 302, headers: { "Cache-Control": "no-store" } })
}
