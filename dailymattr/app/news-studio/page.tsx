import { StudioFeedPage } from "@/components/news-studio/feed-page"
import { NEWS_STUDIO_PATH } from "@/lib/news-studio"
import { seoMetadata } from "@/lib/seo"

export const generateMetadata = () => seoMetadata(NEWS_STUDIO_PATH)

/**
 * /news-studio: the old site's News Studio, the day's news from the email agent's database
 * (lib/news-studio.ts) with trending topics, sections and search (?section=, ?q=).
 */
export default function NewsStudioPage({ searchParams }: PageProps<"/news-studio">) {
  return <StudioFeedPage searchParams={searchParams} />
}
