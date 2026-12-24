"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"

import { cn } from "@/lib/utils"

// Top-nav pages. User management lives in the account menu (user-menu.tsx), not here.
const links = [
  { href: "/", label: "Dashboard" },
  { href: "/news", label: "News" },
  { href: "/news-studio", label: "News Studio" },
  { href: "/seo", label: "SEO" },
  { href: "/qix", label: "Qix" },
  { href: "/trax", label: "Trax" },
  { href: "/messages", label: "Messages" },
]

/** The only pages content creators have, so their nav shows just these. */
const creatorPages = ["/news", "/news-studio", "/messages"]

function linksFor(role: string) {
  return role === "content_creator" ? links.filter((link) => creatorPages.includes(link.href)) : links
}

function isActive(href: string, pathname: string) {
  // "/news" isn't current on "/news-studio": whole path segments only.
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * Page links as pills, like the website's news section pills: the current page in blue.
 * Shown from laptop width (1024px) up; phones and tablets get `MobileNav` instead.
 */
export function NavLinks({ role }: { role: string }) {
  const pathname = usePathname()

  return (
    <nav className="-my-2 hidden min-w-0 items-center gap-1 overflow-x-auto py-2 lg:flex">
      {linksFor(role).map((link) => {
        const active = isActive(link.href, pathname)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}

/**
 * Phones: a round menu button (matching the theme toggle) that drops the page links down
 * under the header as full-width pills. Closes on navigation, Escape or a tap outside.
 */
export function MobileNav({ role }: { role: string }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [shownPath, setShownPath] = useState(pathname)

  // Close whenever the page changes. Set during render, React's pattern for state that
  // follows a prop.
  if (pathname !== shownPath) {
    setShownPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="cms-mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-card text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
      </button>

      {open && (
        <>
          {/* Tap outside to close; starts under the header so the header stays usable. */}
          <div className="fixed inset-x-0 top-0 bottom-0 -z-10 bg-black/10" aria-hidden onClick={() => setOpen(false)} />
          <nav
            id="cms-mobile-nav"
            className="absolute inset-x-0 top-full border-b bg-card px-4 py-3 shadow-lg"
          >
            <ul className="flex flex-col gap-1">
              {linksFor(role).map((link) => {
                const active = isActive(link.href, pathname)
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-11 items-center rounded-full px-4 text-base font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        </>
      )}
    </div>
  )
}
