-- Form submissions from the website: the dailymattr Circle "Request an invite" form and the
-- Support page's contact form (the footer's Contact link). The website saves each submission;
-- the CMS lists them on its Circle and Contact pages.

-- CreateTable
CREATE TABLE "circle_invites" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "company" TEXT,
    "industry" TEXT NOT NULL,
    "expertise" TEXT NOT NULL,
    "linkedin" TEXT NOT NULL,
    "share" TEXT NOT NULL,
    "handled" BOOLEAN NOT NULL DEFAULT false,
    "handled_by" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "circle_invites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "handled" BOOLEAN NOT NULL DEFAULT false,
    "handled_by" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "circle_invites_created_idx" ON "circle_invites"("created_at");
CREATE INDEX "contact_messages_created_idx" ON "contact_messages"("created_at");

-- Keep them out of Supabase's public Data API (anon / authenticated keys), like every CMS table.
ALTER TABLE "circle_invites" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contact_messages" ENABLE ROW LEVEL SECURITY;

-- The website (role website_reader) may add rows, and nothing else: it can't read, change or
-- delete submissions. Inserts are made without RETURNING (Prisma createMany), so no SELECT is needed.
GRANT INSERT ON TABLE "circle_invites", "contact_messages" TO website_reader;
CREATE POLICY "website_reader can insert" ON "circle_invites" FOR INSERT TO website_reader WITH CHECK (true);
CREATE POLICY "website_reader can insert" ON "contact_messages" FOR INSERT TO website_reader WITH CHECK (true);
