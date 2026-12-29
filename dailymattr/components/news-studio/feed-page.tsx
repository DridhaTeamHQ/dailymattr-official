import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { Search } from "lucide-react"

import { NEWS_GUTTER } from "@/components/news/sections"
import { JsonLd } from "@/components/shared/seo-json-ld"
import {
  freshTopics,
  getStudioPage,
  getStudioTopics,
  NEWS_STUDIO_PATH,
  sectionSlug,
  studioSections,
  studioQuery,
  STUDIO_PAGE_SIZE,
  topicForSection,
  type StudioStory,
  type StudioTopic,
} from "@/lib/news-studio"
import { getPageSeo } from "@/lib/seo"
import { cn } from "@/lib/utils"
import { BreakingStrip, pickBreaking } from "./breaking-strip"
import { StudioFeed } from "./feed"
import { dayOf } from "./format"
import { feedBreadcrumbLd, feedJsonLd } from "./seo"
import { TopicRail } from "./topic-rail"

// /news-studio: breadcrumb, title and intro, the trending topics, section pills with a search
// box, then the front page (components/news-studio/feed.tsx). The section and search live in
// the URL (?section=national&q=fog), so every view has an address and works without scripts.

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const pill = "flex h-[2.0625rem] items-center rounded-full px-3.5 text-[0.84375rem] leading-none font-semibold whitespace-nowrap transition-colors"

function Breadcrumb() {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1.5 text-[0.8125rem] leading-4 text-[#6b6b73]">
        <li>
          <Link href="/" className="hover:text-[#141417]">
            Home
          </Link>
        </li>
        <li aria-hidden>›</li>
        <li aria-current="page" className="text-[#141417]">
          News Studio
        </li>
      </ol>
    </nav>
  )
}

/** "All" and the sections, as links (?section=), and the search box (?q=). */
function Toolbar({ section, query }: { section: string; query: string }) {
  const href = (slug: string) => (slug ? `${NEWS_STUDIO_PATH}?section=${slug}` : NEWS_STUDIO_PATH)
  const tabs = [{ slug: "", label: "All" }, ...studioSections.map((s) => ({ slug: sectionSlug(s.label), label: s.label }))]
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-8">
      <nav aria-label="News Studio sections">
        <ul className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const current = t.slug === section
            return (
              <li key={t.label}>
                <Link
                  href={href(t.slug)}
                  aria-current={current ? "page" : undefined}
                  className={cn(pill, current ? "bg-brand-blue-deep text-white" : "bg-[#f3f3f6] text-[#141417] hover:bg-[#e9e9ee]")}
                >
                  {t.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <form action={NEWS_STUDIO_PATH} role="search" className="flex h-9 w-full shrink-0 items-center gap-2 rounded-full border border-[#e0e0e6] bg-white pr-1.5 pl-3.5 transition-colors focus-within:border-[#3979ff] md:w-64">
        {section && <input type="hidden" name="section" value={section} />}
        <Search className="size-4 shrink-0 text-[#6b6b73]" aria-hidden />
        <label htmlFor="studio-search" className="sr-only">
          Search News Studio
        </label>
        <input
          id="studio-search"
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search stories"
          maxLength={80}
          className="min-w-0 flex-1 bg-transparent text-sm text-[#141417] outline-none placeholder:text-[#9a9aa2]"
        />
      </form>
    </div>
  )
}

/** Grey blocks in the feed's shape while it loads. */
function FeedSkeleton() {
  const block = "rounded-lg bg-[#ececf0]"
  return (
    <div className="flex flex-col gap-11" aria-hidden>
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="h-60 w-64 shrink-0 rounded-2xl bg-[#ececf0] sm:h-64 sm:w-72" />
        ))}
      </div>
      <div className="flex gap-2">
        {[52, 88, 110, 76, 84].map((w) => (
          <span key={w} className="h-[2.0625rem] rounded-full bg-[#f3f3f6]" style={{ width: w }} />
        ))}
      </div>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3 lg:order-2">
          <span className={cn(block, "aspect-video w-full rounded-2xl")} />
          <span className={cn(block, "h-8 w-11/12")} />
          <span className={cn(block, "h-8 w-3/4")} />
        </div>
        <div className="flex flex-col gap-3 lg:order-1">
          <span className={cn(block, "aspect-video w-full rounded-2xl")} />
          <span className={cn(block, "h-6 w-full")} />
        </div>
        <div className="flex flex-col gap-4 lg:order-3">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn(block, "h-12 w-full")} />
          ))}
        </div>
      </div>
    </div>
  )
}

/** The time of this request (after connection(), so never baked into a prerender). */
const requestTime = () => Date.now()

