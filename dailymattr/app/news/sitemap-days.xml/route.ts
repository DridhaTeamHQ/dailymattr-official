import { connection } from "next/server"

import { getNewsDays, newsDayPath } from "@/lib/news"
import { absoluteUrl } from "@/lib/site"
import { xmlEscape, xmlResponse } from "@/lib/xml"

/**
 * /news/sitemap-days.xml: every day page (/news/day/YYYY-MM-DD), newest first, with the time
 * any of the day's stories last changed. Both sitemap indexes (/sitemap.xml and
 * /news/sitemap-index.xml) list it.
 */
export async function GET() {
  // Built per request, cached by the CDN (lib/xml.ts), as the other news sitemaps.
  await connection()
  const urls = (await getNewsDays())
    .map((d) => `  <url>\n    <loc>${xmlEscape(absoluteUrl(newsDayPath(d.date)))}</loc>\n    <lastmod>${d.modifiedAt}</lastmod>\n  </url>\n`)
    .join("")
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`, "monthCurrent")
}
