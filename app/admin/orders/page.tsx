"use client"

import { useEffect, useState } from "react"
import { useAdminStore } from "@/store/adminStore"
import { StatusBadge, SectionHeader, EmptyState } from "@/components/admin/ui"
import { ShoppingCart, Package, Truck, Search, Download, ChevronDown, Trash2 } from "lucide-react"
import { exportToExcel } from "@/lib/admin/exportExcel"
import { paymentMethodLabel } from "@/lib/utils"
import { ConfirmDialog } from "@/components/admin/ConfirmDialog"
import { AdminPagination } from "@/components/admin/AdminPagination"

const STATUSES = ["pending", "confirmed", "packaging", "dispatched", "shipped", "out_for_delivery", "delivered", "returned", "cancelled"] as const
const COURIERS = ["Delhivery", "Shiprocket", "Blue Dart", "DTDC"] as const

function generateAWB(courier: string) {
  const prefix = courier === "Delhivery" ? "DL" : courier === "Blue Dart" ? "BD" : courier === "DTDC" ? "DT" : "SR"
  return `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`
}

export default function AdminOrdersPage() {
  const { orders, loading, fetchOrders, updateOrderStatus, updatePaymentStatus } = useAdminStore()
  const [filter, setFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null)
  const [assigningCourier, setAssigningCourier] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; type: "single" | "bulk"; id?: string }>({ open: false, type: "single" })
  const [deleting, setDeleting] = useState(false)
  const [channel, setChannel] = useState<"all" | "online" | "store">("all")
  const [page, setPage] = useState(1)
  const PER_PAGE = 15

  useEffect(() => { fetchOrders() }, [fetchOrders])
  useEffect(() => { setPage(1) }, [filter, search, channel])

  const isStore = (o: any) => o.channel === "store"

  // Matches order ID, product, or the customer's name / phone / email — what you have
  // in hand when a customer calls about their order
  function matchesSearch(o: any, q: string) {
    const needle = q.trim().toLowerCase()
    if (!needle) return true
    const digits = needle.replace(/\D/g, "")
    const haystack = [
      o._id, o.shippingAddress?.name, o.user?.name, o.user?.email, o.guestEmail,
      ...(o.items || []).map((i: any) => i.name),
    ].filter(Boolean).join(" ").toLowerCase()
    if (haystack.includes(needle)) return true
    const phones = [o.shippingAddress?.phone, o.guestPhone].filter(Boolean).map((p: string) => p.replace(/\D/g, ""))
    return digits.length >= 4 && phones.some((p: string) => p.includes(digits))
  }

  const filtered = orders.filter(o => {
    if (channel === "store" && !isStore(o)) return false
    if (channel === "online" && isStore(o)) return false
    if (filter !== "all" && o.shippingStatus !== filter) return false
    return matchesSearch(o, search)
  })

  const counts: Record<string, number> = { all: orders.length }
  orders.forEach(o => { counts[o.shippingStatus] = (counts[o.shippingStatus] || 0) + 1 })

  function toggleSelect(id: string) {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  function toggleAll() {
    if (selected.size === filtered.length) setSelected(new Set())
    else setSelected(new Set(filtered.map(o => o._id)))
  }

  async function confirmDelete() {
    setDeleting(true)
    try {
      if (deleteDialog.type === "bulk") {
        for (const id of selected) {
          await fetch(`/api/orders/${id}`, { method: "DELETE", credentials: "include" })
        }
        setSelected(new Set())
      } else if (deleteDialog.id) {
        await fetch(`/api/orders/${deleteDialog.id}`, { method: "DELETE", credentials: "include" })
      }
      fetchOrders()
    } finally {
      setDeleting(false)
      setDeleteDialog({ open: false, type: "single" })
    }
  }

  async function handleExport() {
    const exportData = filtered.map(o => ({
      orderId: `#${o._id?.slice(-8).toUpperCase()}`,
      items: o.items?.map((i: any) => `${i.name} (${i.size}/${i.color}) ×${i.quantity}`).join(", "),
      amount: `₹${o.finalAmount?.toLocaleString()}`,
      status: o.shippingStatus,
      payment: paymentMethodLabel(o.paymentMethod),
      paymentStatus: o.paymentStatus,
      customer: (o as any).shippingAddress?.name || "",
      city: (o as any).shippingAddress?.city || "",
      date: new Date(o.createdAt).toLocaleDateString("en-IN"),
    }))
    await exportToExcel({
      title: "Orders Report",
      sheetName: "Orders",
      filename: "VCHUKI_Orders",
      columns: [
        { header: "Order ID", key: "orderId", width: 14 },
        { header: "Items", key: "items", width: 40 },
        { header: "Amount", key: "amount", width: 12 },
        { header: "Status", key: "status", width: 16 },
        { header: "Payment", key: "payment", width: 12 },
        { header: "Payment Status", key: "paymentStatus", width: 14 },
        { header: "Customer", key: "customer", width: 20 },
        { header: "City", key: "city", width: 14 },
        { header: "Date", key: "date", width: 12 },
      ],
      data: exportData,
    })
  }

  async function handleStatusUpdate(id: string, status: string) {
    await updateOrderStatus(id, status)
  }

  async function handleAssignCourier(orderId: string, courier: string) {
    const awb = generateAWB(courier)
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shippingStatus: "dispatched",
        courier,
        awb,
        timeline: { event: `Assigned to ${courier} — AWB: ${awb}`, timestamp: new Date() },
      }),
    })
    fetchOrders()
    setAssigningCourier(null)
  }

  if (loading.orders) return <div className="text-sm text-muted-foreground animate-pulse p-4">Loading orders...</div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <SectionHeader title="Orders" description={`${orders.length} total orders`} />
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <button onClick={() => setDeleteDialog({ open: true, type: "bulk" })} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 bg-red-500 text-white text-[13px] font-medium hover:bg-red-600 transition-colors">
              <Trash2 className="h-3 w-3" /> Delete ({selected.size})
            </button>
          )}
          <button onClick={handleExport} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 border border-border text-[13px] font-medium hover:border-[#262C66]/30 transition-colors text-foreground">
            <Download className="h-3 w-3" /> Export Excel
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order ID, product, customer name, phone or email..."
            className="w-full pl-9 pr-4 py-2.5 border border-border bg-background text-[13px] focus:outline-none focus:border-[#262C66]/50 transition-colors text-foreground placeholder:text-muted-foreground/50"
          />
        </div>
        <div className="flex border border-border">
          {([["all", "All"], ["online", "Website"], ["store", "Shop"]] as const).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setChannel(value)}
              className={`px-3 text-[12px] font-medium uppercase tracking-wider transition-colors ${channel === value ? "bg-[#262C66] dark:bg-[#E2BC4F] text-[#FFFFFF] dark:text-[#1A1608]" : "text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-0.5 overflow-x-auto no-scrollbar border-b">
        {["all", "pending", "confirmed", "packaging", "dispatched", "shipped", "delivered", "cancelled"].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-2.5 text-[12px] capitalize border-b-2 transition-colors font-medium whitespace-nowrap ${filter === s ? "border-[#262C66] text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {s} {counts[s] ? <span className="text-muted-foreground/60">({counts[s]})</span> : null}
          </button>
        ))}
      </div>

      {/* Select All */}
      {filtered.length > 0 && (
        <label className="flex items-center gap-2 text-[12px] text-muted-foreground cursor-pointer">
          <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleAll} className="accent-[#262C66]" />
          Select All ({filtered.length})
        </label>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="No orders" description="Orders will appear here when customers place them." />
      ) : (
        <div className="space-y-2">
          {filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((order) => {
            const isExpanded = expandedOrder === order._id
            return (
              <div key={order._id} className={`border overflow-hidden transition-colors ${selected.has(order._id) ? "border-[#262C66]/30 bg-[#262C66]/5" : "border-border hover:border-[#262C66]/20"}`}>
                {/* Order Row */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 p-4">
                  <div className="flex items-start md:items-center gap-3 min-w-0">
                    <input type="checkbox" checked={selected.has(order._id)} onChange={() => toggleSelect(order._id)} className="accent-[#262C66] mt-1 md:mt-0" />
                    <div className="h-8 w-8 rounded-full bg-card border border-border flex items-center justify-center cursor-pointer flex-shrink-0" onClick={() => setExpandedOrder(isExpanded ? null : order._id)}>
                      <Package className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div className="cursor-pointer min-w-0" onClick={() => setExpandedOrder(isExpanded ? null : order._id)}>
                      <p className="text-[13px] font-medium font-mono text-foreground">
                        #{order._id?.slice(-8).toUpperCase()}
                        {isStore(order) && <span className="ml-2 align-middle font-sans text-[11px] rounded-md px-1.5 py-0.5 bg-[#262C66]/15 text-[#262C66]">Shop</span>}
                      </p>
                      <p className="text-[12px] text-muted-foreground truncate">
                        {(order as any).shippingAddress?.name || (order as any).user?.name || "Guest"}
                        {((order as any).user?.email || (order as any).guestEmail) && <span className="ml-1 text-muted-foreground/60">· {(order as any).user?.email || (order as any).guestEmail}</span>}
                      </p>
                      <p className="text-[11px] text-muted-foreground/60">{order.items?.length} {order.items?.length === 1 ? "item" : "items"} · {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between md:justify-end gap-3 pl-11 md:pl-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={order.shippingStatus} />
                      <span className="text-sm font-semibold text-foreground">₹{order.finalAmount?.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setDeleteDialog({ open: true, type: "single", id: order._id })} className="h-7 w-7 border border-border flex items-center justify-center text-muted-foreground hover:text-red-500 hover:border-red-500/30 transition-colors">
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform cursor-pointer ${isExpanded ? "rotate-180" : ""}`} onClick={() => setExpandedOrder(isExpanded ? null : order._id)} />
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t border-border p-4 bg-card/30 space-y-4">
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <p className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium mb-2">Items</p>
                        <div className="space-y-2">
                          {order.items?.map((item: any, i: number) => (
                            <div key={i} className="flex items-center gap-2">
                              {item.image && (
                                <div className="h-10 w-10 border border-border bg-card overflow-hidden flex-shrink-0">
                                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                                </div>
                              )}
                              <div className="text-[13px] text-foreground">
                                <p className="font-medium">{item.name}</p>
                                <p className="text-muted-foreground">{item.size}/{item.color} ×{item.quantity} · ₹{item.price?.toLocaleString()}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium mb-2">Shipping</p>
                        <div className="text-[13px] space-y-0.5">
                          <p className="font-medium text-foreground">{(order as any).shippingAddress?.name}</p>
                          <p className="text-muted-foreground">{(order as any).shippingAddress?.street}</p>
                          <p className="text-muted-foreground">{(order as any).shippingAddress?.city}, {(order as any).shippingAddress?.state} - {(order as any).shippingAddress?.zip}</p>
                          <p className="text-muted-foreground">{(order as any).shippingAddress?.phone}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium mb-2">Payment</p>
                        <div className="text-[13px] space-y-1">
                          <p className="text-foreground capitalize">{paymentMethodLabel(order.paymentMethod)}</p>
                          <p className={order.paymentStatus === "paid" ? "text-emerald-600" : "text-amber-600"}>{order.paymentStatus}</p>
                          <p className="text-muted-foreground">Total: ₹{order.finalAmount?.toLocaleString()}</p>
                          {order.discountAmount > 0 && <p className="text-emerald-600">Discount: -₹{order.discountAmount}</p>}
                          {order.paymentMethod === "upi" && order.paymentStatus !== "paid" && (
                            <button
                              onClick={() => updatePaymentStatus(order._id, "paid")}
                              className="mt-1.5 px-2.5 py-1 text-[12px] font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                            >
                              Mark Payment Received
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                      <p className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium mr-2">Update Status:</p>
                      <select
                        value={order.shippingStatus}
                        onChange={(e) => handleStatusUpdate(order._id, e.target.value)}
                        className="text-[12.5px] bg-background border border-border px-3 py-1.5 focus:outline-none focus:border-[#262C66]/50 text-foreground"
                      >
                        {STATUSES.map(s => <option key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</option>)}
                      </select>

                      {(order.shippingStatus === "packaging" || order.shippingStatus === "confirmed") && (
                        <>
                          {assigningCourier === order._id ? (
                            <div className="flex gap-1.5">
                              {COURIERS.map(c => (
                                <button key={c} onClick={() => handleAssignCourier(order._id, c)} className="text-[12px] px-2.5 py-1.5 border border-border hover:border-[#262C66]/40 hover:bg-[#262C66]/5 transition-colors text-foreground">
                                  {c}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <button onClick={() => setAssigningCourier(order._id)} className="flex items-center gap-1 text-[13px] rounded-md px-3 py-1.5 bg-[#262C66] dark:bg-[#E2BC4F] text-[#FFFFFF] dark:text-[#1A1608] font-medium hover:opacity-90 transition-opacity">
                              <Truck className="h-3 w-3" /> Assign Courier
                            </button>
                          )}
                        </>
                      )}
                    </div>

                    {(order as any).timeline?.length > 0 && (
                      <div>
                        <p className="text-[12px] uppercase tracking-wider text-muted-foreground font-medium mb-2">Timeline</p>
                        <div className="space-y-1.5 pl-3 border-l-2 border-[#262C66]/20">
                          {(order as any).timeline.map((event: any, i: number) => (
                            <div key={i} className="relative">
                              <div className="absolute -left-[13px] top-1 h-2 w-2 rounded-full bg-[#262C66]" />
                              <p className="text-[13px] text-foreground pl-2">{event.event}</p>
                              <p className="text-[12px] text-muted-foreground pl-2">{new Date(event.timestamp).toLocaleString("en-IN")}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <AdminPagination page={page} totalPages={Math.ceil(filtered.length / PER_PAGE)} total={filtered.length} perPage={PER_PAGE} onPageChange={setPage} />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, type: "single" })}
        onConfirm={confirmDelete}
        title={deleteDialog.type === "bulk" ? `Delete ${selected.size} Order(s)?` : "Delete Order?"}
        description={deleteDialog.type === "bulk"
          ? `You are about to permanently delete ${selected.size} order(s). This action cannot be undone and all associated data will be lost.`
          : "This order will be permanently deleted. All order data, shipping details, and timeline history will be removed."
        }
        confirmText="Delete Permanently"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
