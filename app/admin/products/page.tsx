"use client"

import { GROUPS, categoriesInGroup } from "@/lib/categories"
import { useEffect, useState } from "react"
import { useAdminStore } from "@/store/adminStore"
import { StatusBadge, FileUpload, SectionHeader, EmptyState } from "@/components/admin/ui"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Trash2, Star, Search, Package, X, Palette, Image as ImageIcon, Download, Pencil } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { exportToExcel } from "@/lib/admin/exportExcel"
import { ConfirmDialog } from "@/components/admin/ConfirmDialog"

const PRESET_COLORS = [
  { name: "Desert Sand", hex: "#E2BC4F" },
  { name: "Royal Indigo", hex: "#3D5A80" },
  { name: "Sage", hex: "#6B7C5E" },
  { name: "Rust Earth", hex: "#8B4513" },
  { name: "Ivory Cream", hex: "#FFFFFF" },
  { name: "Midnight Black", hex: "#1A1A1A" },
  { name: "Charcoal", hex: "#36454F" },
  { name: "Ocean Blue", hex: "#4A90D9" },
  { name: "Olive", hex: "#556B2F" },
  { name: "Heritage Gold", hex: "#262C66" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Navy", hex: "#1B2A4A" },
  { name: "Maroon", hex: "#800000" },
  { name: "Sky Blue", hex: "#87CEEB" },
  { name: "Dusty Rose", hex: "#DCAE96" },
]

const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"]

interface VariantRow {
  color: string
  hex: string
  sizes: { size: string; stock: number }[]
  images: string[]
}

export default function AdminProductsPage() {
  const { products, loading, fetchProducts, deleteProduct, updateProduct, createProduct } = useAdminStore()
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [showForm, setShowForm] = useState(false)
  const [formImages, setFormImages] = useState<string[]>([])
  const [mainImage, setMainImage] = useState("")
  const [variants, setVariants] = useState<VariantRow[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; type: "single" | "bulk"; id?: string }>({ open: false, type: "single" })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => { fetchProducts() }, [fetchProducts])

  function toggleSelect(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  function toggleAll() {
    const ids = filtered.slice(0, 40).map(p => p._id)
    if (selected.size === ids.length) setSelected(new Set())
    else setSelected(new Set(ids))
  }

  async function bulkDelete() {
    setDeleteDialog({ open: true, type: "bulk" })
  }

  async function confirmDelete() {
    setDeleting(true)
    try {
      if (deleteDialog.type === "bulk") {
        for (const id of selected) {
          await deleteProduct(id)
        }
        setSelected(new Set())
      } else if (deleteDialog.id) {
        await deleteProduct(deleteDialog.id)
      }
    } finally {
      setDeleting(false)
      setDeleteDialog({ open: false, type: "single" })
    }
  }

  function addVariant() {
    // Stock starts at 0 — the website and shop share real counts, so never assume pieces exist
    setVariants([...variants, { color: "", hex: "#000000", sizes: ALL_SIZES.slice(1, 6).map(s => ({ size: s, stock: 0 })), images: [] }])
  }

  function removeVariant(i: number) {
    setVariants(variants.filter((_, idx) => idx !== i))
  }

  function updateVariantColor(i: number, color: string, hex: string) {
    const nv = [...variants]
    nv[i].color = color
    nv[i].hex = hex
    setVariants(nv)
  }

  function updateVariantStock(variantIdx: number, sizeIdx: number, stock: number) {
    const nv = [...variants]
    nv[variantIdx].sizes[sizeIdx].stock = stock
    setVariants(nv)
  }

  function toggleVariantSize(variantIdx: number, size: string) {
    const nv = [...variants]
    const existing = nv[variantIdx].sizes.findIndex(s => s.size === size)
    if (existing >= 0) {
      nv[variantIdx].sizes.splice(existing, 1)
    } else {
      nv[variantIdx].sizes.push({ size, stock: 0 })
      nv[variantIdx].sizes.sort((a, b) => ALL_SIZES.indexOf(a.size) - ALL_SIZES.indexOf(b.size))
    }
    setVariants(nv)
  }

  function selectPresetColor(i: number, preset: typeof PRESET_COLORS[0]) {
    const nv = [...variants]
    nv[i].color = preset.name
    nv[i].hex = preset.hex
    setVariants(nv)
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const name = fd.get("name") as string

    // Build images array: main image first, then sub images
    const allImages: string[] = []
    if (mainImage) allImages.push(mainImage)
    if (formImages.length > 0) allImages.push(...formImages)
    const urlImages = (fd.get("imageUrl") as string || "").split(",").map(t => t.trim()).filter(Boolean)
    if (urlImages.length > 0) allImages.push(...urlImages)

    const product = await createProduct({
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now(),
      description: fd.get("description"),
      basePrice: Number(fd.get("basePrice")),
      category: fd.get("category"),
      tags: (fd.get("tags") as string || "").split(",").map(t => t.trim()).filter(Boolean),
      images: allImages,
      isFeatured: fd.get("isFeatured") === "on",
      isActive: true,
    })

    // Create variants via API
    if (product && variants.length > 0) {
      for (const variant of variants) {
        for (const sizeData of variant.sizes) {
          await fetch("/api/products/" + product._id + "/variants", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              product: product._id,
              color: { name: variant.color, hex: variant.hex },
              size: sizeData.size,
              stock: sizeData.stock,
              fabric: fd.get("fabric") || "Premium Linen Blend",
              fit: fd.get("fit") || "regular",
              priceAdjustment: sizeData.size === "XXL" ? 50 : sizeData.size === "3XL" ? 100 : 0,
              sku: `VC-${product.slug}-${variant.color.toLowerCase().replace(/\s/g, "-")}-${sizeData.size}`,
              images: variant.images.length > 0 ? variant.images : allImages,
            }),
          })
        }
      }
    }

    if (product) {
      setShowForm(false)
      setFormImages([])
      setMainImage("")
      setVariants([])
    }
  }

  async function handleExport() {
    const exportData = filtered.map(p => ({
      name: p.name,
      price: `₹${p.basePrice?.toLocaleString()}`,
      category: p.category,
      tags: p.tags?.join(", ") || "",
      featured: p.isFeatured ? "Yes" : "No",
      active: p.isActive ? "Yes" : "No",
      slug: p.slug,
    }))
    await exportToExcel({
      title: "Products Catalog",
      sheetName: "Products",
      filename: "VCHUKI_Products",
      columns: [
        { header: "Product Name", key: "name", width: 30 },
        { header: "Price", key: "price", width: 12 },
        { header: "Category", key: "category", width: 14 },
        { header: "Tags", key: "tags", width: 25 },
        { header: "Featured", key: "featured", width: 10 },
        { header: "Active", key: "active", width: 10 },
        { header: "Slug", key: "slug", width: 30 },
      ],
      data: exportData,
    })
  }

  const filtered = products.filter(p => {
    if (search && !p.name?.toLowerCase().includes(search.toLowerCase())) return false
    if (categoryFilter !== "all" && p.category !== categoryFilter) return false
    return true
  })

  if (loading.products) return <div className="text-sm text-muted-foreground animate-pulse">Loading products...</div>

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Products"
        description={`${products.length} products in catalog`}
        action={
          <div className="flex items-center gap-2">
            {selected.size > 0 && (
              <button onClick={bulkDelete} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 bg-red-500 text-white text-[13px] font-medium hover:bg-red-600 transition-colors h-8">
                <Trash2 className="h-3 w-3" /> Delete ({selected.size})
              </button>
            )}
            <button onClick={handleExport} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 border border-border text-[13px] font-medium hover:border-[#262C66]/30 transition-colors text-foreground h-8">
              <Download className="h-3 w-3" /> Export Excel
            </button>
            <Button size="sm" onClick={() => setShowForm(!showForm)} className="text-[13px] h-8 gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Add Product
            </Button>
          </div>
        }
      />

      {/* Search + Filters */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input placeholder="Search by name..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-[13px]" />
        </div>
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="h-9 px-3 border border-border bg-background text-[13px] text-foreground focus:outline-none focus:border-[#262C66]/50">
          <option value="all">All Categories</option>
          {GROUPS.map((g) => (
                    <optgroup key={g.slug} label={g.label}>
                      {categoriesInGroup(g.slug).map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}{c.launched ? "" : " (not launched)"}</option>
                      ))}
                    </optgroup>
                  ))}
        </select>
      </div>

      {/* Create Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="p-5 border border-border bg-card space-y-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">New Product</h3>
            <button type="button" onClick={() => setShowForm(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
          </div>

          {/* Basic Info */}
          <div>
            <p className="text-[12px] uppercase tracking-wider text-[#262C66] font-medium mb-3">Basic Information</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Product Name *</label>
                <Input name="name" required className="h-9 text-[13px] mt-1" placeholder="Desert Sand Linen Shirt" />
              </div>
              <div className="md:col-span-2">
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Description *</label>
                <textarea name="description" required className="w-full mt-1 px-3 py-2 border border-border bg-background text-[13px] resize-none h-20 focus:outline-none focus:border-[#262C66]/50 text-foreground" placeholder="Crafted from premium linen..." />
              </div>
              <div>
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Price (₹) *</label>
                <Input name="basePrice" type="number" required className="h-9 text-[13px] mt-1" placeholder="799" />
              </div>
              <div>
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Category *</label>
                <select name="category" required className="w-full h-9 mt-1 border border-border bg-background px-3 text-[13px] text-foreground focus:outline-none focus:border-[#262C66]/50">
                  {GROUPS.map((g) => (
                    <optgroup key={g.slug} label={g.label}>
                      {categoriesInGroup(g.slug).map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}{c.launched ? "" : " (not launched)"}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Fabric</label>
                <select name="fabric" className="w-full h-9 mt-1 border border-border bg-background px-3 text-[13px] text-foreground">
                  <option value="Premium Linen Blend">Premium Linen Blend</option>
                  <option value="Premium Cotton">Premium Cotton</option>
                  <option value="Cotton-Linen Blend">Cotton-Linen Blend</option>
                  <option value="Egyptian Cotton">Egyptian Cotton</option>
                  <optgroup label="Winterwear / Joggers">
                    <option value="Cotton-rich brushed fleece">Cotton-rich brushed fleece</option>
                    <option value="French terry">French terry</option>
                    <option value="Loopknit cotton">Loopknit cotton</option>
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Fit</label>
                <select name="fit" className="w-full h-9 mt-1 border border-border bg-background px-3 text-[13px] text-foreground">
                  <option value="regular">Regular</option>
                  <option value="slim">Slim</option>
                  <option value="relaxed">Relaxed</option>
                  <option value="oversized">Oversized</option>
                </select>
              </div>
              <div>
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Tags (comma separated)</label>
                <Input name="tags" className="h-9 text-[13px] mt-1" placeholder="linen, summer, bestseller, new-launch" />
              </div>
              <div className="flex items-center gap-2 pt-5">
                <input type="checkbox" name="isFeatured" id="feat" className="accent-[#262C66]" />
                <label htmlFor="feat" className="text-[13px] text-foreground">Featured / Bestseller</label>
              </div>
            </div>
          </div>

          {/* Images */}
          <div>
            <p className="text-[12px] uppercase tracking-wider text-[#262C66] font-medium mb-3 flex items-center gap-1.5"><ImageIcon className="h-3 w-3" /> Product Images</p>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Main Image URL *</label>
                <Input value={mainImage} onChange={e => setMainImage(e.target.value)} className="h-9 text-[13px] mt-1" placeholder="https://... (primary product photo)" />
                {mainImage && (
                  <div className="mt-2 relative h-32 w-24 border border-border overflow-hidden">
                    <Image src={mainImage} alt="Main" fill className="object-cover" />
                    <span className="absolute top-1 left-1 text-[10.5px] bg-[#262C66] text-white px-1">MAIN</span>
                  </div>
                )}
              </div>
              <div>
                <label className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium">Sub Images (comma separated URLs)</label>
                <Input name="imageUrl" className="h-9 text-[13px] mt-1" placeholder="url1, url2, url3..." />
                <div className="mt-2">
                  <FileUpload images={formImages} onChange={setFormImages} maxFiles={6} />
                </div>
              </div>
            </div>
          </div>

          {/* Color Variants */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[12px] uppercase tracking-wider text-[#262C66] font-medium flex items-center gap-1.5"><Palette className="h-3 w-3" /> Color Variants & Stock</p>
              <button type="button" onClick={addVariant} className="flex items-center gap-1 text-[12px] font-medium text-[#262C66] hover:underline">
                <Plus className="h-3 w-3" /> Add Color
              </button>
            </div>

            {variants.length === 0 && (
              <div className="p-4 border border-dashed border-border text-center">
                <Palette className="h-5 w-5 mx-auto text-muted-foreground/30 mb-1" />
                <p className="text-[12px] text-muted-foreground">No color variants added yet</p>
                <button type="button" onClick={addVariant} className="text-[12px] text-[#262C66] mt-1 hover:underline">+ Add first color variant</button>
              </div>
            )}

            {variants.map((variant, vi) => (
              <div key={vi} className="mb-4 p-4 border border-border bg-background">
                {/* Color Selection */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full border-2 border-border" style={{ backgroundColor: variant.hex }} />
                    <div>
                      <input
                        value={variant.color}
                        onChange={e => updateVariantColor(vi, e.target.value, variant.hex)}
                        placeholder="Color name"
                        className="text-[13px] font-medium border-none bg-transparent outline-none text-foreground w-32"
                      />
                      <input
                        type="color"
                        value={variant.hex}
                        onChange={e => updateVariantColor(vi, variant.color, e.target.value)}
                        className="h-4 w-8 cursor-pointer border-none"
                      />
                    </div>
                  </div>
                  <button type="button" onClick={() => removeVariant(vi)} className="text-muted-foreground hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Preset Colors */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {PRESET_COLORS.map(preset => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => selectPresetColor(vi, preset)}
                      className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${variant.hex === preset.hex ? "border-[#262C66] scale-110" : "border-border"}`}
                      style={{ backgroundColor: preset.hex }}
                      title={preset.name}
                    />
                  ))}
                </div>

                {/* Sizes & Stock */}
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">Sizes & Stock (pieces available)</p>
                <div className="flex flex-wrap gap-2">
                  {ALL_SIZES.map(size => {
                    const sizeData = variant.sizes.find(s => s.size === size)
                    const isActive = !!sizeData
                    return (
                      <div key={size} className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleVariantSize(vi, size)}
                          className={`h-8 w-10 border text-[12px] font-medium transition-colors ${isActive ? "border-[#262C66] bg-[#262C66]/10 text-foreground" : "border-border text-muted-foreground/40"}`}
                        >
                          {size}
                        </button>
                        {isActive && (
                          <input
                            type="number"
                            value={sizeData!.stock}
                            onChange={e => updateVariantStock(vi, variant.sizes.indexOf(sizeData!), Number(e.target.value))}
                            className="w-10 h-5 text-[11px] text-center border border-border bg-background text-foreground"
                            min={0}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Variant-specific images */}
                <div className="mt-3">
                  <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Variant Images (optional, comma URLs)</label>
                  <input
                    value={variant.images.join(", ")}
                    onChange={e => { const nv = [...variants]; nv[vi].images = e.target.value.split(",").map(s => s.trim()).filter(Boolean); setVariants(nv) }}
                    className="w-full mt-1 px-2 py-1.5 border border-border bg-background text-[12px] text-foreground"
                    placeholder="Leave empty to use main product images"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Submit */}
          <div className="flex gap-2 pt-2 border-t border-border">
            <Button type="submit" size="sm" className="text-[13px]">Create Product</Button>
            <Button type="button" variant="ghost" size="sm" className="text-[13px]" onClick={() => setShowForm(false)}>Cancel</Button>
            {variants.length > 0 && (
              <span className="text-[12px] text-muted-foreground self-center ml-auto">
                {variants.length} color(s) × {variants.reduce((s, v) => s + v.sizes.length, 0)} size variants = {variants.reduce((s, v) => s + v.sizes.length, 0)} SKUs
              </span>
            )}
          </div>
        </form>
      )}

      {/* Products - mobile cards */}
      {filtered.length === 0 ? (
        <EmptyState icon={Package} title="No products found" description="Try a different search or add a new product." />
      ) : (
        <>
        <div className="md:hidden space-y-2">
          {filtered.slice(0, 40).map((product) => (
            <div key={product._id} className={`border p-3 ${selected.has(product._id) ? "border-[#262C66]/30 bg-[#262C66]/5" : "border-border"}`}>
              <div className="flex items-start gap-2.5">
                <input type="checkbox" checked={selected.has(product._id)} onChange={() => toggleSelect(product._id)} className="accent-[#262C66] mt-1" />
                <div className="h-11 w-11 bg-card border border-border overflow-hidden relative flex-shrink-0">
                  <Image src={product.images?.[0] || "/placeholder-product.svg"} alt="" fill className="object-contain p-0.5" sizes="44px" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/products/${product._id}`} className="text-[13px] font-medium truncate text-foreground hover:text-[#262C66] transition-colors block">{product.name}</Link>
                  <p className="text-[12px] text-muted-foreground truncate">{product.slug}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <p className="text-[13px] font-medium text-foreground">₹{product.basePrice?.toLocaleString()}</p>
                    {(product as any).comparePrice > 0 && (
                      <p className="text-[11px] text-muted-foreground line-through">₹{(product as any).comparePrice?.toLocaleString()}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <StatusBadge status={product.category} />
                    <StockBadges productId={product._id} />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-4 mt-2.5 pt-2.5 border-t border-border">
                <button onClick={() => updateProduct(product._id, { isFeatured: !product.isFeatured })} className="flex items-center gap-1 text-[12px] text-muted-foreground">
                  <Star className={`h-3.5 w-3.5 transition-colors ${product.isFeatured ? "fill-[#E2BC4F] text-[#262C66]" : "text-muted-foreground/30"}`} /> Featured
                </button>
                <Link href={`/admin/products/${product._id}`} className="flex items-center gap-1 text-[12px] text-muted-foreground hover:text-[#262C66] transition-colors">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Link>
                <button onClick={() => setDeleteDialog({ open: true, type: "single", id: product._id })} className="flex items-center gap-1 text-[12px] text-muted-foreground hover:text-red-500 transition-colors">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
          {filtered.length > 40 && (
            <p className="p-3 text-center text-[12px] text-muted-foreground border border-t-0 border-border">
              Showing 40 of {filtered.length}. Use search to find specific items.
            </p>
          )}
        </div>

        {/* Products Table - desktop */}
        <div className="hidden md:block border border-border overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-card">
              <tr className="text-left text-muted-foreground border-b border-border">
                <th className="p-3 w-8"><input type="checkbox" checked={selected.size === filtered.slice(0, 40).length && filtered.length > 0} onChange={toggleAll} className="accent-[#262C66]" /></th>
                <th className="p-3 font-medium text-[12px] uppercase tracking-wider">Product</th>
                <th className="p-3 font-medium text-[12px] uppercase tracking-wider">Price / MRP</th>
                <th className="p-3 font-medium text-[12px] uppercase tracking-wider hidden md:table-cell">Category</th>
                <th className="p-3 font-medium text-[12px] uppercase tracking-wider hidden lg:table-cell">Stock</th>
                <th className="p-3 font-medium text-[12px] uppercase tracking-wider">Featured</th>
                <th className="p-3 font-medium text-[12px] uppercase tracking-wider w-16">Edit</th>
                <th className="p-3 font-medium text-[12px] uppercase tracking-wider w-16">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.slice(0, 40).map((product) => (
                <tr key={product._id} className={`transition-colors ${selected.has(product._id) ? "bg-[#262C66]/5" : "hover:bg-card/50"}`}>
                  <td className="p-3"><input type="checkbox" checked={selected.has(product._id)} onChange={() => toggleSelect(product._id)} className="accent-[#262C66]" /></td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 bg-card border border-border overflow-hidden relative flex-shrink-0">
                        <Image src={product.images?.[0] || "/placeholder-product.svg"} alt="" fill className="object-contain p-0.5" sizes="36px" />
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/products/${product._id}`} className="font-medium truncate max-w-[180px] text-foreground hover:text-[#262C66] transition-colors block">{product.name}</Link>
                        <p className="text-[12px] text-muted-foreground truncate">{product.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <p className="text-[13px] font-medium text-foreground">₹{product.basePrice?.toLocaleString()}</p>
                    {(product as any).comparePrice > 0 && (
                      <p className="text-[11px] text-muted-foreground line-through">₹{(product as any).comparePrice?.toLocaleString()}</p>
                    )}
                  </td>
                  <td className="p-3 hidden md:table-cell"><StatusBadge status={product.category} /></td>
                  <td className="p-3 hidden lg:table-cell">
                    <StockBadges productId={product._id} />
                  </td>
                  <td className="p-3">
                    <button onClick={() => updateProduct(product._id, { isFeatured: !product.isFeatured })}>
                      <Star className={`h-3.5 w-3.5 transition-colors ${product.isFeatured ? "fill-[#E2BC4F] text-[#262C66]" : "text-muted-foreground/30 hover:text-[#262C66]"}`} />
                    </button>
                  </td>
                  <td className="p-3">
                    <Link href={`/admin/products/${product._id}`} className="text-muted-foreground hover:text-[#262C66] transition-colors">
                      <Pencil className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                  <td className="p-3">
                    <button onClick={() => setDeleteDialog({ open: true, type: "single", id: product._id })} className="text-muted-foreground hover:text-red-500 transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length > 40 && (
            <div className="p-3 text-center text-[12px] text-muted-foreground border-t border-border">
              Showing 40 of {filtered.length}. Use search to find specific items.
            </div>
          )}
        </div>
        </>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, type: "single" })}
        onConfirm={confirmDelete}
        title={deleteDialog.type === "bulk" ? `Delete ${selected.size} Product(s)?` : "Delete Product?"}
        description={deleteDialog.type === "bulk"
          ? `You are about to permanently delete ${selected.size} product(s) and all their variants. This cannot be undone.`
          : "This product and all its variants will be permanently deleted."
        }
        confirmText="Delete Permanently"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}

function StockBadges({ productId }: { productId: string }) {
  const [stock, setStock] = useState<Record<string, number>>({})
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    fetch(`/api/products/${productId}/variants`)
      .then(r => r.json())
      .then(d => {
        const variants = d.variants || d || []
        const sizeStock: Record<string, number> = {}
        for (const v of variants) {
          const size = v.size || "?"
          sizeStock[size] = (sizeStock[size] || 0) + (v.stock || 0)
        }
        setStock(sizeStock)
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
  }, [productId])

  if (!loaded) return <span className="text-[11px] text-muted-foreground">...</span>

  const sizes = ["S", "M", "L", "XL", "XXL"]
  const orderedStock = sizes.filter(s => s in stock)

  if (orderedStock.length === 0) return <span className="text-[11px] text-muted-foreground">No variants</span>

  return (
    <div className="flex gap-1 flex-wrap">
      {orderedStock.map(size => (
        <span key={size} className={`text-[10.5px] px-1.5 py-0.5 font-medium ${stock[size] === 0 ? "bg-red-500/10 text-red-500" : stock[size] <= 5 ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"}`}>
          {size}:{stock[size]}{(size === "XL" || size === "XXL") && <span className="text-[10px] opacity-60"> +₹{size === "XXL" ? 100 : 50}</span>}
        </span>
      ))}
    </div>
  )
}
