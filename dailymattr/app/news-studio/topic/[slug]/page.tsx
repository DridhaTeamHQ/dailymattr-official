import { notFound, permanentRedirect } from "next/navigation"
import { connection } from "next/server"

import { dayOf } from "@/components/news-studio/format"
import { topicJsonLd, topicSeo } from "@/components/news-studio/seo"
import { StudioTopicPage } from "@/components/news-studio/topic-page"
import { JsonLd } from "@/components/shared/seo-json-ld"
import { getStudioStoriesByIds, getStudioTopic, getStudioTopics, NEWS_STUDIO_PATH, studioIdFromSlug } from "@/lib/news-studio"
import { seoMetadata } from "@/lib/seo"

/** As the story pages: params are awaited at the top, so an unknown topic is a real 404. */
export const instant = false

/** Prerender the most trending topics (at least one param, which Cache Components requires). */
export async function generateStaticParams() {
  const topics = await getStudioTopics().catch(() => [])
  const params = topics.slice(0, 12).map((t) => ({ slug: t.href.split("/").pop()! }))
  return params.length ? params : [{ slug: "topic" }]
}

export async function generateMetadata({ params }: PageProps<"/news-studio/topic/[slug]">) {
  const { slug } = await params
  const id = studioIdFromSlug(slug)
  const topic = id ? await getStudioTopic(id) : null
  if (!topic) return seoMetadata(`${NEWS_STUDIO_PATH}/topic/${slug}`, { title: "Story not found", description: "", noindex: true })
  return seoMetadata(topic.href, await topicSeo(topic))
}

/**
 * /news-studio/topic/<title>-<id>: a trending topic's timeline. A link without a topic id goes
 * to the feed, and an old or mistyped title part redirects to the topic's own address.
 */
export default async function NewsStudioTopicPage({ params }: PageProps<"/news-studio/topic/[slug]">) {
  const { slug } = await params
  const id = studioIdFromSlug(slug)
  if (!id) permanentRedirect(NEWS_STUDIO_PATH)
  const topic = await getStudioTopic(id)
  if (!topic) notFound()
  if (`${NEWS_STUDIO_PATH}/topic/${slug}` !== topic.href) permanentRedirect(topic.href)
  const stories = await getStudioStoriesByIds(topic.memberIds)
  // "Today" on the timeline is read per request.
  await connection()
  return (
    <>
      <JsonLd data={topicJsonLd(topic, stories)} />
      <StudioTopicPage topic={topic} stories={stories} today={dayOf(new Date().toISOString())} />
    </>
  )
}
