-- More fields under a page's Search appearance in the CMS:
-- categories: the page's topics, sent as <meta name="category">.
-- alt_keywords: secondary keywords, added after the focus keywords in the keywords meta tag.
-- Empty lists mean "not set". website_reader's SELECT on seo_pages covers the new columns.

ALTER TABLE "seo_pages" ADD COLUMN "categories" TEXT[];
ALTER TABLE "seo_pages" ADD COLUMN "alt_keywords" TEXT[];
