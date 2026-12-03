"use client"

import { Moon, Sun } from "lucide-react"

import { cn } from "@/lib/utils"

/** localStorage key holding "dark" or "light"; read before paint by `themeScript`. */
export const THEME_KEY = "cms-theme"

/**
 * Runs in <head> before the page paints, so a saved dark choice never flashes light first.
 * No saved choice: light, the CMS's usual look.
 */
export const themeScript = `try{var d=localStorage.getItem("${THEME_KEY}")==="dark";document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light"}catch(e){}`

/**
 * Light / dark switch. The icon follows the `dark` class through CSS (moon in light, sun in
 * dark), so the server and browser render the same markup.
 */
export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const root = document.documentElement
    const dark = !root.classList.contains("dark")
    root.classList.toggle("dark", dark)
    root.style.colorScheme = dark ? "dark" : "light"
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light")
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark mode"
      title="Light / dark mode"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full border bg-card text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
    >
      <Moon className="size-4 dark:hidden" aria-hidden />
      <Sun className="hidden size-4 dark:block" aria-hidden />
    </button>
  )
}
