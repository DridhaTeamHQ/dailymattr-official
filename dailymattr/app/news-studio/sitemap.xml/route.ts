import { connection } from "next/server"

import { getStudioSitemapStories, getStudioTopics, NEWS_STUDIO_PATH } from "@/lib/news-studio"
import { absoluteUrl } from "@/lib/site"
import { xmlEscape, xmlResponse } from "@/lib/xml"

/**
 * /news-studio/sitemap.xml: News Studio's own sitemap, apart from the /news sitemaps. The
 * front page, every trending topic's timeline, and every story of the last 30 days, each with
 * the time of its newest story. The sitemap index (/sitemap.xml) and robots.txt list it.
 */
export async function GET() {
  // Built per request, cached by the CDN for a few minutes (lib/xml.ts).
  await connection()
  const [stories, topics] = await Promise.all([
    getStudioSitemapStories().catch(() => []),
    getStudioTopics().catch(() => []),
  ])
  const newest = stories[0]?.publishedAt
  const entries = [
    { href: NEWS_STUDIO_PATH, lastmod: newest },
    ...topics.map((t) => ({ href: t.href, lastmod: t.latestAt })),
    ...stories.map((s) => ({ href: s.href, lastmod: s.publishedAt })),
  ]
  const urls = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${xmlEscape(absoluteUrl(e.href))}</loc>\n` + (e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>\n` : "") + `  </url>\n`
    )
    .join("")
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`, "news")
}
