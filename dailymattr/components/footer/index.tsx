import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { PANEL_WIDTH } from "@/components/shared/layout"
import { appStoreLinks, footerGroups, type FooterGroup } from "./footer-links"
import { FooterSocialLinks } from "./social-links"
import { SummarizeWithAI } from "./summarize-with-ai"

/**
 * Site footer. Left: brand, newsletter sign-up, app badges and "Ask your AI" tiles. Right: the five
 * link columns side by side. Under a hairline: copyright and company IDs with the social icons in a
 * row, then the addresses and trademark notice. Colours come from theme
 * tokens so it is light on regular pages; inside `.theme-nia` only the colours go dark.
 * NIA pins its root font to 16px, so there it is zoomed by the laptop ratio
 * (--site-scale-auto) to come out the same size as on every other page.
 *
 * On laptops and desktops the top border is off, except after a page marked `data-footer-divider`
 * (the news list pages), which keep the hairline between their content and the footer.
 *
 * After a page that ends in a full-bleed photo (`data-full-bleed`), it drops the top border and
 * takes Figma's 97px top gap. cacheComponents keeps visited pages mounted as hidden <main>s
 * (React Activity: inline `display: none !important`) between the live page and the footer,
 * so the rule looks at any earlier <main> that isn't hidden, not just the adjacent one.
 */
export function Footer() {
  return (
    <footer className="w-full border-t border-border bg-background px-5 pt-16 pb-10 max-sm:pt-10 max-sm:pb-8 sm:px-6 lg:px-16 lg:border-t-0 lg:[main:not([style*='display:_none'])[data-footer-divider]~&]:border-t lg:pt-12 [main:not([style*='display:_none']):has(>[data-full-bleed]:last-child)~&]:border-t-0 lg:[main:not([style*='display:_none']):has(>[data-full-bleed]:last-child)~&]:pt-[6.0625rem] [.theme-nia_&]:bg-[#0b0b0d] [.nia-layout_&]:lg:pt-[6.0625rem] [.nia-layout_&]:lg:[zoom:var(--site-scale-auto,1)]">
      {/* Lines up with the wide panels above (PANEL_WIDTH) */}
      <div className={cn(PANEL_WIDTH, "flex flex-col")}>
        <div className="flex flex-col gap-12 max-sm:gap-10 lg:flex-row lg:justify-between lg:gap-20">
          {/* Brand, newsletter, app badges, "Ask your AI" */}
          <div className="flex min-w-0 flex-col gap-10 max-sm:gap-8 lg:max-w-[30rem]">
            <div className="flex flex-col gap-4 max-sm:gap-3">
              <Link href="/" aria-label="dailymattr home" className="block w-fit">
                <Image src="/footer/logo.svg" alt="dailymattr" width={150} height={31} className="block max-sm:h-auto max-sm:w-[8.5rem] [.nia-layout_&]:lg:[zoom:calc(1/var(--site-scale-auto,1))]" />
              </Link>
              <p className="text-base leading-6 text-muted-foreground [.theme-nia_&]:text-white/55">
                &quot;dailymattr&quot; brings you the story behind the headline with context, clarity, and
                perspective that help you understand what really matters.
              </p>
            </div>

            <div className="flex flex-col items-start gap-1">
              <p className="text-base leading-6 text-foreground">Sign up for email updates</p>
              <p className="text-base leading-6 text-muted-foreground [.theme-nia_&]:text-white/55">
                Keep up with latest stories, features, and more from &quot;dailymattr&quot;.
              </p>
              <Button
                nativeButton={false}
                render={<Link href="/newsletter/" />}
                className="mt-3 h-11 gap-2 rounded-full pr-2 pl-5 max-sm:h-12 max-sm:gap-3 max-sm:pr-3 text-base leading-6 font-medium tracking-[-0.01rem]"
              >
                Subscribe to newsletter
                <span className="flex size-7 items-center justify-center rounded-full bg-primary-foreground/20">
                  <ArrowUpRight className="size-3.5" />
                </span>
              </Button>
            </div>

            <AppBadges />
            <SummarizeWithAI />
          </div>

          {/* Link columns, as before: all five groups side by side on desktop, two to a row on phones */}
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-12 gap-y-10 max-sm:gap-x-5 max-sm:gap-y-8 sm:grid-cols-3 md:grid-cols-5 md:gap-x-8 lg:flex lg:shrink-0 lg:gap-10 xl:gap-20"
          >
            {footerGroups.map((g) => (
              <FooterGroupLinks key={g.title} group={g} />
            ))}
          </nav>
        </div>

        {/* Bottom bar: copyright and company IDs, the social icons in a row on the right */}
        <div className="mt-16 flex flex-col gap-4 border-t border-border pt-6 max-sm:mt-10 text-[12px] leading-5 text-muted-foreground lg:flex-row lg:items-center lg:justify-between lg:gap-8 [.theme-nia_&]:border-white/10 [.theme-nia_&]:text-white/50">
          <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-8">
            <p className="shrink-0">© 2026 Dridha Technologies Private Limited. All rights reserved.</p>
            <p className="shrink-0">CIN: U72200AP2012PTC079042 · GSTIN: 36AAECD1503G1Z6</p>
          </div>
          <FooterSocialLinks />
        </div>

        {/* Registered and corporate addresses, one line each where there is room, then the
            trademark notice. */}
        <address className="mt-4 flex min-w-0 flex-col gap-1 text-[12px] leading-5 not-italic text-muted-foreground [.theme-nia_&]:text-white/50">
          <p className="xl:whitespace-nowrap">
            <span className="text-foreground [.theme-nia_&]:text-white/70">Registered address:</span> Dridha
            Technologies Private Limited, #443/A/54, Road Number 86, Jubilee Hills, Hyderabad, Telangana,
            India 500 033
          </p>
          <p className="xl:whitespace-nowrap">
            <span className="text-foreground [.theme-nia_&]:text-white/70">Corporate address:</span> Encore
            Developers, Kavuri Hills Rd, Kakatiya Hills, CBI Colony, Madhapur, Hyderabad, Telangana, India 500 081
          </p>
          <p className="mt-2">
            The trademarks, logos, and service marks displayed on this site are the property of their
            respective owners.
          </p>
        </address>
      </div>
    </footer>
  )
}

