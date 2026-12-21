/**
 * The site's URL forms. No page ends in a slash; the old site's slash forms (/about/,
 * /news/india/) redirect to them (proxy.ts):
 *
 * - Pages: /about, /news, /news/india, /news?page=2. The home page is /.
 * - Story pages: /news/<headline>-<Pix ID>.
 * - Files keep their name: /llms.txt, /news/sitemap.xml.
 *
 * canonicalPath() gives a route's public URL. No server-only code here: the proxy and client
 * components import it.
 */

/** The public URL path for a route: any trailing slash dropped ("/about/" -> "/about"), "/" kept. */
export function canonicalPath(path: string) {
  const [pathname, rest = ""] = splitPath(path)
  return (pathname.replace(/\/+$/, "") || "/") + rest
}

/** "/a/b?x=1#y" -> ["/a/b", "?x=1#y"] */
function splitPath(path: string): [string, string] {
  const i = path.search(/[?#]/)
  return i === -1 ? [path, ""] : [path.slice(0, i), path.slice(i)]
}
