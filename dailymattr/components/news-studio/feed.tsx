"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"

import type { StudioStory } from "@/lib/news-studio"
import { cn } from "@/lib/utils"
import { LeadStory, RailStory, SideStory, StudioCard } from "./cards"
import { breakingScore, dayHeading, dayOf, dedupeStories, isBreaking } from "./format"
import { NewsletterSignup } from "./newsletter-signup"

// The News Studio front page, after the old site's: a Breaking strip, the Top stories band
// (a big lead between a pair of side stories and a list of headlines), then each day's stories.
// A day's busiest sections (4+ stories) get a row of their own; the rest follow in columns.
// "Load more" fetches the next page (app/api/news-studio) and adds it below.

/** Uppercase section heading over a dark rule, as on the old front page. */
function Kicker({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <div className={cn("mb-5 border-t pt-2.5", muted ? "border-[#d4d4da]" : "border-[#141417]")}>
      <h2 className={cn("text-xs leading-4 font-bold tracking-[0.1em] uppercase", muted ? "text-[#6b6b73]" : "text-[#141417]")}>
        {children}
      </h2>
    </div>
  )
}

/** The day's hottest headlines scrolling past, with a red Breaking tab; hover pauses it. */
function BreakingStrip({ stories }: { stories: StudioStory[] }) {
  if (!stories.length) return null
  const row = (copy: string) => (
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
    <div className="relative flex h-10 items-stretch overflow-hidden rounded-full bg-[#141417]">
      <style>{`@keyframes studio-ticker{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion: reduce){.studio-ticker{animation:none!important}}`}</style>
      <span className="z-[1] flex shrink-0 items-center gap-1.5 rounded-full bg-[#e33b3b] px-4 text-[0.6875rem] font-bold tracking-[0.09em] text-white uppercase">
        <span className="size-1.5 animate-pulse rounded-full bg-white" aria-hidden />
        Breaking
      </span>
      <div className="group flex flex-1 items-center overflow-hidden">
        <div
          className="studio-ticker flex w-max items-center group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
          style={{ animation: `studio-ticker ${Math.max(30, stories.length * 10)}s linear infinite` }}
        >
          {row("a")}
          {row("b")}
        </div>
      </div>
      <span className="pointer-events-none absolute inset-y-0 right-0 w-12 rounded-r-full bg-gradient-to-l from-[#141417] to-transparent" aria-hidden />
    </div>
  )
}

