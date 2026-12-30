import { Suspense } from "react"
import Link from "next/link"
import { ArrowRight, ArrowUpRight } from "lucide-react"

import { NEWS_GUTTER } from "@/components/news/sections"
import { getNewsCategory } from "@/components/news/content"
import { AppBanner } from "@/components/shared/app-banner"
import {
  getStudioPage,
  getStudioStoriesByIds,
  getStudioTopic,
  NEWS_STUDIO_PATH,
  type StudioStory,
} from "@/lib/news-studio"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"
import { FactChip } from "./cards"
import { dedupeStories, readMinutes, shortDate, timeLabel } from "./format"
import { NewsletterSignup } from "./newsletter-signup"
import { FactPanel, ReadingModes } from "./reading-modes"
import { StudioImage } from "./studio-image"

// A News Studio story (/news-studio/<headline>-<id>), after the old site's reader: section,
// headline, time and outlet, the fact chip, the outlet's photo, the story with its other
// versions ("Read it as"), the fact check in full and a link to the source. Beside it: the key
// points and numbers, and the next stories (the topic's, when opened from a topic timeline).

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const label = "text-xs leading-4 font-semibold tracking-[0.08em] text-[#6b6b73] uppercase"

/** Key points (or numbers) the agent pulled out of the story. */
function KeyPoints({ story }: { story: StudioStory }) {
  const v = story.versions ?? {}
  const points = [v.key_numbers, v.key_points].find((p) => Array.isArray(p) && p.length > 0)
  if (!points) return null
  return (
    <div className="rounded-2xl border border-[#ececf0] bg-[#fafafb] p-5">
      <h2 className={cn(label, "border-b border-[#ececf0] pb-3 text-[#141417]")}>Key points &amp; numbers</h2>
      <ul className="mt-4 flex flex-col gap-2.5">
        {points.map((point, i) => (
          <li key={i} className="flex gap-2.5 text-[0.9375rem] leading-[1.55] text-[#2b2b31]">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-blue-deep" aria-hidden />
            {point}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Use the existing five slots for both new coverage and stories around publication time. */
async function UpNext({ story, searchParams }: { story: StudioStory; searchParams: SearchParams }) {
  const params = await searchParams
  const topicId = typeof params.topic === "string" ? params.topic : ""
  let list: StudioStory[] = []
  try {
    const topic = topicId ? await getStudioTopic(topicId) : null
    if (topic) {
      list = await getStudioStoriesByIds(topic.memberIds)
    } else {
      const [latest, earlier] = await Promise.all([
        getStudioPage({}),
        getStudioPage({ topic: story.topic ?? "", before: story.publishedAt, limit: 10 }).catch(() => null),
      ])
      const fresh = dedupeStories(latest.items.filter((s) => s.id !== story.id))
      const older = dedupeStories((earlier?.items ?? []).filter((s) =>
        s.id !== story.id && s.publishedAt < story.publishedAt && !fresh.some((item) => item.id === s.id)
      ))
      list = [...fresh.slice(0, 3), ...older.slice(0, 2), ...fresh.slice(3), ...older.slice(2)]
    }
    const at = list.findIndex((s) => s.id === story.id)
    list = (at >= 0 && topic ? [...list.slice(at + 1), ...list.slice(0, at)] : list.filter((s) => s.id !== story.id)).slice(0, 5)
    if (topic) list = list.map((s) => ({ ...s, href: `${s.href}?topic=${topic.id}` }))
  } catch {
    return null
  }
  if (!list.length) return null
  return (
    <div className="rounded-2xl border border-[#ececf0] p-5">
      <h2 className={cn(label, "border-b border-[#ececf0] pb-3")}>Up next</h2>
      <ul className="mt-3 flex flex-col">
        {list.map((s) => (
          <li key={s.id} className="border-b border-[#f0f0f3] last:border-0">
            <Link href={s.href} className="group flex gap-3 py-3">
              {s.image && <StudioImage src={s.image} sizes="72px" className="size-[4.5rem] shrink-0 rounded-xl" />}
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xs text-[#6b6b73]">
                  {s.section && <span className="font-semibold text-brand-blue-deep">{s.section} · </span>}
                  {timeLabel(s.publishedAt)}
                </span>
                <span className="line-clamp-2 text-sm leading-[1.35] font-semibold text-[#141417] group-hover:underline">{s.headline}</span>
                <span className="truncate text-xs text-[#6b6b73]">{s.source}</span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-[#9a9aa2] transition-transform group-hover:translate-x-0.5 group-hover:text-[#141417]" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function StudioStoryPage({ story, searchParams }: { story: StudioStory; searchParams: SearchParams }) {
  const category = getNewsCategory(story.topic?.toLowerCase() ?? "")
  return (
    <main data-footer-divider className="flex-1 bg-white">
      <article className={cn(NEWS_GUTTER, "pt-8 pb-20 sm:pt-10 lg:pb-28")}>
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
              {story.headline}
            </li>
          </ol>
        </nav>

        <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-14">
          <div className="min-w-0 flex-1 lg:max-w-[46rem]">
            {story.section && (
              <p className={cn(label, "text-brand-blue-deep")}>
                <Link href={category ? `/news/${category.slug}` : "/news"}>{story.section}</Link>
              </p>
            )}
            <h1 className="mt-3 text-[1.875rem] leading-[1.12] font-bold tracking-[-0.02em] text-[#141417] sm:text-[2.5rem]">{story.headline}</h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[0.8125rem] text-[#6b6b73]">
              <span>
                By <span className="font-semibold text-[#141417]">{site.editorialTeam.name}</span>
              </span>
              <span aria-hidden>·</span>
              <time dateTime={story.publishedAt}>
                {shortDate(story.publishedAt)}, {timeLabel(story.publishedAt)}
              </time>
              <span aria-hidden>·</span>
              <span>{readMinutes(story.summary)} min read</span>
              <FactChip story={story} />
            </p>
            {story.source && (
              <p className="mt-2 text-[0.8125rem] text-[#6b6b73]">
                Source:{" "}
                {story.sourceUrl ? (
                  <a href={story.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-brand-blue-deep hover:underline">
                    {story.source}
                  </a>
                ) : (
                  story.source
                )}
              </p>
            )}

            {story.image && <StudioImage src={story.image} priority sizes="(min-width: 1024px) 46rem, 100vw" className="mt-6 aspect-video w-full rounded-2xl" />}

            <ReadingModes story={story} />
            <FactPanel story={story} />

            {story.sourceUrl && (
              <a
                href={story.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex h-11 items-center gap-2 rounded-full border border-[#d4d4da] px-5 text-sm font-semibold text-[#141417] transition-colors hover:border-[#141417]"
              >
                Read the full report{story.source ? ` on ${story.source}` : ""}
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            )}
          </div>

          <aside className="flex w-full flex-col gap-5 lg:sticky lg:top-24 lg:w-[23rem] lg:shrink-0">
            <KeyPoints story={story} />
            <NewsletterSignup compact />
            {/* The same "get the app" strip as the /news story pages. */}
            <AppBanner stacked />
            <Suspense fallback={<div className="h-80 rounded-2xl border border-[#ececf0]" aria-hidden />}>
              <UpNext story={story} searchParams={searchParams} />
            </Suspense>
          </aside>
        </div>
      </article>
    </main>
  )
}
