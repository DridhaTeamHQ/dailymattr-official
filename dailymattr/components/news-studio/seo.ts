import "server-only"

import { summaryDescription, truncateAtWord } from "@/components/news/seo"
import { NEWS_STUDIO_PATH, type StudioSeoOverride, type StudioStory, type StudioTopic } from "@/lib/news-studio"
import { breadcrumbLd, type PageSeo } from "@/lib/seo"
import { getSiteSeo } from "@/lib/site-seo"
import { absoluteUrl, organizationId, organizationLd, site, websiteId } from "@/lib/site"

// Search and share tags for News Studio, as the old site built them (its api/_lib/studio.js):
// the feed a CollectionPage of its stories, each story a NewsArticle that says it summarises
// the outlet's report, each topic a CollectionPage of its timeline.

const studioCrumbs = [
  { name: "Home", path: "/" },
  { name: "News Studio", path: NEWS_STUDIO_PATH },
]

const itemList = (stories: { href: string; headline: string }[]) => ({
  "@type": "ItemList",
  itemListElement: stories.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(s.href), name: s.headline })),
})

/** Just the breadcrumb (Home > News Studio), for the feed's section and search views. */
export const feedBreadcrumbLd = () => ({ "@context": "https://schema.org", ...breadcrumbLd(studioCrumbs) })

/** The feed's structured data: a CollectionPage of the stories on it, and its breadcrumb. */
export async function feedJsonLd(stories: StudioStory[], seo: PageSeo) {
  const siteSeo = await getSiteSeo()
  const url = absoluteUrl(NEWS_STUDIO_PATH)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: siteSeo.titleTemplate.replace("%s", seo.title),
        description: seo.description,
        inLanguage: site.language,
        isPartOf: { "@id": websiteId },
        publisher: { "@id": organizationId },
        ...(stories.length > 0 && { mainEntity: itemList(stories) }),
      },
      breadcrumbLd(studioCrumbs),
    ],
  }
}

/** A story's description: the CMS's, else complete sentences when available. */
const storyDescription = (story: StudioStory, seo: StudioSeoOverride) =>
  seo.description ?? summaryDescription(story.summary, story.headline)

/** Focus keywords, then the alternative ones, without repeats. */
const storyKeywords = (seo: StudioSeoOverride) => [...new Set([...(seo.keywords ?? []), ...(seo.altKeywords ?? [])])]

/**
 * A story page's SEO: "<headline> | dailymattr", the summary, the outlet's photo, the dates.
 * What the CMS's Customize dialog sets (title, description, share image, categories, keywords)
 * replaces those; a custom slug is already in story.href.
 */
export async function storySeo(story: StudioStory, seo: StudioSeoOverride = {}): Promise<PageSeo> {
  const siteSeo = await getSiteSeo()
  const title = seo.title ?? story.headline
  const image = seo.image ?? story.image
  const keywords = storyKeywords(seo)
  return {
    title: `${title} | ${siteSeo.name}`,
    absoluteTitle: true,
    ogTitle: title,
    description: storyDescription(story, seo),
    ...(image && { image, imageAlt: title }),
    ...(keywords.length && { keywords }),
    ...(seo.categories?.length && { categories: seo.categories }),
    ogType: "article",
    article: { publishedTime: story.publishedAt, modifiedTime: story.publishedAt, ...(story.section && { section: story.section }) },
  }
}

/** A story's structured data: WebPage, NewsArticle (based on the outlet's report) and breadcrumb. */
export function storyJsonLd(story: StudioStory, seo: StudioSeoOverride = {}) {
  const url = absoluteUrl(story.href)
  const description = storyDescription(story, seo)
  const keywords = storyKeywords(seo)
  const images = [...new Set([seo.image, story.image].filter((i): i is string => !!i))]
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: story.headline,
        description,
        inLanguage: site.language,
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": `${url}#article` },
        publisher: { "@id": organizationId },
      },
      {
        "@type": "NewsArticle",
        "@id": `${url}#article`,
        headline: truncateAtWord(story.headline, 110),
        description,
        articleBody: story.summary,
        url,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        datePublished: story.publishedAt,
        dateModified: story.publishedAt,
        inLanguage: site.language,
        isAccessibleForFree: true,
        ...(images.length > 0 && { image: images }),
        ...(keywords.length > 0 && { keywords: keywords.join(", ") }),
        publisher: organizationLd(),
        author: { "@type": "Organization", name: site.editorialTeam.name, url: absoluteUrl(site.newsroom.path) },
        ...(story.section && { articleSection: story.section }),
        // A summary of another outlet's reporting: say so.
        ...(story.sourceUrl && { isBasedOn: story.sourceUrl, citation: story.sourceUrl }),
      },
      breadcrumbLd([...studioCrumbs, { name: truncateAtWord(story.headline, 60), path: story.href }]),
    ],
  }
}

/** A topic's description: the agent's, else a line about the timeline. */
const topicDescription = (topic: StudioTopic) =>
  truncateAtWord(topic.description || `${topic.title}: every report on this story, in order, from the outlets covering it.`, 155)

/** A topic timeline's SEO. */
export async function topicSeo(topic: StudioTopic): Promise<PageSeo> {
  const siteSeo = await getSiteSeo()
  return {
    title: `${topic.title} | ${siteSeo.name}`,
    absoluteTitle: true,
    ogTitle: topic.title,
    description: topicDescription(topic),
    ...(topic.image && { image: topic.image, imageAlt: topic.title }),
  }
}

/** A topic's structured data: a CollectionPage of its stories, and its breadcrumb. */
export function topicJsonLd(topic: StudioTopic, stories: StudioStory[]) {
  const url = absoluteUrl(topic.href)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: topic.title,
        description: topicDescription(topic),
        inLanguage: site.language,
        isPartOf: { "@id": websiteId },
        publisher: { "@id": organizationId },
        dateModified: topic.latestAt,
        mainEntity: itemList(stories),
      },
      breadcrumbLd([...studioCrumbs, { name: topic.title, path: topic.href }]),
    ],
  }
}
