"use client"

import { useState } from "react"
import { Megaphone, Calendar, Zap, Gift, Clock, Plus, Trash2, Download, Pencil } from "lucide-react"
import { exportToExcel } from "@/lib/admin/exportExcel"

interface Campaign {
  id: string
  name: string
  type: "launch" | "flash_sale" | "festival" | "referral" | "seasonal"
  status: "active" | "scheduled" | "ended"
  discount: string
  startDate: string
  endDate: string
  reach: number
}

const MOCK_CAMPAIGNS: Campaign[] = [
  { id: "1", name: "Launch Day — 7 July", type: "launch", status: "scheduled", discount: "Flat ₹100 off", startDate: "2025-07-07", endDate: "2025-07-10", reach: 0 },
  { id: "2", name: "First Order 10% Off", type: "referral", status: "active", discount: "10% up to ₹200", startDate: "2025-01-01", endDate: "2025-12-31", reach: 1250 },
  { id: "3", name: "Summer Linen Sale", type: "seasonal", status: "active", discount: "15% on Linen", startDate: "2025-04-01", endDate: "2025-07-31", reach: 3400 },
]

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>(MOCK_CAMPAIGNS)
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Partial<Campaign>>({})
  const [selected, setSelected] = useState<Set<string>>(new Set())

  function toggleSelect(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  function toggleAll() {
    if (selected.size === campaigns.length) setSelected(new Set())
    else setSelected(new Set(campaigns.map(c => c.id)))
  }

  function bulkDelete() {
    if (!confirm(`Delete ${selected.size} campaign(s)?`)) return
    setCampaigns(campaigns.filter(c => !selected.has(c.id)))
    setSelected(new Set())
  }

  function singleDelete(id: string) {
    if (!confirm("Delete this campaign?")) return
    setCampaigns(campaigns.filter(c => c.id !== id))
  }

  function startEdit(campaign: Campaign) {
    setEditingId(campaign.id)
    setEditForm({ ...campaign })
  }

  function saveEdit() {
    if (!editingId) return
    setCampaigns(campaigns.map(c => c.id === editingId ? { ...c, ...editForm } as Campaign : c))
    setEditingId(null)
    setEditForm({})
  }

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const newCampaign: Campaign = {
      id: Date.now().toString(),
      name: fd.get("name") as string,
      type: fd.get("type") as Campaign["type"],
      status: "scheduled",
      discount: fd.get("discount") as string,
      startDate: fd.get("startDate") as string,
      endDate: fd.get("endDate") as string,
      reach: 0,
    }
    setCampaigns([newCampaign, ...campaigns])
    setShowCreate(false)
  }

  async function handleExport() {
    const exportData = campaigns.map(c => ({
      name: c.name,
      type: c.type.replace(/_/g, " "),
      status: c.status,
      discount: c.discount,
      startDate: new Date(c.startDate).toLocaleDateString("en-IN"),
      endDate: new Date(c.endDate).toLocaleDateString("en-IN"),
      reach: c.reach.toLocaleString(),
    }))
    await exportToExcel({
      title: "Marketing Campaigns",
      sheetName: "Campaigns",
      filename: "VCHUKI_Campaigns",
      columns: [
        { header: "Campaign Name", key: "name", width: 25 },
        { header: "Type", key: "type", width: 14 },
        { header: "Status", key: "status", width: 12 },
        { header: "Discount", key: "discount", width: 18 },
        { header: "Start Date", key: "startDate", width: 12 },
        { header: "End Date", key: "endDate", width: 12 },
        { header: "Reach", key: "reach", width: 10 },
      ],
      data: exportData,
    })
  }

  const active = campaigns.filter(c => c.status === "active")
  const scheduled = campaigns.filter(c => c.status === "scheduled")

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#16161D]">Campaigns</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">Marketing campaigns, flash sales & promotions</p>
        </div>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button onClick={bulkDelete} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 bg-red-500 text-white text-[13px] font-medium hover:bg-red-600 transition-colors">
              <Trash2 className="h-3 w-3" /> Delete ({selected.size})
            </button>
          )}
          <button onClick={handleExport} className="flex items-center gap-1.5 px-3 py-1.5 border border-border text-[12px] font-medium hover:border-[#262C66]/30 transition-colors text-foreground">
            <Download className="h-3 w-3" /> Export Excel
          </button>
          <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 bg-[#262C66] dark:bg-[#E2BC4F] text-[#FFFFFF] dark:text-[#1A1608] text-[13px] font-medium hover:opacity-90 transition-opacity">
            <Plus className="h-3 w-3" /> New Campaign
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 border border-border bg-card"><div className="flex items-center gap-2"><Zap className="h-3.5 w-3.5 text-emerald-500" /><span className="text-[12px] uppercase tracking-wider text-muted-foreground">Active</span></div><p className="text-xl font-light text-foreground mt-1">{active.length}</p></div>
        <div className="p-3 border border-border bg-card"><div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-blue-500" /><span className="text-[12px] uppercase tracking-wider text-muted-foreground">Scheduled</span></div><p className="text-xl font-light text-foreground mt-1">{scheduled.length}</p></div>
        <div className="p-3 border border-border bg-card"><div className="flex items-center gap-2"><Gift className="h-3.5 w-3.5 text-[#262C66]" /><span className="text-[12px] uppercase tracking-wider text-muted-foreground">Total Reach</span></div><p className="text-xl font-light text-foreground mt-1">{campaigns.reduce((s, c) => s + c.reach, 0).toLocaleString()}</p></div>
        <div className="p-3 border border-border bg-card"><div className="flex items-center gap-2"><Megaphone className="h-3.5 w-3.5 text-purple-500" /><span className="text-[12px] uppercase tracking-wider text-muted-foreground">Total</span></div><p className="text-xl font-light text-foreground mt-1">{campaigns.length}</p></div>
      </div>

      {/* Create Form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="p-4 border border-[#262C66]/20 bg-[#262C66]/5 space-y-3">
          <p className="text-sm font-medium text-foreground">Create Campaign</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div><label className="text-[12px] uppercase tracking-wider text-muted-foreground">Name</label><input name="name" required className="w-full mt-1 px-3 py-2 border border-border bg-background text-[13px] text-foreground" placeholder="Summer Flash Sale" /></div>
            <div><label className="text-[12px] uppercase tracking-wider text-muted-foreground">Type</label><select name="type" className="w-full mt-1 px-3 py-2 border border-border bg-background text-[13px] text-foreground"><option value="launch">Launch Offer</option><option value="flash_sale">Flash Sale</option><option value="festival">Festival Sale</option><option value="referral">Referral</option><option value="seasonal">Seasonal</option></select></div>
            <div><label className="text-[12px] uppercase tracking-wider text-muted-foreground">Discount</label><input name="discount" required className="w-full mt-1 px-3 py-2 border border-border bg-background text-[13px] text-foreground" placeholder="20% off" /></div>
            <div><label className="text-[12px] uppercase tracking-wider text-muted-foreground">Start Date</label><input name="startDate" type="date" required className="w-full mt-1 px-3 py-2 border border-border bg-background text-[13px] text-foreground" /></div>
            <div><label className="text-[12px] uppercase tracking-wider text-muted-foreground">End Date</label><input name="endDate" type="date" required className="w-full mt-1 px-3 py-2 border border-border bg-background text-[13px] text-foreground" /></div>
            <div className="flex items-end"><button type="submit" className="rounded-md px-4 py-2 bg-[#262C66] dark:bg-[#E2BC4F] text-[#FFFFFF] dark:text-[#1A1608] text-[13px] font-medium">Create</button></div>
          </div>
        </form>
      )}

      {/* Select All */}
      {campaigns.length > 0 && (
        <label className="flex items-center gap-2 text-[12px] text-muted-foreground cursor-pointer">
          <input type="checkbox" checked={selected.size === campaigns.length && campaigns.length > 0} onChange={toggleAll} className="accent-[#262C66]" />
          Select All ({campaigns.length})
        </label>
      )}

      {/* Campaigns List */}
      <div className="space-y-2">
        {campaigns.map(campaign => (
          <div key={campaign.id} className={`p-4 border bg-card transition-colors ${selected.has(campaign.id) ? "border-[#262C66]/30 bg-[#262C66]/5" : "border-border hover:border-[#262C66]/20"}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={selected.has(campaign.id)} onChange={() => toggleSelect(campaign.id)} className="accent-[#262C66]" />
                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${campaign.status === "active" ? "bg-emerald-500/10" : "bg-blue-500/10"}`}>
                  {campaign.status === "active" ? <Zap className="h-3.5 w-3.5 text-emerald-500" /> : <Clock className="h-3.5 w-3.5 text-blue-500" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground">{campaign.name}</p>
                    <span className={`text-[11px] px-1.5 py-0.5 font-medium uppercase ${campaign.status === "active" ? "bg-emerald-500/10 text-emerald-600" : campaign.status === "scheduled" ? "bg-blue-500/10 text-blue-600" : "bg-muted text-muted-foreground"}`}>{campaign.status}</span>
                    <span className="text-[11px] px-1.5 py-0.5 bg-muted text-muted-foreground capitalize">{campaign.type.replace(/_/g, " ")}</span>
                  </div>
                  <p className="text-[12px] text-muted-foreground mt-0.5">
                    {campaign.discount} · {new Date(campaign.startDate).toLocaleDateString("en-IN")} → {new Date(campaign.endDate).toLocaleDateString("en-IN")}
                    {campaign.reach > 0 && <span className="ml-2">· {campaign.reach.toLocaleString()} reached</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
              <button onClick={() => startEdit(campaign)} className="h-7 w-7 border border-border flex items-center justify-center text-muted-foreground hover:text-[#262C66] hover:border-[#262C66]/30 transition-colors">
                <Pencil className="h-3 w-3" />
              </button>
              <button onClick={() => singleDelete(campaign.id)} className="h-7 w-7 border border-border flex items-center justify-center text-muted-foreground hover:text-red-500 hover:border-red-500/30 transition-colors">
                <Trash2 className="h-3 w-3" />
              </button>
              </div>
            </div>
            {/* Edit Form */}
            {editingId === campaign.id && (
              <div className="mt-3 pt-3 border-t border-border grid grid-cols-2 md:grid-cols-3 gap-2">
                <div><label className="text-[11px] uppercase text-muted-foreground">Name</label><input value={editForm.name || ""} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full mt-0.5 px-2 py-1.5 border border-border bg-background text-[13px] text-foreground" /></div>
                <div><label className="text-[11px] uppercase text-muted-foreground">Discount</label><input value={editForm.discount || ""} onChange={e => setEditForm({...editForm, discount: e.target.value})} className="w-full mt-0.5 px-2 py-1.5 border border-border bg-background text-[13px] text-foreground" /></div>
                <div><label className="text-[11px] uppercase text-muted-foreground">Status</label><select value={editForm.status || ""} onChange={e => setEditForm({...editForm, status: e.target.value as Campaign["status"]})} className="w-full mt-0.5 px-2 py-1.5 border border-border bg-background text-[13px] text-foreground"><option value="active">Active</option><option value="scheduled">Scheduled</option><option value="ended">Ended</option></select></div>
                <div><label className="text-[11px] uppercase text-muted-foreground">Start</label><input type="date" value={editForm.startDate || ""} onChange={e => setEditForm({...editForm, startDate: e.target.value})} className="w-full mt-0.5 px-2 py-1.5 border border-border bg-background text-[13px] text-foreground" /></div>
                <div><label className="text-[11px] uppercase text-muted-foreground">End</label><input type="date" value={editForm.endDate || ""} onChange={e => setEditForm({...editForm, endDate: e.target.value})} className="w-full mt-0.5 px-2 py-1.5 border border-border bg-background text-[13px] text-foreground" /></div>
                <div className="flex items-end gap-2"><button onClick={saveEdit} className="px-3 py-1.5 bg-emerald-600 text-white text-[12px] font-medium uppercase">Save</button><button onClick={() => setEditingId(null)} className="px-3 py-1.5 border border-border text-[12px] text-muted-foreground">Cancel</button></div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
