import { NextResponse, type NextRequest } from "next/server"

import { storeFor } from "@/lib/store-link"

/*
 * Two jobs, both from the old site:
 *
 * 1. /download, the one link everyone shares (the app's referral invites, "Get the app" across
 *    the site). Ported from the old site's api/download.js: phones are sent straight to their
 *    store, so a tap on a shared link opens the App Store or Google Play with no page in
 *    between. Referral credit comes from the friend typing the code into the app, so the link
 *    carries none.
 *
 *    - iPhone / iPad / iPod: 302 to the App Store. It has to be a server-side redirect: iOS will
 *      not hand a script redirect (location.href = ...) to the App Store.
 *    - Android: 302 to Google Play.
 *    - Link-preview bots (WhatsApp, Telegram, ...) and desktops get the /download page, so a
 *      shared link shows a card and a laptop gets store badges and a QR code to scan.
 *
 *    Unlike the old site, a Mac is not sent to the App Store: the app is for phones, so a Mac
 *    sees the page. An iPad in desktop mode reports itself as a Mac, so the server can't tell it
 *    apart; the page spots its touch screen and sends it on (components/download/store-redirect.tsx).
 *
 * 2. One address per page, so every URL search engines know keeps working (lib/urls.ts):
 *    - no page ends in a slash: the old site's /about/ -> /about (308)
 *    - news lists page with ?page=N: the old /news/page/2/ -> /news?page=2 (308), and
 *      /news?page=1 or a page that isn't a number -> /news.
 */

const PREVIEW_BOT = /whatsapp|facebookexternalhit|twitterbot|telegrambot|slackbot|discordbot|linkedinbot/i

/** The answer depends on who is asking, so no shared cache may keep it. */
const noSharedCache = { "Cache-Control": "no-store", Vary: "User-Agent" }

/** /news/, /news/india/ (with or without the slash). */
const NEWS_LIST = /^\/news(?:\/([a-z]{2,30}))?\/?$/
/** /news/page/2/, /news/india/page/2/ (with or without the slash). */
const NEWS_LIST_PAGE = /^\/news(?:\/([a-z]{2,30}))?\/page\/(\d{1,6})(\/?)$/

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === "/download") return download(request)
  return oldSiteUrls(request)
}

function download(request: NextRequest) {
  const ua = request.headers.get("user-agent") ?? ""
  const store = PREVIEW_BOT.test(ua) ? null : storeFor(ua)

  if (!store) return NextResponse.next()

  // A tap on a <Link href="/download"> (or its prefetch) fetches the page's RSC payload with
  // fetch(), which the browser marks Sec-Fetch-Dest: empty (Next strips its own RSC headers
  // before the proxy runs). A redirect to a store would fail there (cross-origin), so answer
  // with an empty response: the router then loads /download as a full page, which gets the
  // 302 below. Browsers that don't send the header get the 302 here; the router's fetch fails
  // and it falls back to the same full page load.
  if (request.headers.get("sec-fetch-dest") === "empty") {
    return new NextResponse(null, { status: 204, headers: noSharedCache })
  }

  return NextResponse.redirect(store, { status: 302, headers: noSharedCache })
}

function oldSiteUrls(request: NextRequest) {
  const url = request.nextUrl
  const { pathname, searchParams } = url
  // Client-side fetches (prefetches and navigations) aren't redirected: the site's links are
  // already in the right form, and a redirected fetch can't change the address bar.
  const isFetch = request.headers.get("sec-fetch-dest") === "empty"
  const moved = (path: string, query = searchParams) => {
    if (isFetch) return NextResponse.next()
    // A plain URL: a clone of nextUrl would put the request's own trailing slash back.
    const target = new URL(request.url)
    target.pathname = path
    target.search = query.toString()
    return NextResponse.redirect(target, 308)
  }

  // The old site's /news/page/N/ -> /news?page=N (any ?date= kept). A client-side fetch of
  // it can't be redirected, so it is served the same page directly.
  const paged = NEWS_LIST_PAGE.exec(pathname)
  if (paged) {
    const [, section, digits] = paged
    const base = section ? `/news/${section}` : "/news"
    const n = Number(digits)
    const query = withPage(searchParams, n > 1 ? String(n) : "")
    if (!isFetch) return moved(base, query)
    const target = url.clone()
    target.pathname = base
    target.search = query.toString()
    return NextResponse.rewrite(target)
  }

  // /news?page=N: one address per page, so ?page=1, ?page=02 or ?page=abc are tidied up.
  const list = NEWS_LIST.exec(pathname)
  if (list && searchParams.has("page")) {
    const raw = searchParams.get("page") ?? ""
    const n = Number.parseInt(raw, 10)
    const tidy = Number.isFinite(n) && n > 1 ? String(n) : ""
    if (raw !== tidy || searchParams.getAll("page").length > 1) {
      return moved(list[1] ? `/news/${list[1]}` : "/news", withPage(searchParams, tidy))
    }
  }

  // No page ends in a slash: /about/ -> /about (the home page is /).
  const bare = pathname.replace(/\/+$/, "") || "/"
  return pathname === bare ? NextResponse.next() : moved(bare)
}

/** The query with ?page= first (as the site's links write it, newsListHref), or none when "". */
function withPage(params: URLSearchParams, page: string) {
  const query = new URLSearchParams(page ? { page } : {})
  params.forEach((value, key) => key !== "page" && query.append(key, value))
  return query
}

export const config = {
  // Pages only: not Next's own files (/_next, /__nextjs...), the API, app-link files, the
  // app's shared story links (/s/...), or files (anything with an extension).
  matcher: ["/((?!_next/|__|api/|\\.well-known/|s/|.*\\.[A-Za-z0-9]+$).*)"],
}
