import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import QRCode from "qrcode"
import { getLatestAndroid } from "@/lib/app-release"
import { DownloadCards } from "./DownloadCards"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Get the VCHUKI app",
  description: "Download the VCHUKI app for Android — linen shirts and short kurtas from Jodhpur, live deals and order tracking.",
  alternates: { canonical: "/download" },
  openGraph: { title: "Get the VCHUKI app", description: "Linen from Jodhpur, in your pocket.", url: "https://vchuki.com/download" },
}

export const viewport = { themeColor: "#04071C" }

const PERKS = [
  { title: "Live deals", body: "Countdown offers, first on the app" },
  { title: "Saved & recent", body: "Pick up right where you left" },
  { title: "Order tracking", body: "Every step, from Jodhpur to you" },
]

export default async function DownloadPage() {
  const android = await getLatestAndroid()
  const qr = await QRCode.toString("https://vchuki.com/download", {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#04071C", light: "#FFFFFF" },
  })

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#04071C] font-sans text-white">
      {/* indigo wash + faint gold horizon */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_15%_0%,rgba(56,90,235,0.35),transparent_60%),radial-gradient(70%_50%_at_100%_100%,rgba(226,188,79,0.10),transparent_60%)]" />

      <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 sm:px-8 md:grid-cols-[1.05fr_0.95fr] md:items-center md:gap-14 md:pt-14">
        <div>
          <Link href="/" className="inline-flex flex-col items-center gap-1.5" aria-label="VCHUKI home">
            <Image src="/download/mark-light.png" alt="" width={34} height={33} priority />
            <span className="text-[11px] font-semibold tracking-[0.32em]">VCHUKI</span>
          </Link>

          <p className="mt-8 text-[11.5px] font-semibold tracking-[0.3em] text-[#E2BC4F]">THE VCHUKI APP</p>
          <h1 className="mt-3 font-display text-[40px] leading-[1.08] sm:text-[52px]">
            Linen from Jodhpur,
            <br />
            <span className="italic text-white/90">in your pocket.</span>
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">
            Shop shirts and short kurtas, catch live deals before they end, and track every order. Same account as the website.
          </p>

          <div className="mt-8 max-w-md">
            <DownloadCards android={android} />
          </div>

          <ul className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {PERKS.map((p) => (
              <li key={p.title} className="border-l border-[#E2BC4F]/40 pl-3">
                <div className="text-[13px] font-semibold">{p.title}</div>
                <div className="mt-0.5 text-[11.5px] leading-snug text-white/55">{p.body}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col items-center gap-8">
          <PhoneMock />
          {/* desktop visitors: scan to open this page on the phone */}
          <div className="hidden items-center gap-4 rounded-2xl border border-white/15 bg-white/[0.05] p-4 md:flex">
            <div className="h-[104px] w-[104px] rounded-lg bg-white p-2" dangerouslySetInnerHTML={{ __html: qr }} />
            <div className="max-w-[180px]">
              <div className="text-sm font-semibold">On a computer?</div>
              <p className="mt-1 text-xs leading-relaxed text-white/60">Scan with your phone camera to download the app there.</p>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative border-t border-white/10 px-5 py-6 text-center text-xs text-white/45">
        Handcrafted in Jodhpur · <Link href="/" className="underline underline-offset-2 hover:text-white">Shop on vchuki.com</Link> ·{" "}
        <Link href="/contact" className="underline underline-offset-2 hover:text-white">Need help?</Link>
      </footer>
    </main>
  )
}

/** A small, honest sketch of the app's home screen — real product photos from /public, no fake numbers. */
function PhoneMock() {
  return (
    <div aria-hidden className="relative w-[250px] rotate-[-4deg] sm:w-[280px] md:rotate-[-6deg]">
      <div className="absolute -inset-6 rounded-[56px] bg-[#385AEB]/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-[42px] border-[7px] border-[#151A3D] bg-white shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)]">
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <div className="flex flex-col items-center">
            <Image src="/download/mark-dark.png" alt="" width={18} height={17} />
            <span className="mt-0.5 text-[6.5px] font-semibold tracking-[0.25em] text-[#262C66]">VCHUKI</span>
          </div>
          <div className="flex gap-2.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-3.5 w-3.5 rounded-full border-[1.5px] border-[#262C66]" />
            ))}
          </div>
        </div>
        <div className="bg-[#262C66] py-1.5 text-center text-[7.5px] font-medium tracking-wide text-white">Free shipping above ₹1,599 • Cash on delivery</div>
        <div className="relative h-[200px] bg-[#1E2350] sm:h-[220px]">
          <Image src="/Beige.png" alt="" fill sizes="280px" className="object-cover opacity-90" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#080A1E]/80 to-transparent" />
          <div className="absolute bottom-4 left-4">
            <div className="text-[7px] font-semibold tracking-[0.2em]">NEW SEASON</div>
            <div className="mt-1 text-[22px] font-bold leading-[1.02]">
              LINEN
              <br />
              THAT BREATHES
            </div>
            <div className="mt-2 inline-block rounded-full bg-[#E2BC4F] px-3 py-1 text-[7px] font-bold tracking-wider text-[#1A1608]">SHOP NOW</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-2.5">
          {["/skyblue.png", "/shortsleevolivegreenshortkurta.png"].map((src) => (
            <div key={src} className="border border-[#E5E5EB]">
              <div className="relative h-[92px] bg-[#F2F2F5]">
                <Image src={src} alt="" fill sizes="140px" className="object-cover" />
                <span className="absolute left-0 top-1.5 bg-[#E2BC4F] px-1.5 py-0.5 text-[5.5px] font-semibold tracking-wider text-[#1A1608]">BESTSELLER</span>
              </div>
              <div className="space-y-1 p-1.5">
                <div className="h-1.5 w-4/5 rounded bg-[#E5E5EB]" />
                <div className="h-1.5 w-2/5 rounded bg-[#16161D]/70" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-around border-t border-[#E5E5EB] py-2.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded ${i === 0 ? "bg-[#262C66]" : i === 2 ? "bg-[#E2BC4F]" : "bg-[#C9CAD6]"}`} />
          ))}
        </div>
      </div>
    </div>
  )
}
