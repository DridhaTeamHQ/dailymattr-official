/**
 * News Studio story URLs, shared by the CMS's server code and its Customize dialog. They must
 * match the website's (dailymattr/lib/news.ts storySlug, used by dailymattr/lib/news-studio.ts):
 * /news-studio/<words>-<story id>.
 */

/** The words part of a story's own URL, from its headline, as the website builds it. */
export function studioSlug(headline: string) {
  let slug = slugWords(headline.replace(/[[\](){}]/g, "").replace(/₹/g, " rs "))
  if (slug.length > 80) {
    slug = slug.slice(0, 80)
    const cut = slug.lastIndexOf("-")
    if (cut > 40) slug = slug.slice(0, cut)
  }
  return slug || "story"
}

/**
 * Typed text -> the words part of a URL: lower case, words joined by hyphens, at most 80
 * characters. A pasted address or a story id at the end is dropped (the website adds the id).
 */
export function cleanStudioSlug(input: string, id: string) {
  let slug = slugWords(input.trim().replace(/^.*\/news-studio\//, "").replace(/[?#].*$/, ""))
  if (id && slug.endsWith(`-${id}`)) slug = slug.slice(0, -id.length - 1)
  if (slug === id) slug = ""
  return slug.slice(0, 80).replace(/-+$/, "")
}

function slugWords(text: string) {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/&/g, " and ")
    .replace(/%/g, " percent ")
    .replace(/[‘’“”'"`]/g, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}
