"use client"

import Link from "next/link"
import { Home, Grid, Heart, User, ShoppingCart } from "lucide-react"
import { useUIStore } from "@/store/uiStore"
import { useCartStore } from "@/store/cartStore"
import { usePathname } from "next/navigation"

export default function MobileNav() {
  const { toggleCart } = useUIStore()
  const units = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0))
  const pathname = usePathname()

  const tabs = [
    { href: "/", icon: Home, label: "Home" },
    { href: "/shop", icon: Grid, label: "Shop" },
    { href: "/account/wishlist", icon: Heart, label: "Saved" },
    { href: "/account", icon: User, label: "You" },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/98 backdrop-blur-md border-t border-[#c4956a]/15 md:hidden safe-area-bottom">
      <div className="grid grid-cols-5 h-[56px]">
        {tabs.map((tab) => {
          const active = tab.href === "/shop" ? pathname.startsWith("/shop") : pathname === tab.href
          return (
            <Link key={tab.href} href={tab.href} className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${active ? "text-[#c4956a]" : "text-muted-foreground"}`}>
              <tab.icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.5} />
              <span className="text-[9px] tracking-wide font-medium">{tab.label}</span>
            </Link>
          )
        })}
        <button onClick={toggleCart} className="flex flex-col items-center justify-center gap-0.5 text-muted-foreground relative">
          <ShoppingCart className="h-[18px] w-[18px]" strokeWidth={1.5} />
          {units > 0 && (
            <span className="absolute top-1.5 left-1/2 ml-1 min-w-4 h-4 px-1 rounded-full bg-[#c4956a] text-white text-[9px] font-bold flex items-center justify-center">
              {units > 9 ? "9+" : units}
            </span>
          )}
          <span className="text-[9px] tracking-wide font-medium">Bag</span>
        </button>
      </div>
    </div>
  )
}
