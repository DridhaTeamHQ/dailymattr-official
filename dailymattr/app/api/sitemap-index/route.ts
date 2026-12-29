import { connection } from "next/server"

import { sitemapMonths } from "@/lib/news"
import { absoluteUrl } from "@/lib/site"
import { xmlEscape, xmlResponse } from "@/lib/xml"

/**
 * /sitemap.xml, the address tools and people try first (next.config.ts rewrites it here: a
 * route folder named sitemap.xml at the root is taken for a metadata sitemap and fails).
 * A sitemap index of every sitemap the site serves: the site's pages (/sitemap-pages.xml), the 48-hour Google News sitemap
 * (/news/sitemap.xml), the day pages (/news/sitemap-days.xml), each month's news archive (/news/sitemap-YYYY-MM.xml) and News Studio's
 * (/news-studio/sitemap.xml). The months
 * are listed one by one because an index can't point at another index
 * (/news/sitemap-index.xml). robots.txt keeps listing the three sitemaps it always has.
 */
export async function GET() {
  // Built per request (the month list depends on today), cached by the CDN for an hour.
  await connection()
  const paths = [
    "/sitemap-pages.xml",
    "/news/sitemap.xml",
    "/news/sitemap-days.xml",
    ...sitemapMonths().map((ym) => `/news/sitemap-${ym}.xml`),
    "/news-studio/sitemap.xml",
    "/watch/sitemap.xml",
  ]
  const entries = paths.map((path) => `  <sitemap><loc>${xmlEscape(absoluteUrl(path))}</loc></sitemap>\n`).join("")
  return xmlResponse(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}</sitemapindex>\n`, "index")
}
