// Publishes a built APK to Vercel Blob so https://vchuki.com/download serves it.
// Used by .github/workflows/mobile-android.yml. Needs BLOB_READ_WRITE_TOKEN (same value as on Vercel).
// Usage: node publish-apk.mjs <apk-path> <version> <build-number> <commit> [notes]
import { put } from "@vercel/blob"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { basename } from "node:path"

const [apk, version, build, commit, notes = ""] = process.argv.slice(2)
if (!apk || !version || !build || !commit) throw new Error("usage: publish-apk.mjs <apk> <version> <build> <commit> [notes]")
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.log("BLOB_READ_WRITE_TOKEN not set: not publishing to vchuki.com/download.")
  process.exit(0)
}

const data = await readFile(apk)
const sha256 = createHash("sha256").update(data).digest("hex")
const fileName = basename(apk)

// 1) the APK itself, under a unique name so an old link never changes under someone mid-download
const file = await put(`app/android/${fileName}`, data, {
  access: "public",
  addRandomSuffix: false,
  allowOverwrite: true,
  multipart: true,
  contentType: "application/vnd.android.package-archive",
})

// 2) the pointer the website reads — short cache so a new build shows up within a minute
const release = {
  version, build: Number(build), commit, url: file.url, fileName, size: data.length, sha256,
  notes: notes.split("\n")[0].slice(0, 300), createdAt: new Date().toISOString(),
}
await put("app/android/latest.json", JSON.stringify(release, null, 2), {
  access: "public", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60, contentType: "application/json",
})
console.log(`Published ${fileName} (${(data.length / 1048576).toFixed(1)} MB) → ${file.url}`)