export function StudioFeed({
  initial,
  initialHasMore,
  initialNextOffset,
  section,
  query,
  today,
  now,
}: {
  initial: StudioStory[]
  initialHasMore: boolean
  /** Where the next page starts in the database (rows read so far, shown or not). */
  initialNextOffset: number
  /** The section filter (a label slug like "national") and search, for "Load more". */
  section: string
  query: string
  /** Today in India (YYYY-MM-DD) and the render time, from the server, so both renders match. */
  today: string
  now: number
}) {
  const [pages, setPages] = useState<StudioStory[]>([])
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [nextOffset, setNextOffset] = useState(initialNextOffset)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  const all = useMemo(() => dedupeStories([...initial, ...pages.filter((p) => !initial.some((s) => s.id === p.id))]), [initial, pages])
  // The strip and the band come from the first page only, so they stay put as pages load.
  const head = useMemo(() => all.filter((s) => initial.some((i) => i.id === s.id)), [all, initial])

  const breaking = useMemo(() => {
    const score = (s: StudioStory) => breakingScore(s, now)
    const hot = head.filter((s) => isBreaking(s, now)).sort((a, b) => score(b) - score(a))
    return (hot.length ? hot : [...head.slice(0, 10)].sort((a, b) => score(b) - score(a))).slice(0, 6)
  }, [head, now])

  const { lead, side, rail, rest } = useMemo(() => {
    const ranked = [...head].sort((a, b) => breakingScore(b, now) - breakingScore(a, now))
    const lead = ranked.find((s) => s.image) ?? ranked[0] ?? null
    const used = new Set(lead ? [lead.id] : [])
    const side = ranked.filter((s) => !used.has(s.id) && s.image).slice(0, 2)
    for (const s of ranked) {
      if (side.length >= 2) break
      if (!used.has(s.id) && !side.includes(s)) side.push(s)
    }
    side.forEach((s) => used.add(s.id))
    const rail = ranked.filter((s) => !used.has(s.id)).slice(0, 5)
    rail.forEach((s) => used.add(s.id))
    return { lead, side, rail, rest: all.filter((s) => !used.has(s.id)) }
  }, [head, all, now])

  // Each day's stories; a section with 4+ stories that day gets its own row (at most 3 rows).
  const days = useMemo(() => {
    const byDay = new Map<string, StudioStory[]>()
    for (const s of rest) {
      const key = dayOf(s.publishedAt)
      byDay.set(key, [...(byDay.get(key) ?? []), s])
    }
    return [...byDay.entries()]
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([key, stories]) => {
        const bySection = new Map<string, StudioStory[]>()
        for (const s of stories) if (s.section) bySection.set(s.section, [...(bySection.get(s.section) ?? []), s])
        const sections = [...bySection.entries()]
          .filter(([, list]) => list.length >= 4)
          .sort((a, b) => b[1].length - a[1].length)
          .slice(0, 3)
          .map(([label, list]) => ({
            label,
            stories: [...list].sort((a, b) => breakingScore(b, now) - breakingScore(a, now)).slice(0, 4),
          }))
        const inRows = new Set(sections.flatMap((r) => r.stories.map((s) => s.id)))
        return {
          key,
          heading: dayHeading(stories[0].publishedAt, today),
          isToday: key === today,
          sections,
          stories: stories.filter((s) => !inRows.has(s.id)),
        }
      })
  }, [rest, now, today])

  async function loadMore() {
    setLoading(true)
    setFailed(false)
    try {
      const params = new URLSearchParams({ offset: String(nextOffset) })
      if (section) params.set("section", section)
      if (query) params.set("q", query)
      const res = await fetch(`/api/news-studio?${params}`)
      if (!res.ok) throw new Error(String(res.status))
      const data = (await res.json()) as { items: StudioStory[]; hasMore: boolean; nextOffset: number }
      setPages((p) => [...p, ...data.items])
      setHasMore(data.hasMore)
      setNextOffset(data.nextOffset)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-11">
      {!query && <BreakingStrip stories={breaking} />}

      {lead && (
        <section>
          <Kicker>Top stories</Kicker>
          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_minmax(0,1fr)]">
            <div className="order-1 lg:order-2 lg:border-x lg:border-[#ececf0] lg:px-7">
              <LeadStory story={lead} />
            </div>
            <div className="order-2 flex flex-col gap-5 divide-y divide-[#ececf0] lg:order-1 [&>*+*]:pt-5">
              {side.map((s, i) => (
                <SideStory key={s.id} story={s} prominent={i === 0} />
              ))}
            </div>
            <div className="order-3 flex flex-col divide-y divide-[#ececf0]">
              {rail.map((s) => (
                <RailStory key={s.id} story={s} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* The newsletter carries these stories: offer it once the reader has seen the top ones. */}
      <NewsletterSignup />

      {days.map((day) => (
        <section key={day.key}>
          <Kicker muted={!day.isToday}>{day.heading}</Kicker>
          {day.sections.map((row) => (
            <div key={row.label} className="mb-9">
              <div className="mb-4 flex items-center gap-3">
                <h3 className="text-xs leading-4 font-bold tracking-[0.12em] text-brand-blue-deep uppercase">{row.label}</h3>
                <span className="h-px flex-1 bg-[#ececf0]" aria-hidden />
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {row.stories.map((s) => (
                  <StudioCard key={s.id} story={s} />
                ))}
              </div>
            </div>
          ))}
          {day.sections.length > 0 && day.stories.length > 0 && (
            <div className="mb-4 flex items-center gap-3">
              <h3 className="text-xs leading-4 font-bold tracking-[0.12em] text-[#6b6b73] uppercase">Also in the news</h3>
              <span className="h-px flex-1 bg-[#ececf0]" aria-hidden />
            </div>
          )}
          {/* Columns, so a long summary only pushes down its own column. */}
          <div className="columns-1 gap-8 sm:columns-2 lg:columns-3">
            {day.stories.map((s) => (
              <div key={s.id} className="mb-6 break-inside-avoid">
                <StudioCard story={s} />
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="flex flex-col items-center gap-3" aria-live="polite">
        {hasMore ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#141417] px-6 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-default disabled:opacity-70"
          >
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {loading ? "Loading stories" : "Load more stories"}
          </button>
        ) : (
          <p className="text-sm text-[#6b6b73]">You&apos;re all caught up.</p>
        )}
        {failed && <p className="text-sm text-[#9d1f1f]">Couldn&apos;t load more stories. Please try again.</p>}
      </div>
    </div>
  )
}
