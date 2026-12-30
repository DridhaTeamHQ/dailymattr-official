import type { MetadataRoute } from "next"

import { site } from "@/lib/site"

// List the individual feeds as well as exposing them through /sitemap.xml.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/__save"] },
    sitemap: [
      `${site.url}/sitemap.xml`,
      `${site.url}/watch/sitemap.xml`,
      `${site.url}/sitemap-pages.xml`,
      `${site.url}/news/sitemap-index.xml`,
      `${site.url}/news/sitemap.xml`,
      `${site.url}/news-studio/sitemap.xml`,
    ],
  }
}
