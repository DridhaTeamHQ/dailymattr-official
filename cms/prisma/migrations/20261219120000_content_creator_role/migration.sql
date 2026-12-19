-- A third CMS role: content creators see only the News page, where they can show or hide
-- stories on the website. Admins set it on the Users page.

-- AlterEnum
ALTER TYPE "user_role" ADD VALUE 'content_creator';
