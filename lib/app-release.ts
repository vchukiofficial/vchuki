import { head } from "@vercel/blob"

/**
 * The latest Android build of the VCHUKI app.
 * GitHub Actions (.github/workflows/mobile-android.yml → scripts/publish-apk.mjs) uploads the APK to Vercel Blob
 * and then writes this small JSON file, so the website needs no database table for it.
 */
export const LATEST_ANDROID_PATH = "app/android/latest.json"

export interface AndroidRelease {
  version: string
  build: number
  commit: string
  url: string
  fileName: string
  size: number
  sha256: string
  notes?: string
  createdAt: string
}

export async function getLatestAndroid(): Promise<AndroidRelease | null> {
  try {
    const meta = await head(LATEST_ANDROID_PATH)
    const res = await fetch(`${meta.url}?v=${meta.uploadedAt.getTime()}`, { next: { revalidate: 60 } })
    if (!res.ok) return null
    const r = (await res.json()) as AndroidRelease
    return r?.url ? r : null
  } catch {
    return null // nothing published yet, or Blob not configured
  }
}

export const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
