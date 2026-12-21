-- News Studio (/news-studio on the website), set on the CMS News Studio page. The stories live in
-- the email agent's database; these tables only record the CMS's choices for them, like
-- news_visibility and news_seo do for Pix stories.

-- Show / hide on the website, from the Customize dialog.
-- CreateTable
CREATE TABLE "news_studio_visibility" (
    "post_id" UUID NOT NULL,
    "show_on_website" BOOLEAN NOT NULL DEFAULT true,
    "updated_by" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_studio_visibility_pkey" PRIMARY KEY ("post_id")
);

-- CreateIndex
CREATE INDEX "news_studio_visibility_show_idx" ON "news_studio_visibility"("show_on_website");

-- Per-story SEO. Every field is optional: null (or an empty list) keeps what the website works
-- out from the story (headline, summary, the outlet's photo, the headline's own slug).
-- CreateTable
CREATE TABLE "news_studio_seo" (
    "post_id" UUID NOT NULL,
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

    CONSTRAINT "news_studio_seo_pkey" PRIMARY KEY ("post_id")
);

-- Keep them out of Supabase's public Data API (anon / authenticated keys), like every CMS table.
ALTER TABLE "news_studio_visibility" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "news_studio_seo" ENABLE ROW LEVEL SECURITY;

-- The website (read-only role website_reader) reads them for News Studio's lists, story pages,
-- URLs and search tags.
GRANT SELECT ON TABLE "news_studio_visibility", "news_studio_seo" TO website_reader;
CREATE POLICY "website_reader can read" ON "news_studio_visibility" FOR SELECT TO website_reader USING (true);
CREATE POLICY "website_reader can read" ON "news_studio_seo" FOR SELECT TO website_reader USING (true);