/** A column title, above its grey links. */
function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-md leading-7 tracking-[-0.02rem] text-foreground max-sm:leading-6">{children}</p>
  )
}

/** Files like /sitemap.xml aren't pages: a plain link, so the browser loads them itself. */
function FooterLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return href.endsWith(".xml") ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  )
}

/** One footer column: its title and links. */
function FooterGroupLinks({ group }: { group: FooterGroup }) {
  return (
    <div className="flex flex-col gap-3 whitespace-nowrap max-sm:gap-2">
      <GroupTitle>{group.title}</GroupTitle>
      <ul className="flex flex-col max-sm:gap-2 lg:gap-1">
        {group.links.map((l) => (
          <li key={l.label}>
            <FooterLink
              href={l.href}
              className="inline-flex min-h-9 items-center max-sm:min-h-6 text-base leading-6 tracking-[-0.01rem] text-[#696969] transition-colors hover:text-foreground lg:min-h-0"
            >
              {l.label}
            </FooterLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** "Get the app" and the App Store and Google Play badges. */
function AppBadges({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <p className="text-base leading-6 tracking-[-0.01rem] text-foreground [.theme-nia_&]:text-white/85">Get the app</p>
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={appStoreLinks.apple}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Download on the App Store"
          className="block transition-opacity hover:opacity-85"
        >
          <Image src="/downlods/apple.png" alt="Download on the App Store" width={126} height={40} className="block h-10 w-auto" />
        </a>
        <a
          href={appStoreLinks.google}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Get it on Google Play"
          className="block transition-opacity hover:opacity-85"
        >
          <Image src="/downlods/Text.png" alt="Get it on Google Play" width={134} height={40} className="block h-10 w-auto" />
        </a>
      </div>
    </div>
  )
}
