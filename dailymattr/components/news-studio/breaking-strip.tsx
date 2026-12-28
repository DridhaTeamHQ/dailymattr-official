import Link from "next/link"

import type { StudioStory } from "@/lib/news-studio"
import { breakingScore, dedupeStories, isBreaking } from "./format"

/**
 * The stories for the Breaking strip: the newest page's breaking ones (editor-rated, carried by
 * several outlets, under a day old), hottest first; with none, the hottest of the 10 newest.
 */
export function pickBreaking(stories: StudioStory[], now: number) {
  const head = dedupeStories(stories)
  const score = (s: StudioStory) => breakingScore(s, now)
  const hot = head.filter((s) => isBreaking(s, now)).sort((a, b) => score(b) - score(a))
  return (hot.length ? hot : [...head.slice(0, 10)].sort((a, b) => score(b) - score(a))).slice(0, 6)
}

/**
 * News Studio's Breaking strip: a full-width bar right under the site's navigation, like a TV
 * news ticker. A red Breaking tab on the left, the day's hottest headlines scrolling past
 * (hover or keyboard focus pauses them, and they stand still for people who ask for less motion).
 */
export function BreakingStrip({ stories }: { stories: StudioStory[] }) {
  if (!stories.length) return null
  const row = (copy: "a" | "b") => (
    <div className="flex shrink-0 items-center" aria-hidden={copy === "b" || undefined}>
      {stories.map((s) => (
        <Link
          key={`${copy}-${s.id}`}
          href={s.href}
          tabIndex={copy === "b" ? -1 : undefined}
          className="flex shrink-0 items-center gap-2.5 px-5 text-[0.8125rem] font-medium whitespace-nowrap text-white/90 hover:text-white hover:underline"
        >
          <span className="size-1 shrink-0 rounded-full bg-[#e33b3b]" aria-hidden />
          {s.headline}
        </Link>
      ))}
    </div>
  )
  return (
    <nav aria-label="Breaking news" className="relative flex h-10 items-stretch overflow-hidden bg-[#141417] sm:h-11">
      <style>{`@keyframes studio-ticker{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion: reduce){.studio-ticker{animation:none!important}}`}</style>
      <span className="z-[1] flex shrink-0 items-center gap-2 bg-[#e33b3b] px-4 text-[0.6875rem] font-bold tracking-[0.09em] text-white uppercase sm:px-6 lg:pl-[64px]">
        <span className="size-1.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" aria-hidden />
        Breaking
      </span>
      <div className="group flex flex-1 items-center overflow-hidden">
        <div
          className="studio-ticker flex w-max items-center group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]"
          style={{ animation: `studio-ticker ${Math.max(30, stories.length * 10)}s linear infinite` }}
        >
          {row("a")}
          {row("b")}
        </div>
      </div>
      <span className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#141417] to-transparent" aria-hidden />
    </nav>
  )
}
