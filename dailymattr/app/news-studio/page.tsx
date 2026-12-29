import { StudioFeedPage } from "@/components/news-studio/feed-page"
import { NEWS_STUDIO_PATH, studioQuery } from "@/lib/news-studio"
import { seoMetadata } from "@/lib/seo"

export async function generateMetadata({ searchParams }: PageProps<"/news-studio">) {
  const { section, query, pageNumber, href } = studioQuery(await searchParams)
  return seoMetadata(NEWS_STUDIO_PATH, undefined, (seo) => {
    if (query) return { ...seo, noindex: true }
    if (!section && pageNumber === 1) return seo
    const suffix = [section, pageNumber > 1 ? "Page " + pageNumber : ""].filter(Boolean).join(" · ")
    return { ...seo, canonical: href(pageNumber), title: seo.title + " · " + suffix }
  })
}

/**
 * /news-studio: the old site's News Studio, the day's news from the email agent's database
 * (lib/news-studio.ts) with trending topics, sections and search (?section=, ?q=).
 */
export default function NewsStudioPage({ searchParams }: PageProps<"/news-studio">) {
  return <StudioFeedPage searchParams={searchParams} />
}
