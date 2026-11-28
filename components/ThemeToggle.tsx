"use client"

import { useEffect } from "react"

/**
 * The site has one light theme (like Nobero and the VCHUKI app). The old dark mode turned on by itself on
 * phones set to dark and made the new indigo/white design unreadable, so this now just clears any saved
 * dark preference. Kept as a component so existing imports keep working.
 */
export function ThemeToggle() {
  useEffect(() => {
    document.documentElement.classList.remove("dark")
    try {
      localStorage.removeItem("vchuki-theme")
    } catch {}
  }, [])
  return null
}
