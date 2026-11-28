"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import {
  LayoutDashboard, Package, ShoppingCart, Users, Tag,
  Star, Truck, BarChart3, Settings, ArrowLeft, LogOut,
  Megaphone, RotateCcw, Box, Zap, Mail, PackageX, Crown, Video,
  Menu, X, MoreHorizontal, ScanBarcode, LayoutTemplate, ExternalLink
} from "lucide-react"
import { signOut } from "next-auth/react"
import { motion, AnimatePresence } from "framer-motion"
import Image from "next/image"

type NavItem = { href: string; icon: typeof LayoutDashboard; label: string }

/** Live counts shown as badges in the sidebar — things waiting on the admin. */
type Badges = Partial<Record<string, { count: number; tone: "gold" | "red" }>>

function useBadges(enabled: boolean, pathname: string): Badges {
  const [badges, setBadges] = useState<Badges>({})
  useEffect(() => {
    if (!enabled) return
    let alive = true
    fetch("/api/admin/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d?.today) return
        setBadges({
          "/admin/orders": { count: d.today.toShip || 0, tone: (d.stats?.staleOrderCount || 0) > 0 ? "red" : "gold" },
          "/admin/stock": { count: d.today.outOfStock || 0, tone: "red" },
        })
      })
      .catch(() => {})
    return () => { alive = false }
    // refreshed on every page change, so the counts follow the admin's work
  }, [enabled, pathname])
  return badges
}

const navGroups: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/admin", icon: LayoutDashboard, label: "Dashboard" }] },
  {
    title: "Sales",
    items: [
      { href: "/admin/orders", icon: ShoppingCart, label: "Orders" },
      { href: "/admin/pos", icon: ScanBarcode, label: "Shop Billing" },
      { href: "/admin/shipments", icon: Box, label: "Shipments" },
      { href: "/admin/delivery", icon: Truck, label: "Delivery" },
      { href: "/admin/returns", icon: RotateCcw, label: "Returns" },
    ],
  },
  {
    title: "Catalogue & Stock",
    items: [
      { href: "/admin/products", icon: Package, label: "Products" },
      { href: "/admin/stock", icon: PackageX, label: "Stock" },
    ],
  },
  {
    title: "Customers",
    items: [
      { href: "/admin/customers", icon: Users, label: "Customers" },
      { href: "/admin/vip", icon: Crown, label: "VIP Waitlist" },
      { href: "/admin/reviews", icon: Star, label: "Reviews" },
    ],
  },
  {
    title: "Marketing",
    items: [
      { href: "/admin/storefront", icon: LayoutTemplate, label: "Storefront" },
      { href: "/admin/coupons", icon: Tag, label: "Coupons" },
      { href: "/admin/combo-offers", icon: Zap, label: "Combo Offers" },
      { href: "/admin/campaigns", icon: Megaphone, label: "Campaigns" },
      { href: "/admin/communications", icon: Mail, label: "Communications" },
      { href: "/admin/email-templates", icon: Mail, label: "Email Templates" },
      { href: "/admin/hero-videos", icon: Video, label: "Hero Videos" },
    ],
  },
  {
    title: "Insights",
    items: [
      { href: "/admin/analytics", icon: BarChart3, label: "Analytics" },
      { href: "/admin/settings", icon: Settings, label: "Settings" },
    ],
  },
]

// Flat list — the mobile bottom bar shows the first four (Dashboard, Orders, Shop Billing, Shipments)
const nav = navGroups.flatMap((g) => g.items)

