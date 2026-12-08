/**
 * Per-story SEO (news_seo), shared by the CMS News page's server code and its Customize
 * dialog. null (or an empty list) keeps what the website works out from the Pix story.
 * The website reads the same table in dailymattr/lib/news.ts.
 */

export type StorySeo = {
  title: string | null
  description: string | null
  /** The words part of the URL; the Pix ID always follows. */
  slug: string | null
  image: string | null
  categories: string[] | null
  keywords: string[] | null
  altKeywords: string[] | null
}

export const emptyStorySeo: StorySeo = {
  title: null,
  description: null,
  slug: null,
  image: null,
  categories: null,
  keywords: null,
  altKeywords: null,
}

/** The dialog's form: plain strings, "" = the story's own value. */
export type StorySeoForm = {
  title: string
  description: string
  slug: string
  categories: string
  keywords: string
  altKeywords: string
}

export const toStorySeoForm = (seo: StorySeo): StorySeoForm => ({
  title: seo.title ?? "",
  description: seo.description ?? "",
  slug: seo.slug ?? "",
  categories: seo.categories?.join(", ") ?? "",
  keywords: seo.keywords?.join(", ") ?? "",
  altKeywords: seo.altKeywords?.join(", ") ?? "",
})

/**
 * Typed text → a URL slug the way the website builds them: lower case, words joined by
 * hyphens, at most 80 characters. A Pix ID typed at the end is dropped (the website adds it).
 */
export function cleanSlug(input: string, pixId: string) {
  let slug = input
    .trim()
    .replace(/^.*\/news\//, "")
    .replace(/&/g, " and ")
    .replace(/%/g, " percent ")
    .replace(/[‘’“”'"`]/g, "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (pixId && slug.endsWith(`-${pixId}`)) slug = slug.slice(0, -pixId.length - 1)
  if (slug === pixId) slug = ""
  return slug.slice(0, 80).replace(/-+$/, "")
}

/** Cuts text at a word to at most `max` characters, as the website does for descriptions. */
export function truncateAtWord(text: string, max: number) {
  const s = text.trim()
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(" "))
  return (end > max * 0.6 ? cut.slice(0, end) : cut).replace(/[\s,;:-]+$/, "") + "…"
}
