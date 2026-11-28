"use client"

import { useEffect, useState } from "react"
import { ChevronUp } from "lucide-react"

/** Nobero's floating "back to top" square — fades and lifts in after a few screens of scrolling. */
export function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const on = () => setShow(window.scrollY > 900)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  return (
    <button
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`fixed bottom-[78px] right-3.5 z-40 grid h-12 w-12 place-items-center rounded-md bg-white text-[#262C66] shadow-[0_4px_14px_rgba(11,15,46,0.2)] transition-all duration-300 md:bottom-8 md:right-8 ${
        show ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-90 opacity-0"
      }`}>
      <ChevronUp className="h-6 w-6" strokeWidth={2} />
    </button>
  )
}
