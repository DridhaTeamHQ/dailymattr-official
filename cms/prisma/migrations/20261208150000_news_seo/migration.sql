-- Per-story SEO for Pix news stories, set in the Customize dialog on the CMS News page.
-- Every field is optional: null (or an empty list) keeps what the website works out from
-- the Pix story (headline, key points, first Pix slide, the headline's own slug).

-- CreateTable
CREATE TABLE "news_seo" (
    "post_id" UUID NOT NULL,
    "published_id" TEXT,
    "title" TEXT,
    "description" TEXT,
    "slug" TEXT,
    "image" TEXT,
    "categories" TEXT[],
    "keywords" TEXT[],
    "alt_keywords" TEXT[],
    "updated_by" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_seo_pkey" PRIMARY KEY ("post_id")
);

-- Keep it out of Supabase's public Data API (anon / authenticated keys), like every CMS table.
ALTER TABLE "news_seo" ENABLE ROW LEVEL SECURITY;

-- The website (read-only role website_reader) reads it for story URLs and search tags.
GRANT SELECT ON TABLE "news_seo" TO website_reader;
CREATE POLICY "website_reader can read" ON "news_seo" FOR SELECT TO website_reader USING (true);
