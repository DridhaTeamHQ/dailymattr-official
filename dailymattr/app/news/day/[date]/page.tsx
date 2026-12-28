import { notFound } from "next/navigation"

import { newsDaysOrNone } from "@/components/news/day-links"
import { NewsDayView } from "@/components/news/day-page"
import { newsDayJsonLd, newsDaySeo } from "@/components/news/seo"
import { JsonLd } from "@/components/shared/seo-json-ld"
import { FIRST_SITEMAP_MONTH, getNewsDay, isNewsDate, newsDayPath } from "@/lib/news"
import { seoMetadata } from "@/lib/seo"

/**
 * As the story pages (app/news/[slug]): params are awaited at the top, so a day without
 * stories is a real 404.
 */
export const instant = false

/** Prerender the last week (at least one param, which Cache Components requires). */
export async function generateStaticParams() {
  const days = await newsDaysOrNone()
  const params = days.slice(0, 7).map(({ date }) => ({ date }))
  return params.length ? params : [{ date: `${FIRST_SITEMAP_MONTH.year}-${String(FIRST_SITEMAP_MONTH.month).padStart(2, "0")}-31` }]
}

export async function generateMetadata({ params }: PageProps<"/news/day/[date]">) {
  const { date } = await params
  const stories = isNewsDate(date) ? await getNewsDay(date) : []
  if (!stories.length) return seoMetadata("/news/day", { title: "No news on this day", description: "", noindex: true })
  return seoMetadata(newsDayPath(date), newsDaySeo(date, stories))
}

/**
 * /news/day/YYYY-MM-DD: every story published that day (India time), grouped by section. Unlike
 * the date filter (/news?date=, noindex), these pages are in search and in a sitemap
 * (/news/sitemap-days.xml), so every story of the archive is linked from a page of its own day.
 */
export default async function NewsDayPage({ params }: PageProps<"/news/day/[date]">) {
  const { date } = await params
  if (!isNewsDate(date)) notFound()
  const [stories, days] = await Promise.all([getNewsDay(date), newsDaysOrNone()])
  if (!stories.length) notFound()
  return (
    <>
      <JsonLd data={await newsDayJsonLd(date, stories)} />
      <NewsDayView date={date} stories={stories} days={days} />
    </>
  )
}
