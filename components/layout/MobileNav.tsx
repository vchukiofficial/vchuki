"use client"

import Link from "next/link"
import Image from "next/image"
import { Compass, Heart, User, ShoppingBag } from "lucide-react"
import { useUIStore } from "@/store/uiStore"
import { useCartStore } from "@/store/cartStore"
import { usePathname } from "next/navigation"

/** Bottom tab bar on phones — same pattern as the VCHUKI app: uppercase labels, indigo top bar on the active tab. */
export default function MobileNav() {
  const { toggleCart } = useUIStore()
  const units = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0))
  const pathname = usePathname()

  const tabs = [
    { href: "/", label: "HOME", mark: true },
    { href: "/shop", icon: Compass, label: "SHOP" },
    { href: "/account/wishlist", icon: Heart, label: "SAVED" },
    { href: "/account", icon: User, label: "ACCOUNT" },
  ] as const

  return (
    <nav aria-label="Main" className="fixed bottom-0 left-0 right-0 z-50 border-t border-[#E5E5EB] bg-white/98 backdrop-blur-md md:hidden safe-area-bottom">
      <div className="grid h-[58px] grid-cols-5">
        {tabs.map((tab) => {
          const active = tab.href === "/shop" ? pathname.startsWith("/shop") : tab.href === "/account" ? pathname === "/account" : pathname === tab.href
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${active ? "text-[#262C66]" : "text-[#6B6C80]"}`}>
              {active && <span className="absolute inset-x-0 top-0 h-0.5 bg-[#262C66]" />}
              {"mark" in tab ? (
                <Image src="/download/mark-dark.png" alt="" width={20} height={19} className={active ? "" : "opacity-50"} />
              ) : (
                <tab.icon className="h-5 w-5" strokeWidth={active ? 1.8 : 1.4} />
              )}
              <span className={`text-[9.5px] tracking-[0.06em] ${active ? "font-semibold" : "font-medium"}`}>{tab.label}</span>
            </Link>
          )
        })}
        <button onClick={toggleCart} className="relative flex flex-col items-center justify-center gap-1 text-[#6B6C80]" aria-label={`Cart, ${units} items`}>
          <ShoppingBag className="h-5 w-5" strokeWidth={1.4} />
          {units > 0 && (
            <span className="absolute left-1/2 top-1.5 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-white bg-[#E5232E] px-1 text-[9px] font-bold text-white">
              {units > 9 ? "9+" : units}
            </span>
          )}
          <span className="text-[9.5px] font-medium tracking-[0.06em]">CART</span>
        </button>
      </div>
    </nav>
  )
}
