"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Menu } from "lucide-react"

import { useDarkRoute } from "@/components/shared/route-theme"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { DownloadButton } from "./download-button"
import { LanguageSwitcher } from "./language-switcher"
import { Logo } from "./logo"
import { formatItems, leftLinks, rightLinks } from "./nav-config"

export function MobileMenu() {
  const [open, setOpen] = useState(false)
  const dark = useDarkRoute()
  // Close the sheet after any link is tapped (same-page links would otherwise leave it open).
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label="Open menu" className="max-sm:size-10" />}
      >
        <Menu className="size-4 max-sm:size-6" />
      </SheetTrigger>
      {/* The sheet is portalled to <body>, outside RouteTheme's wrapper, so it takes the
          dark token scope itself on dark routes.
          Phones (Figma 10092:7687): the menu fills the screen. A 64px header (logo left, the
          close button 20px from the right edge), the links as full-width rows split by
          hairlines with the formats as a two-column grid of tiles, then Log in and Get the
          app as full-width buttons pinned to the bottom. It scrolls if the screen is short. */}
      <SheetContent
        side="right"
        className={cn(
          "w-72 overflow-hidden rounded-l-3xl max-sm:data-[side=right]:w-full max-sm:gap-0 max-sm:overflow-y-auto max-sm:rounded-none max-sm:data-[side=right]:border-l-0 max-sm:[&>[data-slot=sheet-close]]:top-3 max-sm:[&>[data-slot=sheet-close]]:right-5 max-sm:[&>[data-slot=sheet-close]]:size-10 max-sm:[&>[data-slot=sheet-close]_svg]:size-6",
          dark && "theme-nia"
        )}
      >
        <SheetHeader className="max-sm:h-16 max-sm:shrink-0 max-sm:justify-center max-sm:border-b max-sm:border-border max-sm:px-5 max-sm:py-0">
          <SheetTitle>
            <Logo className="h-5 max-sm:h-7" />
          </SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-1 px-4 max-sm:flex-1 max-sm:gap-0 max-sm:px-5 max-sm:pt-2">
          {[...leftLinks, ...rightLinks].map((l) =>
            l.menu === "features" ? (
              // No dropdown on mobile - the formats are listed inline instead.
              <div key={l.label} className="flex flex-col">
                <span className="px-2 py-2 text-sm text-muted-foreground max-sm:border-b max-sm:border-border max-sm:px-0 max-sm:py-4">
                  {l.label}
                </span>
                {/* Phones: 48px tiles, two to a row, each with its blurb on a second line */}
                <div className="flex flex-col max-sm:grid max-sm:grid-cols-2 max-sm:gap-2 max-sm:border-b max-sm:border-border max-sm:pb-4">
                {/* NIA leads the list, as it does in the desktop Features dropdown */}
                <Link
                  href="/nia/"
                  onClick={close}
                  className="flex items-center gap-2 rounded-md py-2 pr-2 pl-5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground max-sm:min-h-12 max-sm:flex-wrap max-sm:content-center max-sm:gap-x-2 max-sm:gap-y-0 max-sm:rounded-xl max-sm:bg-muted max-sm:pr-4 max-sm:pl-4 max-sm:py-1.5"
                >
                  <Image src="/nav-menu/nia-icon.svg" alt="" width={16} height={16} />
                  NIA
                  <span className="text-xs text-muted-foreground/70 max-sm:basis-full">Your AI assistant</span>
                </Link>
                {formatItems.map((f) => (
                  <Link
                    key={f.href}
                    onClick={close}
                    href={f.href}
                    className="rounded-md py-2 pr-2 pl-5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground max-sm:flex max-sm:min-h-12 max-sm:flex-col max-sm:justify-center max-sm:rounded-xl max-sm:bg-muted max-sm:pr-4 max-sm:pl-4 max-sm:py-1.5"
                  >
                    {f.name}
                    <span className="ml-2 text-xs text-muted-foreground/70 max-sm:ml-0">
                      {f.description}
                    </span>
                  </Link>
                ))}
                </div>
              </div>
            ) : (
              <Link
                key={l.label}
                onClick={close}
                href={l.href ?? "#"}
                className="rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground max-sm:rounded-none max-sm:border-b max-sm:border-border max-sm:px-0 max-sm:py-4"
              >
                {l.label}
              </Link>
            )
          )}
          <Separator className="my-3 max-sm:hidden" />
          {/* Phones: pushed to the bottom of the screen; region on its own row, then Log in
              and Get the app as full-width 48px buttons. Elsewhere the wrapper vanishes. */}
          <div className="contents max-sm:mt-auto max-sm:flex max-sm:flex-col max-sm:gap-3 max-sm:pt-4 max-sm:pb-8">
            <div className="flex items-center justify-between px-2 max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:px-0">
              <div className="contents max-sm:-ml-1.5 max-sm:flex max-sm:pb-2">
                <LanguageSwitcher />
              </div>
              <Link
                href="/login/"
                onClick={close}
                className="text-sm font-medium text-foreground max-sm:flex max-sm:h-12 max-sm:items-center max-sm:justify-center max-sm:rounded-xl max-sm:border max-sm:border-border"
              >
                Log in
              </Link>
            </div>
            <DownloadButton className="mt-4 h-11 w-full justify-between rounded-xl pr-2 pl-4 text-sm max-sm:mt-0 max-sm:h-12 max-sm:pr-3 max-sm:pl-5" />
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  )
}
