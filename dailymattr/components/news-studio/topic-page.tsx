import Link from "next/link"

import { NEWS_GUTTER } from "@/components/news/sections"
import { NEWS_STUDIO_PATH, type StudioStory, type StudioTopic } from "@/lib/news-studio"
import { cn } from "@/lib/utils"
import { StudioCard } from "./cards"
import { dayHeading, dayOf, shortDate } from "./format"
import { NewsletterSignup } from "./newsletter-signup"
import { StudioImage } from "./studio-image"

// A trending topic's timeline (/news-studio/topic/<title>-<id>), after the old site's: the
// topic with its photo, how many reports and outlets and over which days, then every report
// on it, newest first, grouped by day along a timeline. Stories opened here step through the
// topic (?topic=).

export function StudioTopicPage({ topic, stories, today }: { topic: StudioTopic; stories: StudioStory[]; today: string }) {
  const outlets = new Set(stories.map((s) => s.source).filter(Boolean)).size || topic.sourceCount
  const newest = stories[0]?.publishedAt
  const oldest = stories.at(-1)?.publishedAt
  const range = newest && oldest ? (dayOf(newest) === dayOf(oldest) ? shortDate(newest) : `${shortDate(oldest)} - ${shortDate(newest)}`) : ""

  const days: { key: string; heading: string; stories: StudioStory[] }[] = []
  for (const s of stories) {
    const key = dayOf(s.publishedAt)
    const day = days.find((d) => d.key === key)
    if (day) day.stories.push(s)
    else days.push({ key, heading: dayHeading(s.publishedAt, today), stories: [s] })
  }

  return (
    <main data-footer-divider className="flex-1 bg-white">
      <section className={cn(NEWS_GUTTER, "pt-8 pb-20 sm:pt-10 lg:pb-28")}>
        <nav aria-label="Breadcrumb">
          <ol className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] leading-4 text-[#6b6b73]">
            <li className="shrink-0">
              <Link href="/" className="hover:text-[#141417]">
                Home
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li className="shrink-0">
              <Link href={NEWS_STUDIO_PATH} className="hover:text-[#141417]">
                News Studio
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li aria-current="page" className="truncate text-[#141417]">
              {topic.title}
            </li>
          </ol>
        </nav>

        <header className="mt-8 flex flex-col-reverse gap-7 rounded-3xl border border-[#ececf0] p-6 sm:p-9 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e33b3b]/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.08em] text-[#c42b2b] uppercase">
                <span className="size-1.5 rounded-full bg-[#e33b3b]" aria-hidden />
                Trending story
              </span>
              {range && <span className="rounded-full bg-[#f3f3f6] px-3 py-1 text-[0.6875rem] font-semibold text-[#4a4a52]">{range}</span>}
            </div>
            <h1 className="text-[1.75rem] leading-[1.15] font-bold tracking-[-0.02em] text-[#141417] sm:text-[2.5rem]">{topic.title}</h1>
            {topic.description && <p className="max-w-[42rem] text-[1rem] leading-[1.6] text-[#4a4a52] sm:text-[1.0625rem]">{topic.description}</p>}
            <p className="flex flex-wrap gap-2 text-xs font-semibold text-[#141417]">
              <span className="rounded-full bg-[#f3f3f6] px-3.5 py-1.5">
                {stories.length} {stories.length === 1 ? "report" : "reports"}
              </span>
              <span className="rounded-full bg-[#f3f3f6] px-3.5 py-1.5">
                {outlets} {outlets === 1 ? "outlet" : "outlets"}
              </span>
            </p>
          </div>
          {topic.image && <StudioImage src={topic.image} priority sizes="(min-width: 1024px) 22rem, 100vw" className="aspect-video w-full shrink-0 rounded-2xl lg:w-[22rem]" />}
        </header>

        {stories.length === 0 ? (
          <p className="py-20 text-center text-[0.9375rem] text-[#6b6b73]">No reports on this story right now.</p>
        ) : (
          <ol className="mt-12 flex flex-col gap-12 border-l-2 border-[#ececf0] pl-6 sm:pl-9">
            {days.map((day) => (
              <li key={day.key} className="relative">
                <span
                  className={cn(
                    "absolute top-1 -left-[1.9375rem] size-3 rounded-full ring-4 ring-white sm:-left-[2.6875rem]",
                    day.key === today ? "bg-[#e33b3b]" : "bg-[#c4c4cc]",
                  )}
                  aria-hidden
                />
                <h2 className="mb-5 text-lg leading-6 font-bold tracking-[-0.01em] text-[#141417]">{day.heading}</h2>
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {day.stories.map((s) => (
                    <StudioCard key={s.id} story={{ ...s, href: `${s.href}?topic=${topic.id}` }} />
                  ))}
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-14">
          <NewsletterSignup />
        </div>
      </section>
    </main>
  )
}
