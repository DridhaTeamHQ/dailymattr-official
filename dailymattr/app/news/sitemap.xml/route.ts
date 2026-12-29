import { connection } from "next/server"

import { getNewsSitemapStories } from "@/lib/news"
import { absoluteUrl, site } from "@/lib/site"
import { xmlEscape, xmlResponse } from "@/lib/xml"

// The root sitemap index and robots.txt both link to this rolling 48-hour feed.
export async function GET() {
  // Built per request, cached by the CDN for 20 seconds (lib/xml.ts). Without this the route
  // is prerendered at build time and the sitemap stays frozen at the last deploy.
  await connection()
  const stories = await getNewsSitemapStories()
  const urls = stories
    .map(
      (s) => `  <url>
    <loc>${xmlEscape(absoluteUrl(`/news/${s.slug}`))}</loc>
    <news:news>
      <news:publication>
        <news:name>${xmlEscape(site.name)}</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${s.publishedAt}</news:publication_date>
      <news:title>${xmlEscape(s.headline)}</news:title>
    </news:news>
  </url>\n`
    )
    .join("")
  return xmlResponse(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${urls}</urlset>\n`,
    "news"
  )
}
