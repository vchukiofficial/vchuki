"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import {
  ArrowDown, ArrowUp, Copy, Eye, EyeOff, ImagePlus, Loader2, Plus, RotateCcw, Save, Trash2,
  LayoutTemplate, Rows3, Grid3X3, Newspaper, Megaphone, CalendarClock,
} from "lucide-react"
import { CATEGORIES } from "@/lib/categories"
import {
  LINK_TYPES, SECTION_LABELS, type HeroBanner, type SectionKey, type Storefront,
} from "@/lib/storefront-shared"

const INDIGO = "#262C66"
type Tab = "banners" | "sections" | "tiles" | "editorial" | "ticker"
const TABS: { key: Tab; label: string; icon: typeof Rows3 }[] = [
  { key: "banners", label: "Hero banners", icon: LayoutTemplate },
  { key: "sections", label: "Home sections", icon: Rows3 },
  { key: "tiles", label: "Category tiles", icon: Grid3X3 },
  { key: "editorial", label: "Editorial banner", icon: Newspaper },
  { key: "ticker", label: "Announcement bar", icon: Megaphone },
]

const uid = () => Math.random().toString(36).slice(2, 10)
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "")
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null)
function move<T>(arr: T[], i: number, d: -1 | 1): T[] {
  const j = i + d
  if (j < 0 || j >= arr.length) return arr
  const next = [...arr]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

/** Admin → Storefront: everything about how the shop is presented on the app's home and deal screens. */
export default function StorefrontAdmin() {
  const [saved, setSaved] = useState<Storefront | null>(null)
  const [sf, setSf] = useState<Storefront | null>(null)
  const [tab, setTab] = useState<Tab>("banners")
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null)

  useEffect(() => {
    fetch("/api/admin/storefront")
      .then((r) => r.json())
      .then((d) => {
        setSaved(d.storefront)
        setSf(d.storefront)
      })
      .catch(() => setMsg({ tone: "err", text: "Could not load the storefront settings." }))
  }, [])

  const dirty = useMemo(() => JSON.stringify(sf) !== JSON.stringify(saved), [sf, saved])
  const patch = useCallback((p: Partial<Storefront>) => setSf((s) => (s ? { ...s, ...p } : s)), [])

  async function save() {
    if (!sf) return
    setSaving(true)
    setMsg(null)
    try {
      const r = await fetch("/api/admin/storefront", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storefront: { ...sf, announcements: sf.announcements.map((a) => a.trim()).filter(Boolean) } }) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || "Save failed")
      setSaved(d.storefront)
      setSf(d.storefront)
      setMsg({ tone: "ok", text: "Saved. The app picks this up the next time it loads the home screen." })
    } catch (e: any) {
      setMsg({ tone: "err", text: e.message })
    } finally {
      setSaving(false)
    }
  }

  if (!sf) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading storefront…
      </div>
    )
  }

  return (
    <div className="pb-28">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#B08A2E]">Marketing</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Storefront</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            What shoppers see on the app&apos;s home and deal screens — banners, section order, category pictures and the announcement bar.
          </p>
        </div>
      </header>

      <nav className="mt-6 flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-[13px] transition ${
              tab === t.key ? "border-[#262C66] font-semibold text-[#262C66]" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}>
            <t.icon className="h-4 w-4" strokeWidth={1.6} />
            {t.label}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "banners" && <Banners items={sf.heroBanners} onChange={(heroBanners) => patch({ heroBanners })} />}
        {tab === "sections" && <Sections items={sf.sections} onChange={(sections) => patch({ sections })} />}
        {tab === "tiles" && <Tiles items={sf.categoryTiles} onChange={(categoryTiles) => patch({ categoryTiles })} />}
        {tab === "editorial" && <Editorial value={sf.editorial} onChange={(editorial) => patch({ editorial })} />}
        {tab === "ticker" && <Ticker items={sf.announcements} onChange={(announcements) => patch({ announcements })} />}
      </div>

      {/* sticky save bar */}
      <div className={`fixed bottom-0 left-0 right-0 z-40 border-t bg-white/95 backdrop-blur transition md:left-56 ${dirty || msg ? "translate-y-0" : "pointer-events-none translate-y-full opacity-0"}`}>
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <p className={`flex-1 text-sm ${msg?.tone === "err" ? "text-red-600" : msg?.tone === "ok" && !dirty ? "text-emerald-700" : "text-muted-foreground"}`}>
            {dirty ? "You have unsaved changes." : msg?.text}
          </p>
          {dirty && (
            <button onClick={() => { setSf(saved); setMsg(null) }} className="flex h-10 items-center gap-2 rounded-md border px-4 text-sm hover:bg-muted">
              <RotateCcw className="h-4 w-4" /> Discard
            </button>
          )}
          <button
            onClick={save}
            disabled={!dirty || saving}
            className="flex h-10 items-center gap-2 rounded-md px-5 text-sm font-semibold text-white disabled:opacity-40"
            style={{ background: INDIGO }}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
          </button>
        </div>
      </div>
    </div>
  )
}

