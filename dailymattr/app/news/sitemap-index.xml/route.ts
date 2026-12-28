import { connection } from "next/server"

import { sitemapMonths } from "@/lib/news"
import { absoluteUrl } from "@/lib/site"
import { xmlEscape, xmlResponse } from "@/lib/xml"

/**
 * /news/sitemap-index.xml, as on the old site: one archive sitemap per month
 * (/news/sitemap-YYYY-MM.xml, app/api/news-sitemap/[month]), newest month first, from the
 * first month with live stories to this one. Each story is in exactly one of them.
 * The day pages' sitemap (/news/sitemap-days.xml) comes first.
 */
export async function GET() {
  // Built per request (the month list depends on today), cached by the CDN for an hour.
  await connection()
  const entries = ["days", ...sitemapMonths()]
    .map((name) => `  <sitemap><loc>${xmlEscape(absoluteUrl(`/news/sitemap-${name}.xml`))}</loc></sitemap>\n`)
    .join("")
  return xmlResponse(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}</sitemapindex>\n`, "index")
}
