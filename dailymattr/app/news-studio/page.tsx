import { StudioFeedPage } from "@/components/news-studio/feed-page"
import { NEWS_STUDIO_PATH } from "@/lib/news-studio"
import { seoMetadata } from "@/lib/seo"

/**
 * The feed's SEO (lib/seo.ts, CMS overrides on top). Every view's canonical is /news-studio;
 * search results (?q=) are "noindex, follow", as search engines ask for internal search pages.
 */
export async function generateMetadata({ searchParams }: PageProps<"/news-studio">) {
  const { q } = await searchParams
  const searching = typeof q === "string" && q.trim() !== ""
  return seoMetadata(NEWS_STUDIO_PATH, undefined, (seo) => (searching ? { ...seo, noindex: true } : seo))
}

/**
 * /news-studio: the old site's News Studio, the day's news from the email agent's database
 * (lib/news-studio.ts) with trending topics, sections and search (?section=, ?q=).
 */
export default function NewsStudioPage({ searchParams }: PageProps<"/news-studio">) {
  return <StudioFeedPage searchParams={searchParams} />
}
