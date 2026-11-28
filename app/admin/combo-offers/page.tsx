"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Trash2, Zap, ToggleLeft, ToggleRight, Tag, Smartphone } from "lucide-react"
import { ConfirmDialog } from "@/components/admin/ConfirmDialog"
import { DealPageEditor, type DealLook } from "./DealPageEditor"

interface ComboOffer {
  _id: string
  title: string
  description: string
  discount: number
  categories: string[]
  sizeGroup: string
  minQty: number
  isActive: boolean
  validTo: string
  originalPrice?: number
  sellingPrice?: number
  dealHeadline?: string
  dealSubtitle?: string
  dealImage?: string
  dealProductSlugs?: string[]
}

const CATEGORY_OPTIONS = [
  { value: "full-sleeve-shirt", label: "Full Sleeve Shirt" },
  { value: "half-sleeve-shirt", label: "Half Sleeve Shirt" },
  { value: "full-sleeve-kurta", label: "Full Sleeve Kurta" },
  { value: "half-sleeve-kurta", label: "Half Sleeve Kurta" },
  { value: "linen", label: "Linen" },
  { value: "kurta-full-sleeve", label: "Kurta Full Sleeve" },
  { value: "kurta-half-sleeve", label: "Kurta Half Sleeve" },
]

export default function AdminComboOffersPage() {
  const [offers, setOffers] = useState<ComboOffer[]>([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selectedCats, setSelectedCats] = useState<string[]>([])
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id?: string }>({ open: false })
  const [deleting, setDeleting] = useState(false)
  const [lookOpen, setLookOpen] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/combo-offers")
      .then((r) => r.json())
      .then((d) => { setOffers(d.offers || []); setLoading(false) })
  }, [])

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const originalPrice = Number(fd.get("originalPrice")) || 0
    const discount = Number(fd.get("discount"))
    const sellingPrice = originalPrice > 0 ? Math.round(originalPrice * (1 - discount / 100)) : 0

    const res = await fetch("/api/combo-offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: fd.get("title"),
        description: fd.get("description"),
        discount,
        originalPrice,
        sellingPrice,
        categories: selectedCats,
        sizeGroup: fd.get("sizeGroup"),
        minQty: Number(fd.get("minQty")) || 2,
        validTo: new Date(fd.get("validTo") as string),
        isActive: true,
      }),
    })
    if (res.ok) {
      const offer = await res.json()
      setOffers([offer, ...offers])
      setShowForm(false)
      setSelectedCats([])
    }
  }

  async function toggleActive(id: string, current: boolean) {
    const res = await fetch(`/api/combo-offers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    })
    if (res.ok) {
      setOffers(offers.map((o) => (o._id === id ? { ...o, isActive: !current } : o)))
    }
  }

  async function confirmDelete() {
    if (!deleteDialog.id) return
    setDeleting(true)
    try {
      await fetch(`/api/combo-offers/${deleteDialog.id}`, { method: "DELETE" })
      setOffers(offers.filter((o) => o._id !== deleteDialog.id))
    } finally {
      setDeleting(false)
      setDeleteDialog({ open: false })
    }
  }

  function toggleCategory(cat: string) {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    )
  }

  if (loading) return <div className="text-sm text-muted-foreground">Loading...</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#16161D] flex items-center gap-2">
            <Zap className="h-5 w-5 text-[#262C66]" /> Combo Offers
          </h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            {offers.filter((o) => o.isActive).length} active offers
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)} className="text-[13px] h-8">
          <Plus className="h-3.5 w-3.5 mr-1" /> Create Offer
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="p-4 border bg-card space-y-3 animate-fade-in">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12.5px] text-muted-foreground">Title</label>
              <Input name="title" required className="h-8 text-[13px] mt-1" placeholder="3× Full Sleeve Shirts" />
            </div>
            <div>
              <label className="text-[12.5px] text-muted-foreground">Discount %</label>
              <Input name="discount" type="number" required className="h-8 text-[13px] mt-1" placeholder="15" />
            </div>
            <div>
              <label className="text-[12.5px] text-muted-foreground">Original Price (MRP for combo)</label>
              <Input name="originalPrice" type="number" className="h-8 text-[13px] mt-1" placeholder="₹2,997" />
            </div>
            <div>
              <label className="text-[12.5px] text-muted-foreground">Price Preview</label>
              <div className="h-8 mt-1 flex items-center text-[13px] text-muted-foreground">
                Selling price = MRP - discount%
              </div>
            </div>
            <div className="col-span-2">
              <label className="text-[12.5px] text-muted-foreground">Description (shown to customer)</label>
              <Input name="description" required className="h-8 text-[13px] mt-1" placeholder="Buy 3 Full Sleeve Shirts & save 15%" />
            </div>
            <div>
              <label className="text-[12.5px] text-muted-foreground">Size Group</label>
              <select name="sizeGroup" className="w-full h-8 mt-1 border bg-background px-2 text-[13px]">
                <option value="all">All Sizes</option>
                <option value="S/M/L">S / M / L</option>
                <option value="XL/XXL">XL / XXL</option>
              </select>
            </div>
            <div>
              <label className="text-[12.5px] text-muted-foreground">Min Qty in Cart</label>
              <Input name="minQty" type="number" defaultValue="3" className="h-8 text-[13px] mt-1" />
            </div>
            <div className="col-span-2">
              <label className="text-[12.5px] text-muted-foreground mb-1 block">Applicable Categories</label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => toggleCategory(cat.value)}
                    className={`px-2.5 py-1 text-[12px] border transition-all ${
                      selectedCats.includes(cat.value)
                        ? "border-[#262C66] bg-[#262C66]/10 text-[#262C66] font-medium"
                        : "border-border text-muted-foreground hover:border-[#262C66]/30"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[12.5px] text-muted-foreground">Valid Until (date &amp; time — the app&apos;s countdown ends here)</label>
              <Input name="validTo" type="datetime-local" required className="h-8 text-[13px] mt-1" />
            </div>
            <div className="flex items-end">
              <Button type="submit" size="sm" className="text-[13px] h-7">
                Create Offer
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Offers List */}
      <div className="space-y-2">
        {offers.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border">
            <Zap className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No combo offers yet</p>
            <p className="text-[12px] text-muted-foreground/60 mt-1">Create your first offer to boost sales</p>
          </div>
        ) : (
          offers.map((offer) => {
            const originalPrice = offer.originalPrice || 0
            const sellingPrice = offer.sellingPrice || (originalPrice > 0 ? Math.round(originalPrice * (1 - offer.discount / 100)) : 0)
            const savings = originalPrice - sellingPrice

            return (
              <div
                key={offer._id}
                className={`p-4 border transition-all ${
                  offer.isActive ? "border-[#262C66]/30 bg-[#262C66]/5" : "border-border opacity-60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-medium text-foreground">{offer.title}</h3>
                      <span className="text-[12px] px-1.5 py-0.5 bg-[#262C66]/10 text-[#262C66] font-bold">
                        {offer.discount}% OFF
                      </span>
                      {!offer.isActive && (
                        <span className="text-[12px] px-1.5 py-0.5 bg-muted text-muted-foreground">PAUSED</span>
                      )}
                    </div>
                    <p className="text-[13px] text-muted-foreground mt-0.5">{offer.description}</p>

                    {/* Pricing like Zara */}
                    {originalPrice > 0 && (
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-semibold text-foreground">₹{sellingPrice.toLocaleString()}</span>
                          <span className="text-sm text-muted-foreground line-through">₹{originalPrice.toLocaleString()}</span>
                        </div>
                        <span className="text-[12px] px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold">
                          SAVE ₹{savings.toLocaleString()}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-3 mt-2 text-[12px] text-muted-foreground">
                      <span className="flex items-center gap-1"><Tag className="h-2.5 w-2.5" /> {offer.categories.join(", ")}</span>
                      <span>Size: {offer.sizeGroup}</span>
                      <span>Min Qty: {offer.minQty}</span>
                      <span>Expires: {new Date(offer.validTo).toLocaleDateString("en-IN")}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setLookOpen(lookOpen === offer._id ? null : offer._id)}
                      className={`flex h-7 items-center gap-1.5 rounded-md border px-2 text-[12.5px] transition-colors ${lookOpen === offer._id ? "border-[#262C66] text-[#262C66]" : "text-muted-foreground hover:text-foreground"}`}
                      title="How this offer looks on the app's Deals screen"
                    >
                      <Smartphone className="h-3.5 w-3.5" /> Deal page
                    </button>
                    <button
                      onClick={() => toggleActive(offer._id, offer.isActive)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      title={offer.isActive ? "Pause" : "Activate"}
                    >
                      {offer.isActive ? (
                        <ToggleRight className="h-5 w-5 text-[#262C66]" />
                      ) : (
                        <ToggleLeft className="h-5 w-5" />
                      )}
                    </button>
                    <button
                      onClick={() => setDeleteDialog({ open: true, id: offer._id })}
                      className="text-muted-foreground hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {lookOpen === offer._id && (
                  <DealPageEditor
                    id={offer._id}
                    title={offer.title}
                    value={offer}
                    onSaved={(look: DealLook) => setOffers(offers.map((o) => (o._id === offer._id ? { ...o, ...look } : o)))}
                  />
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={confirmDelete}
        title="Delete Combo Offer?"
        description="This combo offer will be permanently removed. Customers will no longer see this deal."
        confirmText="Delete Offer"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