const first = (v: string | string[] | undefined) => (typeof v === "string" ? v : "")

/** The topics, toolbar and stories for the URL's section and search. */
async function StudioFront({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const { section, query, pageNumber, href } = studioQuery(params)
  const offset = (pageNumber - 1) * STUDIO_PAGE_SIZE
  const topic = topicForSection(section)

  let page: { items: StudioStory[]; hasMore: boolean; nextOffset: number } = { items: [], hasMore: false, nextOffset: 0 }
  let topics: StudioTopic[] = []
  let failed = false
  try {
    const [found, allTopics, unfiltered] = await Promise.all([
      getStudioPage({ topic, query, offset }),
      offset || query || section ? Promise.resolve([]) : getStudioTopics().catch(() => []),
      offset || query || section ? Promise.resolve(null) : getStudioPage({}),
    ])
    page = found
    topics = freshTopics(allTopics, unfiltered?.items ?? found.items).slice(0, 12)
  } catch (error) {
    console.warn("[news-studio] Couldn't read the stories:", error)
    failed = true
  }

  // The time decides what counts as breaking and which day is "Today", so it is read per request.
  await connection()
  const now = requestTime()
  const seo = await getPageSeo(NEWS_STUDIO_PATH)
  const sectionLabel = studioSections.find((s) => s.topic === topic)?.label

  return (
    <>
      <JsonLd data={!offset && !section && !query ? await feedJsonLd(page.items, seo) : feedBreadcrumbLd()} />
      <div className="flex flex-col gap-8">
        <TopicRail topics={topics} />
        <Toolbar section={section} query={query} />
      </div>
      <div className="pt-8">
        {failed ? (
          <p className="py-20 text-center text-[0.9375rem] text-[#6b6b73]">News Studio couldn&apos;t load right now. Please try again in a minute.</p>
        ) : page.items.length === 0 ? (
          <p className="py-20 text-center text-[0.9375rem] text-[#6b6b73]">
            {query ? `No stories match "${query}".` : sectionLabel ? `No ${sectionLabel} stories right now. Check back soon.` : "No stories yet. Check back soon."}
          </p>
        ) : (
          <StudioFeed
            // A new section or search starts a fresh list.
            key={href(pageNumber)}
            initial={page.items}
            initialHasMore={page.hasMore}
            initialNextOffset={page.nextOffset}
            section={section}
            query={query}
            today={dayOf(new Date(now).toISOString())}
            now={now}
          />
        )}
        {!failed && (pageNumber > 1 || page.hasMore) && (
          <nav aria-label="News Studio pages" className="mt-8 flex items-center justify-center gap-5 text-sm">
            {pageNumber > 1 && <Link prefetch={false} rel="prev" href={href(pageNumber - 1)} className="text-brand-blue-deep underline">Previous page</Link>}
            <span aria-current="page">Page {pageNumber}</span>
            {page.hasMore && <Link prefetch={false} rel="next" href={href(pageNumber + 1)} className="text-brand-blue-deep underline">Next page</Link>}
          </nav>
        )}
      </div>
    </>
  )
}

/**
 * The Breaking strip under the site's navigation, for the URL's section (none while searching).
 * It reads the same cached page of stories as the feed below, so it costs no extra request.
 */
async function StudioBreaking({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  if (first(params.q).trim()) return null
  const topic = topicForSection(first(params.section))
  const page = await getStudioPage({ topic }).catch(() => null)
  if (!page) return null
  // "Breaking" depends on the time, so it is worked out per request.
  await connection()
  return <BreakingStrip stories={pickBreaking(page.items, requestTime())} />
}

/** The whole News Studio front page. */
export async function StudioFeedPage({ searchParams }: { searchParams: SearchParams }) {
  const seo = await getPageSeo(NEWS_STUDIO_PATH)
  return (
    // data-footer-divider: the footer keeps its top hairline (footer/index.tsx)
    <main data-footer-divider className="flex-1 bg-white">
      <Suspense fallback={<div className="h-10 bg-[#141417] sm:h-11" aria-hidden />}>
        <StudioBreaking searchParams={searchParams} />
      </Suspense>
      <section className={cn(NEWS_GUTTER, "pt-8 pb-20 sm:pt-10 lg:pb-28")}>
        <Breadcrumb />
        <h1 className="mt-6 text-[1.625rem] leading-[1.15] font-bold tracking-[-0.02em] text-[#141417] sm:mt-8 sm:text-[2.5rem]">
          News Studio
        </h1>
        <p className="mt-3 mb-8 max-w-[39.25rem] text-[0.9375rem] leading-[1.35] text-[#6b6b73]">{seo.description}</p>
        <Suspense fallback={<FeedSkeleton />}>
          <StudioFront searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  )
}