/* ───────────────── shared bits ───────────────── */

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  )
}
const input = "h-10 w-full rounded-md border bg-white px-3 text-sm outline-none focus:border-[#262C66] focus:ring-2 focus:ring-[#262C66]/10"

function ImagePicker({ value, onChange, aspect = "aspect-[4/5]" }: { value: string; onChange: (url: string) => void; aspect?: string }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  async function upload(file: File) {
    setBusy(true)
    setErr("")
    const fd = new FormData()
    fd.append("file", file)
    try {
      const r = await fetch("/api/upload", { method: "POST", body: fd })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || "Upload failed")
      onChange(d.url)
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <label className={`group relative block ${aspect} w-full cursor-pointer overflow-hidden rounded-md border border-dashed bg-[#F2F2F5]`}>
        {value ? (
          <Image src={value} alt="" fill sizes="320px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground">
            <ImagePlus className="h-5 w-5" /> Upload image
          </span>
        )}
        {value && <span className="absolute inset-x-0 bottom-0 bg-black/55 py-1.5 text-center text-[11px] text-white opacity-0 transition group-hover:opacity-100">Replace</span>}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="h-5 w-5 animate-spin" />
          </span>
        )}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {err && <p className="mt-1 text-[11px] text-red-600">{err}</p>}
      {value && (
        <button onClick={() => onChange("")} className="mt-1 text-[11px] text-muted-foreground underline">
          Remove image
        </button>
      )}
    </div>
  )
}

function LinkFields({ linkType, linkValue, onChange }: { linkType: (typeof LINK_TYPES)[number]; linkValue: string; onChange: (p: { linkType?: (typeof LINK_TYPES)[number]; linkValue?: string }) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Opens">
        <select className={input} value={linkType} onChange={(e) => onChange({ linkType: e.target.value as any, linkValue: "" })}>
          <option value="shop">All products</option>
          <option value="category">A category</option>
          <option value="product">A product</option>
          <option value="deals">Deals screen</option>
          <option value="url">A website page</option>
        </select>
      </Field>
      {linkType === "category" && (
        <Field label="Category">
          <select className={input} value={linkValue} onChange={(e) => onChange({ linkValue: e.target.value })}>
            <option value="">Choose…</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </Field>
      )}
      {linkType === "product" && (
        <Field label="Product slug" hint="From the product URL: vchuki.com/product/<slug>">
          <input className={input} value={linkValue} onChange={(e) => onChange({ linkValue: e.target.value.trim() })} placeholder="sand-linen-shirt" />
        </Field>
      )}
      {linkType === "url" && (
        <Field label="Page path" hint="Starts with /, e.g. /about">
          <input className={input} value={linkValue} onChange={(e) => onChange({ linkValue: e.target.value.trim() })} placeholder="/about" />
        </Field>
      )}
    </div>
  )
}

