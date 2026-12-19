-- The Google account an admin connects on the CMS's Search Console page, so the CMS can read the
-- website's Search Console data. One row. The refresh token is stored encrypted by the CMS.

-- CreateTable
CREATE TABLE "search_console_connections" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "google_email" TEXT NOT NULL,
    "refresh_token" TEXT NOT NULL,
    "site_url" TEXT,
    "connected_by" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_console_connections_pkey" PRIMARY KEY ("id")
);

-- Keep it out of Supabase's public Data API (anon / authenticated keys), like every CMS table.
-- The website's role gets no access at all.
ALTER TABLE "search_console_connections" ENABLE ROW LEVEL SECURITY;