function GroupedNav({ pathname, size, onNavigate, badges = {} }: { pathname: string; size: "desktop" | "mobile"; onNavigate?: () => void; badges?: Badges }) {
  return (
    <>
      {navGroups.map((group, gi) => (
        <div key={group.title || gi} className={gi > 0 ? "pt-3" : ""}>
          {group.title && (
            <p className="px-3 pb-1.5 text-[10.5px] uppercase tracking-[0.2em] text-white/45 font-semibold">{group.title}</p>
          )}
          {group.items.map((item) => {
            const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`relative flex items-center gap-3 rounded-md px-3 transition-colors ${size === "mobile" ? "py-2.5 text-[14.5px]" : "py-[7px] text-[13.5px]"} ${
                  active
                    ? "bg-white/10 font-semibold text-white before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-full before:bg-[#E2BC4F]"
                    : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                <span className="flex-1 truncate">{item.label}</span>
                {(badges[item.href]?.count ?? 0) > 0 && (
                  <span
                    className={`min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-bold leading-[18px] tabular-nums ${
                      badges[item.href]!.tone === "red" ? "bg-[#E5484D] text-white" : "bg-[#E2BC4F] text-[#1A1608]"
                    }`}
                  >
                    {badges[item.href]!.count > 99 ? "99+" : badges[item.href]!.count}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      ))}
    </>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const isAdmin = session?.user?.role === "admin"
  const badges = useBadges(isAdmin, pathname)
  const current = navGroups
    .flatMap((g) => g.items.map((item) => ({ ...item, group: g.title })))
    .filter((i) => pathname === i.href || (i.href !== "/admin" && pathname.startsWith(i.href)))
    .sort((a, b) => b.href.length - a.href.length)[0]

  if (status === "loading") return <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Loading...</div>
  if (!session || session.user?.role !== "admin") redirect("/auth/login")

  return (
    <div className="min-h-screen flex bg-[#F7F7FA]">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 flex-col fixed h-full bg-[#1E2350] text-white">
        <div className="px-4 pb-4 pt-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Image src="/download/mark-light.png" alt="" width={26} height={25} />
            <div>
              <p className="text-[13px] font-semibold tracking-[0.28em] leading-none">VCHUKI</p>
              <p className="mt-1 text-[9px] font-semibold tracking-[0.25em] text-[#E2BC4F]">ADMIN</p>
            </div>
          </div>
          <Link href="/" className="mt-4 flex items-center gap-1.5 text-[12.5px] text-white/55 hover:text-white transition-colors">
            <ArrowLeft className="h-3 w-3" /> Back to store
          </Link>
        </div>

        <nav className="flex-1 p-2 overflow-auto">
          <GroupedNav pathname={pathname} size="desktop" badges={badges} />
        </nav>

        <div className="p-3 border-t border-white/10">
          <div className="flex items-center gap-2 px-2 py-1.5">
            <div className="h-7 w-7 rounded-full bg-[#E2BC4F] flex items-center justify-center text-[12.5px] font-bold text-[#1A1608]">
              {session.user?.name?.charAt(0) || "A"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium truncate text-white">{session.user?.name}</p>
              <p className="text-[12px] text-white/50 truncate">{session.user?.email}</p>
            </div>
            <button onClick={() => signOut({ callbackUrl: "/" })} aria-label="Sign out" className="text-white/50 hover:text-white transition-colors">
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 h-12 bg-[#1E2350] text-white flex items-center justify-between px-4">
        <button onClick={() => setMobileMenuOpen(true)} aria-label="Menu" className="text-white">
          <Menu className="h-5 w-5" />
        </button>
        <span className="flex items-center gap-2">
          <Image src="/download/mark-light.png" alt="" width={20} height={19} />
          <span className="text-[13px] font-semibold tracking-[0.25em]">VCHUKI</span>
          <span className="text-[8.5px] font-semibold tracking-[0.2em] text-[#E2BC4F]">ADMIN</span>
        </span>
        <Link href="/" className="text-[12px] text-white/70 uppercase tracking-wider font-medium">Store →</Link>
      </div>

      {/* Mobile Menu Drawer - all nav items */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[60] md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 220 }}
              className="absolute left-0 top-0 h-full w-[80vw] max-w-[300px] bg-[#1E2350] text-white overflow-y-auto"
            >
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Image src="/download/mark-light.png" alt="" width={24} height={23} />
                  <div>
                    <p className="text-[13px] font-semibold tracking-[0.28em] leading-none">VCHUKI</p>
                    <p className="mt-1 text-[9px] font-semibold tracking-[0.25em] text-[#E2BC4F]">ADMIN</p>
                  </div>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="h-8 w-8 flex items-center justify-center rounded-md border border-white/20 text-white/70">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="p-2">
                <GroupedNav pathname={pathname} size="mobile" badges={badges} onNavigate={() => setMobileMenuOpen(false)} />
              </nav>

              <div className="p-3 border-t border-white/10">
                <div className="flex items-center gap-2 px-2 py-1.5">
                  <div className="h-7 w-7 rounded-full bg-[#E2BC4F] flex items-center justify-center text-[12.5px] font-bold text-[#1A1608]">
                    {session?.user?.name?.charAt(0) || "A"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium truncate text-white">{session?.user?.name}</p>
                    <p className="text-[12px] text-white/50 truncate">{session?.user?.email}</p>
                  </div>
                  <button onClick={() => signOut({ callbackUrl: "/" })} aria-label="Sign out" className="text-white/50 hover:text-white transition-colors">
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="admin-root min-w-0 flex-1 md:ml-60 pt-12 md:pt-0 pb-16 md:pb-0">
        {/* Desktop top bar — where you are, and a way out to the live store */}
        <div className="sticky top-0 z-40 hidden h-12 items-center border-b border-[#E5E5EB] bg-white/90 px-7 backdrop-blur md:flex">
          <p className="flex-1 text-[13px] text-[#6B6C80]">
            {current?.group && <><span>{current.group}</span><span className="mx-2 text-[#C4C5D3]">/</span></>}
            <span className="font-semibold text-[#16161D]">{current?.label || "Admin"}</span>
          </p>
          <Link href="/" target="_blank" className="flex items-center gap-1.5 rounded-md border border-[#E5E5EB] px-3 py-1.5 text-[12.5px] font-medium text-[#262C66] hover:border-[#262C66]">
            View store <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mx-auto max-w-7xl p-4 md:p-7">{children}</div>
      </main>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/98 backdrop-blur-md">
        <div className="grid grid-cols-5 h-14">
          {nav.slice(0, 4).map((item) => {
            const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
            return (
              <Link key={item.href} href={item.href} className={`relative flex flex-col items-center justify-center gap-0.5 ${active ? "text-[#262C66] font-semibold before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:bg-[#262C66]" : "text-muted-foreground"}`}>
                <item.icon className="h-4 w-4" strokeWidth={1.5} />
                <span className="text-[11px] font-medium">{item.label}</span>
              </Link>
            )
          })}
          <button onClick={() => setMobileMenuOpen(true)} className="flex flex-col items-center justify-center gap-0.5 text-muted-foreground">
            <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
            <span className="text-[11px] font-medium">More</span>
          </button>
        </div>
      </div>
    </div>
  )
}
