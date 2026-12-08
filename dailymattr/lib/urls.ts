/**
 * The old site's URL forms, which the new site keeps so search engines see the same URLs:
 *
 * - Pages end in a slash: /about/, /news/, /news/india/, /news/page/2/.
 * - Story pages don't: /news/<headline>-<Pix ID>.
 * - Nor do the pages in NO_SLASH_PAGES (/download, the shared app link, and /ai-info).
 * - Files keep their name: /llms.txt, /news/sitemap.xml.
 *
 * Routes and the CMS name pages without the slash ("/about"); canonicalPath() turns that into
 * the public URL. proxy.ts redirects every other form to it. No server-only code here: the
 * proxy and client components import it.
 */

/** A story page: one segment under /news ending in the Pix ID ("/news/some-headline-20245"). */
export const isStoryPath = (path: string) => /^\/news\/(?:[^/]*-)?\d{1,12}$/.test(path.replace(/\/+$/, ""))

/** Pages served without a trailing slash: /download (the shared app link) and /ai-info. */
export const NO_SLASH_PAGES = ["/download", "/ai-info"]

/** A page in NO_SLASH_PAGES (with or without a slash). */
export const isNoSlashPage = (path: string) => NO_SLASH_PAGES.includes(path.replace(/\/+$/, ""))

/** The last segment has an extension (a file, not a page). */
export const isFilePath = (path: string) => /\.[a-z0-9]+$/i.test(path.replace(/\/+$/, ""))

/** The public URL path for a route: "/about" -> "/about/"; story paths and NO_SLASH_PAGES stay as they are. */
export function canonicalPath(path: string) {
  const [pathname, rest = ""] = splitPath(path)
  if (pathname === "/") return path
  const bare = pathname.replace(/\/+$/, "")
  if (isStoryPath(bare) || isFilePath(bare) || isNoSlashPage(bare)) return bare + rest
  return `${bare}/${rest}`
}

/** "/a/b?x=1#y" -> ["/a/b", "?x=1#y"] */
function splitPath(path: string): [string, string] {
  const i = path.search(/[?#]/)
  return i === -1 ? [path, ""] : [path.slice(0, i), path.slice(i)]
}
