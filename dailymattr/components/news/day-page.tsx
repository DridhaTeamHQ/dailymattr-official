import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { newsDayPath, type NewsDay } from "@/lib/news"
import { cn } from "@/lib/utils"
import { newsCategories, newsSectionHref } from "./content"
import { DayArchive, longDay, weekday } from "./day-links"
import { NEWS_GUTTER } from "./sections"
import { StoryRow } from "./story-row"
import type { Story } from "./stories"

// A day's page (/news/day/YYYY-MM-DD): every story of the day on one page, grouped by section,
// with the days either side and the archive of days under it. Same look as the news lists.

const step =
  "flex h-10 items-center gap-1.5 rounded-full border border-[#e5e4e8] text-sm leading-none font-semibold text-[#141417] transition-colors hover:bg-[#f7f7f9]"

/** The day's stories by section, in the site's section order; stories with no section last. */
function bySection(stories: Story[]) {
  const known = new Set(newsCategories.map((c) => c.slug))
  return [
    ...newsCategories.map((c) => ({
      id: c.slug,
      label: c.label,
      href: newsSectionHref(c.slug) as string | undefined,
      stories: stories.filter((s) => s.category === c.slug),
    })),
    { id: "more", label: "More news", href: undefined, stories: stories.filter((s) => !s.category || !known.has(s.category)) },
  ].filter((group) => group.stories.length > 0)
}

export function NewsDayView({ date, stories, days }: { date: string; stories: Story[]; days: NewsDay[] }) {
  // `days` runs newest first. Compared by date, so a day missing from it still has neighbours.
  const next = days.findLast((d) => d.date > date)?.date
  const previous = days.find((d) => d.date < date)?.date

  return (
    // data-footer-divider: the footer keeps its top hairline on laptops and desktops too (footer/index.tsx)
    <main data-footer-divider className="flex-1 bg-white">
      <div className={cn(NEWS_GUTTER, "pt-8 pb-20 sm:pt-10 lg:pb-28")}>
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5 text-[0.8125rem] leading-4 text-[#6b6b73]">
            <li>
              <Link href="/" className="hover:text-[#141417]">
                Home
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li>
              <Link href="/news" className="hover:text-[#141417]">
                News
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li aria-current="page" className="text-[#141417]">
              {longDay(date)}
            </li>
          </ol>
        </nav>

        <div className="mt-6 flex flex-col gap-5 sm:mt-8 md:flex-row md:items-end md:justify-between md:gap-8">
          <div>
            <h1 className="text-[1.625rem] leading-[1.15] font-bold tracking-[-0.02em] text-[#141417] sm:text-[2.5rem]">
              News on {longDay(date)}
            </h1>
            <p className="mt-3 max-w-[39.25rem] text-[0.9375rem] leading-[1.35] text-[#6b6b73]">
              {stories.length === 1 ? "The one story" : `All ${stories.length} stories`} we published on {weekday(date)}, in short.
            </p>
          </div>
          {(previous || next) && (
            <nav aria-label="Other days" className="flex shrink-0 gap-2">
              {previous && (
                <Link href={newsDayPath(previous)} aria-label={`Previous day: ${longDay(previous)}`} className={cn(step, "pr-4 pl-3")}>
                  <ChevronLeft className="size-4" aria-hidden />
                  Previous day
                </Link>
              )}
              {next && (
                <Link href={newsDayPath(next)} aria-label={`Next day: ${longDay(next)}`} className={cn(step, "pr-3 pl-4")}>
                  Next day
                  <ChevronRight className="size-4" aria-hidden />
                </Link>
              )}
            </nav>
          )}
        </div>

        {bySection(stories).map((group) => (
          <section key={group.id} aria-labelledby={`day-${group.id}`} className="mt-10">
            <h2 id={`day-${group.id}`} className="text-xl leading-7 font-bold tracking-[-0.02em] text-[#141417] sm:text-2xl">
              {group.href ? (
                <Link href={group.href} className="underline-offset-4 hover:underline">
                  {group.label}
                </Link>
              ) : (
                group.label
              )}
            </h2>
            <ul className="mt-2 grid grid-cols-1 gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              {group.stories.map((story) => (
                <li key={story.id} className="border-b border-[#ececf0]">
                  <StoryRow story={story} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        <DayArchive date={date} days={days} />
      </div>
    </main>
  )
}