function IconBtn({ title, onClick, disabled, children, danger }: { title: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; danger?: boolean }) {
  return (
    <button title={title} aria-label={title} onClick={onClick} disabled={disabled} className={`grid h-8 w-8 place-items-center rounded-md border bg-white transition disabled:opacity-30 ${danger ? "hover:border-red-300 hover:text-red-600" : "hover:bg-muted"}`}>
      {children}
    </button>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-6 w-11 rounded-full transition ${on ? "bg-[#262C66]" : "bg-zinc-300"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  )
}

/* ───────────────── Hero banners ───────────────── */

function bannerState(b: HeroBanner): { label: string; cls: string } {
  const now = Date.now()
  if (!b.active) return { label: "Off", cls: "bg-zinc-100 text-zinc-600" }
  if (!b.image) return { label: "Needs image", cls: "bg-amber-100 text-amber-800" }
  if (b.startsAt && Date.parse(b.startsAt) > now) return { label: "Scheduled", cls: "bg-blue-100 text-blue-800" }
  if (b.endsAt && Date.parse(b.endsAt) <= now) return { label: "Ended", cls: "bg-zinc-100 text-zinc-600" }
  return { label: "Live", cls: "bg-emerald-100 text-emerald-800" }
}

function BannerPreview({ b }: { b: HeroBanner }) {
  return (
    <div className="relative aspect-[1/1.02] w-full overflow-hidden rounded-md bg-[#1E2350]">
      {b.image && <Image src={b.image} alt="" fill sizes="320px" className="object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-r from-[#080A1E]/75 via-[#080A1E]/25 to-transparent" />
      <div className="absolute bottom-4 left-4 right-10 text-white">
        {b.kicker && <div className="text-[9px] font-semibold tracking-[0.2em]">{b.kicker}</div>}
        <div className="mt-1 whitespace-pre-line text-[22px] font-bold leading-[1.05]">{b.title || "Your headline"}</div>
        <div className="mt-2 h-0.5 w-8 bg-[#E2BC4F]" />
        {b.subtitle && <div className="mt-2 text-[10px] text-white/85">{b.subtitle}</div>}
        <span className="mt-3 inline-block rounded-full bg-[#E2BC4F] px-3 py-1 text-[9px] font-bold tracking-wider text-[#1A1608]">{b.ctaLabel || "SHOP NOW"}</span>
      </div>
    </div>
  )
}

function Banners({ items, onChange }: { items: HeroBanner[]; onChange: (v: HeroBanner[]) => void }) {
  const set = (i: number, p: Partial<HeroBanner>) => onChange(items.map((b, k) => (k === i ? { ...b, ...p } : b)))
  const blank: HeroBanner = { id: uid(), active: true, image: "", kicker: "NEW SEASON", title: "LINEN\nTHAT BREATHES", subtitle: "", ctaLabel: "SHOP NOW", linkType: "shop", linkValue: "", startsAt: null, endsAt: null }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2BC4F]/40 bg-[#FBF4DF] px-4 py-3 text-[13px] text-[#5A4712]">
        <span>Banners show in this order. With no live banners, the app falls back to automatic banners built from your products.</span>
        <button onClick={() => onChange([...items, { ...blank, id: uid() }])} className="flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold text-white" style={{ background: INDIGO }}>
          <Plus className="h-4 w-4" /> Add banner
        </button>
      </div>
      {!items.length && <p className="py-10 text-center text-sm text-muted-foreground">No banners yet.</p>}
      {items.map((b, i) => {
        const st = bannerState(b)
        return (
          <div key={b.id} className="grid gap-5 rounded-lg border bg-white p-4 md:grid-cols-[220px_1fr]">
            <div className="space-y-2">
              <BannerPreview b={b} />
              <ImagePicker value={b.image} onChange={(image) => set(i, { image })} aspect="aspect-[3/1]" />
              <p className="text-[11px] text-muted-foreground">Portrait or square photo, at least 1080px wide. Keep the left side calm — text sits there.</p>
            </div>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">Banner {i + 1}</span>
                <span className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${st.cls}`}>{st.label}</span>
                <div className="ml-auto flex items-center gap-1.5">
                  <Toggle on={b.active} onChange={(active) => set(i, { active })} label="Show this banner" />
                  <IconBtn title="Move up" onClick={() => onChange(move(items, i, -1))} disabled={i === 0}><ArrowUp className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Move down" onClick={() => onChange(move(items, i, 1))} disabled={i === items.length - 1}><ArrowDown className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Duplicate" onClick={() => onChange([...items.slice(0, i + 1), { ...b, id: uid(), active: false }, ...items.slice(i + 1)])}><Copy className="h-4 w-4" /></IconBtn>
                  <IconBtn title="Delete" danger onClick={() => confirm("Delete this banner?") && onChange(items.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></IconBtn>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Small line above"><input className={input} value={b.kicker} maxLength={60} onChange={(e) => set(i, { kicker: e.target.value })} /></Field>
                <Field label="Button text"><input className={input} value={b.ctaLabel} maxLength={24} onChange={(e) => set(i, { ctaLabel: e.target.value })} /></Field>
              </div>
              <Field label="Headline" hint="Press Enter for a second line. Short, uppercase reads best.">
                <textarea className={`${input} h-[68px] py-2`} value={b.title} maxLength={80} onChange={(e) => set(i, { title: e.target.value })} />
              </Field>
              <Field label="Subtitle"><input className={input} value={b.subtitle} maxLength={140} onChange={(e) => set(i, { subtitle: e.target.value })} /></Field>
              <LinkFields linkType={b.linkType} linkValue={b.linkValue} onChange={(p) => set(i, p)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Starts (optional)"><input type="datetime-local" className={input} value={toLocal(b.startsAt)} onChange={(e) => set(i, { startsAt: fromLocal(e.target.value) })} /></Field>
                <Field label="Ends (optional)"><input type="datetime-local" className={input} value={toLocal(b.endsAt)} onChange={(e) => set(i, { endsAt: fromLocal(e.target.value) })} /></Field>
              </div>
              {(b.startsAt || b.endsAt) && (
                <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><CalendarClock className="h-3.5 w-3.5" /> Shown only inside this window (your local time).</p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ───────────────── Home sections ───────────────── */

function Sections({ items, onChange }: { items: Storefront["sections"]; onChange: (v: Storefront["sections"]) => void }) {
  const set = (i: number, p: Partial<Storefront["sections"][number]>) => onChange(items.map((s, k) => (k === i ? { ...s, ...p } : s)))
  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <div className="border-b bg-[#F7F7FA] px-4 py-3 text-[13px] text-muted-foreground">Top to bottom, as on the app&apos;s home screen. Hidden sections are skipped.</div>
      {items.map((s, i) => {
        const meta = SECTION_LABELS[s.key as SectionKey]
        return (
          <div key={s.key} className={`flex flex-wrap items-center gap-3 border-b px-4 py-3 last:border-0 ${s.visible ? "" : "bg-zinc-50"}`}>
            <span className="w-6 text-center text-xs font-semibold text-muted-foreground">{i + 1}</span>
            <div className="min-w-[180px] flex-1">
              <div className={`text-sm font-medium ${s.visible ? "" : "text-muted-foreground line-through"}`}>{meta.label}</div>
              <div className="text-[11px] text-muted-foreground">{meta.hint}</div>
            </div>
            {meta.defaultTitle && (
              <input className={`${input.replace("w-full", "")} h-9 w-full shrink-0 sm:w-56`} value={s.title} placeholder={meta.defaultTitle} maxLength={60} onChange={(e) => set(i, { title: e.target.value })} aria-label={`${meta.label} title`} />
            )}
            <button onClick={() => set(i, { visible: !s.visible })} className="flex h-8 items-center gap-1.5 rounded-md border bg-white px-2.5 text-xs hover:bg-muted">
              {s.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} {s.visible ? "Shown" : "Hidden"}
            </button>
            <IconBtn title="Move up" onClick={() => onChange(move(items, i, -1))} disabled={i === 0}><ArrowUp className="h-4 w-4" /></IconBtn>
            <IconBtn title="Move down" onClick={() => onChange(move(items, i, 1))} disabled={i === items.length - 1}><ArrowDown className="h-4 w-4" /></IconBtn>
          </div>
        )
      })}
    </div>
  )
}

/* ───────────────── Category tiles ───────────────── */

function Tiles({ items, onChange }: { items: Storefront["categoryTiles"]; onChange: (v: Storefront["categoryTiles"]) => void }) {
  const set = (i: number, p: Partial<Storefront["categoryTiles"][number]>) => onChange(items.map((t, k) => (k === i ? { ...t, ...p } : t)))
  const unused = CATEGORIES.filter((c) => !items.some((t) => t.slug === c.slug))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2BC4F]/40 bg-[#FBF4DF] px-4 py-3 text-[13px] text-[#5A4712]">
        <span>Used for the category rail and the “Shop by category” grid. Leave empty to use automatic tiles from product photos.</span>
        {!!unused.length && (
          <select
            className="h-9 rounded-md border bg-white px-2 text-[13px]"
            value=""
            onChange={(e) => {
              const c = CATEGORIES.find((x) => x.slug === e.target.value)
              if (c) onChange([...items, { slug: c.slug, label: c.shortName || c.name, image: "" }])
            }}>
            <option value="">+ Add a category…</option>
            {unused.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((t, i) => (
          <div key={t.slug} className="rounded-lg border bg-white p-3">
            <ImagePicker value={t.image} onChange={(image) => set(i, { image })} aspect="aspect-square" />
            <input className={`${input} mt-2 h-9`} value={t.label} maxLength={40} onChange={(e) => set(i, { label: e.target.value })} aria-label="Tile label" />
            <div className="mt-1 truncate text-[11px] text-muted-foreground">{CATEGORIES.find((c) => c.slug === t.slug)?.name || t.slug}</div>
            <div className="mt-2 flex gap-1.5">
              <IconBtn title="Move left" onClick={() => onChange(move(items, i, -1))} disabled={i === 0}><ArrowUp className="h-4 w-4 -rotate-90" /></IconBtn>
              <IconBtn title="Move right" onClick={() => onChange(move(items, i, 1))} disabled={i === items.length - 1}><ArrowDown className="h-4 w-4 -rotate-90" /></IconBtn>
              <IconBtn title="Remove" danger onClick={() => onChange(items.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></IconBtn>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ───────────────── Editorial ───────────────── */

function Editorial({ value, onChange }: { value: Storefront["editorial"]; onChange: (v: Storefront["editorial"]) => void }) {
  const set = (p: Partial<Storefront["editorial"]>) => onChange({ ...value, ...p })
  return (
    <div className="grid gap-6 rounded-lg border bg-white p-4 md:grid-cols-[260px_1fr]">
      <div>
        <div className="relative aspect-square overflow-hidden rounded-md bg-[#E9DFD2]">
          {value.image && <Image src={value.image} alt="" fill sizes="260px" className="object-cover" style={{ right: "38%" }} />}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#E9DFD2]/60 to-[#E9DFD2]" />
          <div className="absolute right-3 top-1/4 w-[42%] text-[#3B2C20]">
            <div className="text-[8px] font-medium tracking-[0.25em]">{value.kicker}</div>
            <div className="mt-1 whitespace-pre-line text-[22px] font-bold leading-none">{value.title}</div>
            <div className="mt-2 whitespace-pre-line text-[9px]">{value.body}</div>
            <div className="mt-2 text-[10px] font-medium underline">{value.ctaLabel}</div>
          </div>
        </div>
        <div className="mt-2"><ImagePicker value={value.image} onChange={(image) => set({ image })} aspect="aspect-[3/1]" /></div>
      </div>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Small line above"><input className={input} value={value.kicker} maxLength={40} onChange={(e) => set({ kicker: e.target.value })} /></Field>
          <Field label="Link text"><input className={input} value={value.ctaLabel} maxLength={24} onChange={(e) => set({ ctaLabel: e.target.value })} /></Field>
        </div>
        <Field label="Headline" hint="Enter for a new line"><textarea className={`${input} h-[68px] py-2`} value={value.title} maxLength={40} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label="Body"><textarea className={`${input} h-[68px] py-2`} value={value.body} maxLength={160} onChange={(e) => set({ body: e.target.value })} /></Field>
        <LinkFields linkType={value.linkType} linkValue={value.linkValue} onChange={(p) => set(p)} />
      </div>
    </div>
  )
}

/* ───────────────── Ticker ───────────────── */

function Ticker({ items, onChange }: { items: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-md bg-[#262C66] py-2.5 text-center text-[13px] text-white">{items.join("   •   ") || "—"}</div>
      <div className="space-y-2 rounded-lg border bg-white p-4">
        {items.map((a, i) => (
          <div key={i} className="flex items-center gap-2">
            <input className={input} value={a} maxLength={120} onChange={(e) => onChange(items.map((x, k) => (k === i ? e.target.value : x)))} />
            <IconBtn title="Move up" onClick={() => onChange(move(items, i, -1))} disabled={i === 0}><ArrowUp className="h-4 w-4" /></IconBtn>
            <IconBtn title="Remove" danger onClick={() => onChange(items.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></IconBtn>
          </div>
        ))}
        {items.length < 8 && (
          <button onClick={() => onChange([...items, ""])} className="flex h-9 items-center gap-1.5 text-[13px] font-medium text-[#262C66]">
            <Plus className="h-4 w-4" /> Add message
          </button>
        )}
        <p className="text-[11px] text-muted-foreground">Only promises you keep — e.g. “Cash on delivery across India”. The app adds free-shipping and Jodhpur lines automatically.</p>
      </div>
    </div>
  )
}
