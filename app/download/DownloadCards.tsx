"use client"
import { useEffect, useState } from "react"
import { day, mb, type AndroidRelease } from "@/lib/app-release"

type OS = "android" | "ios" | "other"

function PhoneDownGlyph() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M12 7.5v7M9 11.5l3 3 3-3M10 18.5h4" />
    </svg>
  )
}
function PhoneNotchGlyph() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="3.5" />
      <path d="M10.2 5.2h3.6" strokeWidth="2.4" />
      <path d="M10.5 18.6h3" />
    </svg>
  )
}

export function DownloadCards({ android }: { android: AndroidRelease | null }) {
  const [os, setOs] = useState<OS>("other")
  useEffect(() => {
    const ua = navigator.userAgent
    setOs(/android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : "other")
  }, [])

  const androidCard = (
    <section
      key="a"
      className={`rounded-2xl border p-5 sm:p-6 backdrop-blur ${os === "android" ? "border-[#E2BC4F]/60 bg-white/[0.08]" : "border-white/15 bg-white/[0.05]"}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#3BE07B]/15 text-[#3BE07B]">
          <PhoneDownGlyph />
        </span>
        <div className="flex-1">
          <div className="text-[17px] font-semibold">Android</div>
          <div className="text-xs text-white/60">
            {android ? `Version ${android.version} (build ${android.build}) · ${mb(android.size)} · ${day(android.createdAt)}` : "Coming soon"}
          </div>
        </div>
        {os === "android" && <span className="rounded-full bg-[#3BE07B]/15 px-2.5 py-1 text-[11px] font-semibold text-[#3BE07B]">Your phone</span>}
      </div>

      {android ? (
        <a
          href="/download/android"
          className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#E2BC4F] text-[15px] font-bold tracking-[0.12em] text-[#1A1608] shadow-[0_10px_30px_-10px_rgba(226,188,79,0.7)] transition active:scale-[0.98] hover:brightness-105">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          DOWNLOAD APK
        </a>
      ) : (
        <button disabled className="mt-5 h-14 w-full rounded-xl border border-white/15 text-sm font-semibold tracking-wider text-white/50">
          NOT AVAILABLE YET
        </button>
      )}

      <ol className="mt-5 space-y-2.5 text-[13.5px] leading-relaxed text-white/75">
        {[
          <>Tap <b className="text-white">Download APK</b> and open the file when it finishes.</>,
          <>If asked, allow <b className="text-white">Install unknown apps</b> for your browser or Files app.</>,
          <>Tap <b className="text-white">Install</b>, open VCHUKI and sign in with your vchuki.com account.</>,
        ].map((step, i) => (
          <li key={i} className="flex gap-3">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[#E2BC4F]/50 text-[11px] font-semibold text-[#E2BC4F]">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      {android?.sha256 && <p className="mt-4 break-all text-[10.5px] leading-snug text-white/35">SHA-256: {android.sha256}</p>}
    </section>
  )

  const iosCard = (
    <section key="i" className={`rounded-2xl border p-5 sm:p-6 ${os === "ios" ? "border-[#E2BC4F]/60 bg-white/[0.08]" : "border-white/15 bg-white/[0.05]"}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-white/80">
          <PhoneNotchGlyph />
        </span>
        <div className="flex-1">
          <div className="text-[17px] font-semibold">iPhone</div>
          <div className="text-xs text-white/60">Coming soon</div>
        </div>
        {os === "ios" && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/80">Your phone</span>}
      </div>
      <p className="mt-4 text-[13.5px] leading-relaxed text-white/70">
        The iPhone app is on its way. Until then, the full store works in Safari — add it to your Home Screen for one-tap access.
      </p>
      <a href="/" className="mt-4 flex h-12 w-full items-center justify-center rounded-xl border border-white/25 text-sm font-semibold tracking-[0.1em] text-white transition hover:bg-white/10">
        SHOP ON VCHUKI.COM
      </a>
    </section>
  )

  return <div className="grid gap-4">{os === "ios" ? [iosCard, androidCard] : [androidCard, iosCard]}</div>
}
