import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"

export function AnnouncementBar() {
  return (
    // Phones (Figma 10110:7977): a 40px bar with 20px gutters, 16px icons 8px off the text.
    // NIA pins its root to 16px; zoom by the laptop ratio there so the bar matches other pages.
    <div className="flex h-9 items-center justify-center bg-primary px-4 text-sm max-sm:h-10 max-sm:px-5 font-medium text-primary-foreground [.nia-layout_&]:lg:[zoom:var(--site-scale-auto,1)]">
      <Sparkles className="mr-1.5 size-3.5 shrink-0 max-sm:mr-2 max-sm:size-4" />
      <span className="truncate">
        <span className="sm:hidden">What matters today.</span>
        <span className="hidden sm:inline">Read, watch and listen to what matters today.</span>
      </span>
      <Link
        href="/news/"
        className="ml-1.5 max-sm:ml-2 inline-flex shrink-0 items-center gap-1 self-stretch font-normal text-primary-foreground/85 hover:text-primary-foreground"
      >
        Read more
        <ArrowRight className="size-3.5 max-sm:size-4" />
      </Link>
    </div>
  )
}
