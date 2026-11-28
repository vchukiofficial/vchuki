"use client"

import { useState } from "react"
import Image from "next/image"
import { ImagePlus, Loader2, Save } from "lucide-react"

export interface DealLook {
  dealHeadline?: string
  dealSubtitle?: string
  dealImage?: string
  dealProductSlugs?: string[]
}

const input = "h-9 w-full rounded-md border bg-white px-3 text-sm outline-none focus:border-[#262C66] focus:ring-2 focus:ring-[#262C66]/10"

/** How one combo offer looks on the app's Deals screen. Everything is optional; blanks fall back to the offer's title/category. */
export function DealPageEditor({ id, title, value, onSaved }: { id: string; title: string; value: DealLook; onSaved: (v: DealLook) => void }) {
  const [v, setV] = useState<DealLook>({ dealHeadline: "", dealSubtitle: "", dealImage: "", dealProductSlugs: [], ...value })
  const [slugs, setSlugs] = useState((value.dealProductSlugs || []).join("\n"))
  const [busy, setBusy] = useState<"" | "upload" | "save">("")
  const [msg, setMsg] = useState("")

  async function upload(file: File) {
    setBusy("upload")
    const fd = new FormData()
    fd.append("file", file)
    try {
      const r = await fetch("/api/upload", { method: "POST", body: fd })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || "Upload failed")
      setV((x) => ({ ...x, dealImage: d.url }))
    } catch (e: any) {
      setMsg(e.message)
    } finally {
      setBusy("")
    }
  }

  async function save() {
    setBusy("save")
    setMsg("")
    const body: DealLook = {
      dealHeadline: (v.dealHeadline || "").trim().slice(0, 40),
      dealSubtitle: (v.dealSubtitle || "").trim().slice(0, 80),
      dealImage: v.dealImage || "",
      dealProductSlugs: slugs.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).slice(0, 20),
    }
    try {
      const r = await fetch(`/api/combo-offers/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      if (!r.ok) throw new Error("Save failed")
      onSaved(body)
      setMsg("Saved — the app shows this on its Deals screen while the offer is live.")
    } catch (e: any) {
      setMsg(e.message)
    } finally {
      setBusy("")
    }
  }

  const headline = (v.dealHeadline || title).toUpperCase()

  return (
    <div className="mt-3 grid gap-4 rounded-lg border bg-white p-4 md:grid-cols-[200px_1fr]">
      {/* mini preview of the app's Deals header */}
      <div className="rounded-md bg-gradient-to-b from-[#0B1647] to-[#04071C] p-3 text-white">
        <div className="flex items-start gap-2">
          <div className="flex-1 font-serif text-[17px] font-semibold leading-tight">{headline}</div>
          <label className="relative block h-[70px] w-[54px] shrink-0 cursor-pointer overflow-hidden rounded-t-full border border-[#E2BC4F] bg-[#0B1647]">
            {v.dealImage ? <Image src={v.dealImage} alt="" fill sizes="54px" className="object-cover" /> : <ImagePlus className="absolute inset-0 m-auto h-4 w-4 text-white/60" />}
            {busy === "upload" && <Loader2 className="absolute inset-0 m-auto h-4 w-4 animate-spin" />}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
        </div>
        <div className="mt-3 inline-flex items-center gap-1 bg-[#E5232E] px-1.5 py-0.5 text-[10.5px] font-bold">● LIVE</div>
        <div className="mt-1 text-[22px] font-bold leading-none text-[#3BE07B]">02<span className="text-[10.5px]">HRS</span> 45<span className="text-[10.5px]">MIN</span></div>
        <div className="mt-2 text-[11px] text-white/70">{v.dealSubtitle || "Subtitle"}</div>
        {v.dealImage && (
          <button onClick={() => setV((x) => ({ ...x, dealImage: "" }))} className="mt-2 text-[12px] text-white/60 underline">
            Remove picture
          </button>
        )}
      </div>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Big headline</span>
            <input className={`${input} mt-1`} value={v.dealHeadline} maxLength={40} placeholder={title} onChange={(e) => setV({ ...v, dealHeadline: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Subtitle</span>
            <input className={`${input} mt-1`} value={v.dealSubtitle} maxLength={80} placeholder="Limited stock" onChange={(e) => setV({ ...v, dealSubtitle: e.target.value })} />
          </label>
        </div>
        <label className="block">
          <span className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Products to show first</span>
          <textarea className={`${input} mt-1 h-20 py-2`} value={slugs} onChange={(e) => setSlugs(e.target.value)} placeholder={"sand-linen-shirt\nolive-short-kurta"} />
          <span className="mt-1 block text-[12.5px] text-muted-foreground">One product slug per line (from vchuki.com/product/&lt;slug&gt;). The rest of the offer&apos;s category follows.</span>
        </label>
        <div className="flex items-center gap-3">
          <button onClick={save} disabled={busy !== ""} className="flex h-9 items-center gap-2 rounded-md bg-[#262C66] px-4 text-sm font-semibold text-white disabled:opacity-50">
            {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save deal page
          </button>
          {msg && <span className="text-[13px] text-muted-foreground">{msg}</span>}
        </div>
      </div>
    </div>
  )
}
