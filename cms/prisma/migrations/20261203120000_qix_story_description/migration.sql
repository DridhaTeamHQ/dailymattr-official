-- A story's description: two lines on its top card on the Qix page, all of it in "More info".
-- Empty means the website's built-in copy for that story (components/qix/content.ts).
-- website_reader's SELECT on qix_stories covers the new column.

ALTER TABLE "qix_stories" ADD COLUMN "description" TEXT;
