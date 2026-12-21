import { notFound, permanentRedirect } from "next/navigation"

import { storyJsonLd, storySeo } from "@/components/news-studio/seo"
import { StudioStoryPage } from "@/components/news-studio/story-page"
import { JsonLd } from "@/components/shared/seo-json-ld"
import { getStudioPage, getStudioSeoOverride, getStudioStory, NEWS_STUDIO_PATH, studioIdFromSlug } from "@/lib/news-studio"
import { seoMetadata } from "@/lib/seo"

/**
 * Like the /news story pages: the page awaits params at the top so an unknown story is a real
 * 404. The newest stories are prerendered; any other is rendered on its first visit and cached.
 */
export const instant = false

/** Prerender the newest stories (at least one param, which Cache Components requires). */
export async function generateStaticParams() {
  const { items } = await getStudioPage({}).catch(() => ({ items: [] }))
  const params = items.slice(0, 20).map((s) => ({ slug: s.href.split("/").pop()! }))
  return params.length ? params : [{ slug: "story" }]
}

export async function generateMetadata({ params }: PageProps<"/news-studio/[slug]">) {
  const { slug } = await params
  const id = studioIdFromSlug(slug)
  const story = id ? await getStudioStory(id) : null
  if (!story) return seoMetadata(`${NEWS_STUDIO_PATH}/${slug}`, { title: "Story not found", description: "", noindex: true })
  return seoMetadata(story.href, await storySeo(story, await getStudioSeoOverride(story.id)))
}

/**
 * /news-studio/<headline>-<id>: one News Studio story. A link without a story id (the old app's
 * /news-studio/subscribe, /login, /profile or category links) goes to the feed, and an old or
 * mistyped headline part redirects to the story's own address.
 */
export default async function NewsStudioStoryPage({ params, searchParams }: PageProps<"/news-studio/[slug]">) {
  const { slug } = await params
  const id = studioIdFromSlug(slug)
  if (!id) permanentRedirect(NEWS_STUDIO_PATH)
  const story = await getStudioStory(id)
  if (!story) notFound()
  if (`${NEWS_STUDIO_PATH}/${slug}` !== story.href) permanentRedirect(story.href)
  return (
    <>
      <JsonLd data={storyJsonLd(story, await getStudioSeoOverride(story.id))} />
      <StudioStoryPage story={story} searchParams={searchParams} />
    </>
  )
}
