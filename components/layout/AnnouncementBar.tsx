"use client"

import { ANNOUNCEMENTS, FREE_SHIPPING_THRESHOLD } from "@/lib/constants"

/** Indigo ticker that scrolls continuously, like Nobero's and the VCHUKI app's. */
export function AnnouncementBar() {
  const items = [
    ...ANNOUNCEMENTS,
    `Free shipping above ₹${FREE_SHIPPING_THRESHOLD.toLocaleString("en-IN")}`,
    "Cash on delivery across India",
    "Handcrafted in Jodhpur",
  ]
  const line = items.join("     •     ") + "     •     "
  return (
    <div className="flex h-9 items-center overflow-hidden bg-[#262C66] text-white" aria-label={items.join(". ")}>
      <div className="flex shrink-0 animate-marquee whitespace-pre text-[13px] font-medium tracking-[0.03em] motion-reduce:animate-none" aria-hidden>
        <span>{line}</span>
        <span>{line}</span>
      </div>
    </div>
  )
}
