import "server-only"

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"

import { prisma } from "@/lib/db"

/**
 * Google Search Console, read-only. An admin connects their Google account once on
 * /search-console ("Connect Google"): Google asks them to allow read access to Search Console,
 * and the CMS keeps the refresh token (encrypted) in search_console_connections. No service
 * account or JSON key is needed.
 *
 * Uses the CMS's existing Google OAuth client (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET). That
 * client needs this redirect URI, for each address the CMS runs at:
 *   https://<cms address>/api/search-console/callback   (and http://localhost:3001/... in dev)
 */

export const SEARCH_CONSOLE_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
/** The cookie that ties Google's reply to the browser that started "Connect Google". */
export const STATE_COOKIE = "gsc_oauth_state"
const clientId = process.env.GOOGLE_CLIENT_ID ?? ""
const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? ""

/** A failure worded for the page, with Google's own message where there is one. */
export class SearchConsoleError extends Error {}

export function oauthConfigured() {
  return Boolean(clientId && clientSecret && process.env.AUTH_SECRET)
}

// ── OAuth: connect, exchange, refresh ───────────────────────────────────────────────────────

export function callbackUrl(origin: string) {
  return `${origin}/api/search-console/callback`
}

/** Google's consent page: read-only Search Console access, with a refresh token (offline). */
export function authorizationUrl(origin: string, state: string) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl(origin),
    response_type: "code",
    scope: `openid email ${SEARCH_CONSOLE_SCOPE}`,
    access_type: "offline",
    // Always show consent, so Google always returns a refresh token.
    prompt: "consent select_account",
    include_granted_scopes: "false",
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`
}

type TokenResponse = {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  scope?: string
  id_token?: string
  error?: string
  error_description?: string
}

async function tokenRequest(params: Record<string, string>) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...params }),
    cache: "no-store",
  })
  const body = (await response.json().catch(() => ({}))) as TokenResponse
  return { ok: response.ok, body }
}

/** The email in an ID token that came straight from Google's token endpoint (over TLS). */
function emailFromIdToken(idToken: string | undefined) {
  try {
    const payload = JSON.parse(Buffer.from(idToken?.split(".")[1] ?? "", "base64url").toString("utf8"))
    return typeof payload.email === "string" ? payload.email.toLowerCase() : null
  } catch {
    return null
  }
}

/**
 * Finishes "Connect Google": swaps the code for tokens, picks the website's property among the
 * ones the account can see, and saves the connection. Replaces any earlier connection.
 */
export async function completeConnection(code: string, origin: string, connectedBy: string) {
  const { ok, body } = await tokenRequest({
    grant_type: "authorization_code",
    code,
    redirect_uri: callbackUrl(origin),
  })
  if (!ok || !body.access_token) {
    throw new SearchConsoleError(`Google didn't finish the connection (${body.error_description ?? body.error ?? "no token"}).`)
  }
  if (!body.scope?.split(" ").includes(SEARCH_CONSOLE_SCOPE)) {
    throw new SearchConsoleError("Search Console access wasn't allowed. Connect again and tick the Search Console permission.")
  }
  if (!body.refresh_token) {
    throw new SearchConsoleError("Google didn't return a long-lived token. Remove the CMS from your Google account's third-party access, then connect again.")
  }

  const sites = await listSites(body.access_token)
  const siteUrl = pickSite(sites.map((s) => s.siteUrl))
  const data = {
    googleEmail: emailFromIdToken(body.id_token) ?? "unknown",
    refreshToken: encrypt(body.refresh_token),
    siteUrl,
    connectedBy,
  }
  await prisma.searchConsoleConnection.upsert({ where: { id: "default" }, create: data, update: data })
  accessTokenCache = { value: body.access_token, expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000 }
  return { siteUrl }
}

/** Prefers the dailymattr Domain property, then a URL-prefix one; null if the account has neither. */
function pickSite(sites: string[]) {
  const ours = sites.filter((s) => s.toLowerCase().includes("dailymattr"))
  return ours.find((s) => s.startsWith("sc-domain:")) ?? ours.find((s) => s.includes("://www.")) ?? ours[0] ?? null
}

/** Forgets the connection and tells Google to revoke its token. */
export async function disconnect() {
  const row = await prisma.searchConsoleConnection.findUnique({ where: { id: "default" } })
  if (!row) return
  await prisma.searchConsoleConnection.delete({ where: { id: "default" } })
  accessTokenCache = null
  const token = decrypt(row.refreshToken)
  if (token) {
    await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
      cache: "no-store",
    }).catch(() => undefined)
  }
}

// ── Stored connection ───────────────────────────────────────────────────────────────────────

export type Connection = { googleEmail: string; siteUrl: string | null; connectedBy: string; updatedAt: Date }

export async function getConnection(): Promise<Connection | null> {
  const row = await prisma.searchConsoleConnection.findUnique({ where: { id: "default" } })
  return row && { googleEmail: row.googleEmail, siteUrl: row.siteUrl, connectedBy: row.connectedBy, updatedAt: row.updatedAt }
}

export async function setSite(siteUrl: string) {
  await prisma.searchConsoleConnection.update({ where: { id: "default" }, data: { siteUrl } })
}

/** AES-256-GCM with a key derived from AUTH_SECRET: "iv.tag.ciphertext", base64url. */
function key() {
  return createHash("sha256").update(`search-console:${process.env.AUTH_SECRET ?? ""}`).digest()
}

function encrypt(text: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key(), iv)
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()])
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".")
}

function decrypt(value: string) {
  try {
    const [iv, tag, data] = value.split(".").map((part) => Buffer.from(part, "base64url"))
    const decipher = createDecipheriv("aes-256-gcm", key(), iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")
  } catch {
    return null
  }
}

let accessTokenCache: { value: string; expiresAt: number } | null = null

/** A fresh access token from the saved refresh token, kept until a minute before it expires. */
async function accessToken() {
  if (accessTokenCache && accessTokenCache.expiresAt > Date.now() + 60_000) return accessTokenCache.value
  const row = await prisma.searchConsoleConnection.findUnique({ where: { id: "default" } })
  const refreshToken = row && decrypt(row.refreshToken)
  if (!refreshToken) throw new SearchConsoleError("Search Console isn't connected. Connect a Google account first.")

  const { ok, body } = await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken })
  if (!ok || !body.access_token) {
    if (body.error === "invalid_grant") {
      throw new SearchConsoleError(
        "Google ended the connection (the access was removed, the password changed, or it expired). Disconnect, then connect again.",
      )
    }
    throw new SearchConsoleError(`Google didn't renew access (${body.error_description ?? body.error ?? "unknown error"}).`)
  }
  accessTokenCache = { value: body.access_token, expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000 }
  return body.access_token
}

// ── API calls ───────────────────────────────────────────────────────────────────────────────

async function google<T>(url: string, init?: { method?: string; body?: unknown; token?: string }): Promise<T> {
  const send = async () =>
    fetch(url, {
      method: init?.method ?? "GET",
      headers: {
        Authorization: `Bearer ${init?.token ?? (await accessToken())}`,
        ...(init?.body !== undefined && { "Content-Type": "application/json" }),
      },
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    })
  let response = await send()
  // 401: the access token this server instance kept is no longer valid (Google cancels it when
  // anyone disconnects or reconnects, which another instance may have done). Drop it, get a
  // fresh one from the saved refresh token, and try once more.
  if (response.status === 401 && !init?.token) {
    accessTokenCache = null
    response = await send()
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message: string = body?.error?.message ?? `HTTP ${response.status}`
    if (response.status === 401) {
      throw new SearchConsoleError("Google no longer accepts the saved connection. Disconnect, then connect again.")
    }
    if (response.status === 403) {
      throw new SearchConsoleError(`Search Console refused access: ${message} The connected Google account needs access to this property.`)
    }
    if (response.status === 429) throw new SearchConsoleError("Search Console's daily limit has been reached. Try again tomorrow.")
    throw new SearchConsoleError(`Search Console returned an error: ${message}`)
  }
  return body as T
}

export type Site = { siteUrl: string; permissionLevel: string }

/** The Search Console properties the connected account can see. */
export async function listSites(token?: string): Promise<Site[]> {
  const res = await google<{ siteEntry?: Site[] }>("https://www.googleapis.com/webmasters/v3/sites", { token })
  return (res.siteEntry ?? []).filter((s) => s.permissionLevel !== "siteUnverifiedUser")
}

// ── Search performance ──────────────────────────────────────────────────────────────────────

export type PerformanceRow = { key: string; clicks: number; impressions: number; ctr: number; position: number }
export type Totals = Omit<PerformanceRow, "key">

/**
 * Where in Google the numbers come from. Discover and Google News (news.google.com and the
 * app) have no search terms or positions; the others are the tabs of Google Search.
 */
export const SEARCH_TYPES = {
  web: { label: "Search", hasQueries: true, hasDevices: true },
  news: { label: "News tab", hasQueries: true, hasDevices: true },
  image: { label: "Images", hasQueries: true, hasDevices: true },
  video: { label: "Videos", hasQueries: true, hasDevices: true },
  // Google refuses a device breakdown for Discover.
  discover: { label: "Discover", hasQueries: false, hasDevices: false },
  googleNews: { label: "Google News", hasQueries: false, hasDevices: true },
} as const
export type SearchType = keyof typeof SEARCH_TYPES

/** Date ranges, as in Search Console. Google keeps 16 months of data. */
export const RANGES = {
  "7d": { label: "7 days", days: 7 },
  "28d": { label: "28 days", days: 28 },
  "3m": { label: "3 months", days: 90 },
  "6m": { label: "6 months", days: 180 },
  "12m": { label: "12 months", days: 365 },
  "16m": { label: "16 months", days: 486 },
} as const
export type RangeKey = keyof typeof RANGES

/** One part of the report, loaded on its own so a part Google refuses doesn't hide the rest. */
export type Part<T> = { ok: true; data: T } | { ok: false; error: string }

export type Report = {
  type: SearchType
  startDate: string
  endDate: string
  previousStartDate: string
  previousEndDate: string
  totals: Part<Totals>
  previousTotals: Part<Totals>
  /** One row per day, oldest first (key = YYYY-MM-DD). */
  daily: Part<PerformanceRow[]>
  queries: Part<PerformanceRow[]> | null
  pages: Part<PerformanceRow[]>
  countries: Part<PerformanceRow[]>
  devices: Part<PerformanceRow[]> | null
  appearance: Part<PerformanceRow[]> | null
}

type AnalyticsResponse = {
  rows?: { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number }[]
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

const DAY = 86_400_000
const zero: Totals = { clicks: 0, impressions: 0, ctr: 0, position: 0 }

async function part<T>(load: () => Promise<T>): Promise<Part<T>> {
  try {
    return { ok: true, data: await load() }
  } catch (error) {
    if (!(error instanceof SearchConsoleError)) console.error("[search-console] A report part failed:", error)
    return { ok: false, error: error instanceof SearchConsoleError ? error.message : "Couldn't load this part." }
  }
}

/**
 * Everything the Search Analytics API gives for one search type and date range: totals (and the
 * same-length period before, for the change), a day-by-day trend, and the top searches, pages,
 * countries, devices and search appearances. The range ends yesterday and includes Google's
 * fresh data, so the last two days can still go up, as in Search Console.
 */
export async function loadReport(site: string, type: SearchType, range: RangeKey, limit = 250): Promise<Report> {
  const days = RANGES[range].days
  const end = new Date(Date.now() - DAY)
  const start = new Date(end.getTime() - (days - 1) * DAY)
  const previousEnd = new Date(start.getTime() - DAY)
  const previousStart = new Date(previousEnd.getTime() - (days - 1) * DAY)
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`

  const query = async (dimensions: string[], from: Date, to: Date, rowLimit = limit) => {
    const res = await google<AnalyticsResponse>(url, {
      method: "POST",
      body: { startDate: isoDate(from), endDate: isoDate(to), type, dataState: "all", dimensions, rowLimit },
    })
    return (res.rows ?? []).map((r) => ({
      key: r.keys?.[0] ?? "",
      clicks: r.clicks,
      impressions: r.impressions,
      ctr: r.ctr,
      position: r.position,
    }))
  }
  const total = async (from: Date, to: Date): Promise<Totals> => {
    const [row] = await query([], from, to, 1)
    return row ? { clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position } : zero
  }
  const hasQueries = SEARCH_TYPES[type].hasQueries

  const [totals, previousTotals, daily, queries, pages, countries, devices, appearance] = await Promise.all([
    part(() => total(start, end)),
    part(() => total(previousStart, previousEnd)),
    part(async () => (await query(["date"], start, end, 1000)).sort((a, b) => a.key.localeCompare(b.key))),
    hasQueries ? part(() => query(["query"], start, end)) : null,
    part(() => query(["page"], start, end)),
    part(() => query(["country"], start, end, 100)),
    SEARCH_TYPES[type].hasDevices ? part(() => query(["device"], start, end, 10)) : null,
    hasQueries ? part(() => query(["searchAppearance"], start, end, 50)) : null,
  ])

  return {
    type,
    startDate: isoDate(start),
    endDate: isoDate(end),
    previousStartDate: isoDate(previousStart),
    previousEndDate: isoDate(previousEnd),
    totals,
    previousTotals,
    daily,
    queries,
    pages,
    countries,
    devices,
    appearance,
  }
}

// ── Sitemaps ────────────────────────────────────────────────────────────────────────────────

export type Sitemap = {
  path: string
  type: string | null
  isIndex: boolean
  lastSubmitted: string | null
  lastDownloaded: string | null
  isPending: boolean
  errors: number
  warnings: number
  submitted: number
  /** URLs by kind (web, image, video, news, ...), as Google read them. */
  contents: { type: string; submitted: number }[]
}

type SitemapsResponse = {
  sitemap?: {
    path: string
    type?: string
    isSitemapsIndex?: boolean
    lastSubmitted?: string
    lastDownloaded?: string
    isPending?: boolean
    errors?: string
    warnings?: string
    contents?: { type?: string; submitted?: string }[]
  }[]
}

export async function loadSitemaps(site: string): Promise<Sitemap[]> {
  const res = await google<SitemapsResponse>(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/sitemaps`)
  return (res.sitemap ?? []).map((s) => ({
    path: s.path,
    type: s.type ?? null,
    isIndex: s.isSitemapsIndex ?? false,
    lastSubmitted: s.lastSubmitted ?? null,
    lastDownloaded: s.lastDownloaded ?? null,
    isPending: s.isPending ?? false,
    errors: Number(s.errors ?? 0),
    warnings: Number(s.warnings ?? 0),
    submitted: (s.contents ?? []).reduce((sum, c) => sum + Number(c.submitted ?? 0), 0),
    contents: (s.contents ?? []).map((c) => ({ type: c.type ?? "unknown", submitted: Number(c.submitted ?? 0) })),
  }))
}

// ── URL inspection (index status of one page) ───────────────────────────────────────────────

export type Inspection = {
  url: string
  verdict: string
  coverageState: string | null
  indexingState: string | null
  robotsTxtState: string | null
  pageFetchState: string | null
  lastCrawlTime: string | null
  crawledAs: string | null
  googleCanonical: string | null
  userCanonical: string | null
  sitemaps: string[]
  /** Pages Google found linking here. */
  referringUrls: string[]
  mobileVerdict: string | null
  mobileIssues: string[]
  richResultsVerdict: string | null
  /** Rich result types found on the page ("Breadcrumbs", "Article"...), with any issues. */
  richResults: { type: string; items: number; issues: string[] }[]
  inspectionLink: string | null
}

type InspectionResponse = {
  inspectionResult?: {
    inspectionResultLink?: string
    indexStatusResult?: {
      verdict?: string
      coverageState?: string
      indexingState?: string
      robotsTxtState?: string
      pageFetchState?: string
      lastCrawlTime?: string
      crawledAs?: string
      googleCanonical?: string
      userCanonical?: string
      sitemap?: string[]
      referringUrls?: string[]
    }
    mobileUsabilityResult?: { verdict?: string; issues?: { message?: string; issueType?: string }[] }
    richResultsResult?: {
      verdict?: string
      detectedItems?: { richResultType?: string; items?: { issues?: { issueMessage?: string; severity?: string }[] }[] }[]
    }
  }
}

/** Google's index status for one URL. Google allows about 2,000 of these a day per property. */
export async function inspectUrl(site: string, url: string): Promise<Inspection> {
  const res = await google<InspectionResponse>("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
    method: "POST",
    body: { inspectionUrl: url, siteUrl: site, languageCode: "en-US" },
  })
  const result = res.inspectionResult
  const index = result?.indexStatusResult
  return {
    url,
    verdict: index?.verdict ?? "VERDICT_UNSPECIFIED",
    coverageState: index?.coverageState ?? null,
    indexingState: index?.indexingState ?? null,
    robotsTxtState: index?.robotsTxtState ?? null,
    pageFetchState: index?.pageFetchState ?? null,
    lastCrawlTime: index?.lastCrawlTime ?? null,
    crawledAs: index?.crawledAs ?? null,
    googleCanonical: index?.googleCanonical ?? null,
    userCanonical: index?.userCanonical ?? null,
    sitemaps: index?.sitemap ?? [],
    referringUrls: index?.referringUrls ?? [],
    mobileVerdict: result?.mobileUsabilityResult?.verdict ?? null,
    mobileIssues: (result?.mobileUsabilityResult?.issues ?? []).map((i) => i.message ?? i.issueType ?? "").filter(Boolean),
    richResultsVerdict: result?.richResultsResult?.verdict ?? null,
    richResults: (result?.richResultsResult?.detectedItems ?? []).map((d) => ({
      type: d.richResultType ?? "Unknown",
      items: d.items?.length ?? 0,
      issues: [
        ...new Set(
          (d.items ?? []).flatMap((item) =>
            (item.issues ?? []).map((i) => `${i.severity === "ERROR" ? "Error" : "Warning"}: ${i.issueMessage ?? ""}`)
          )
        ),
      ],
    })),
    inspectionLink: result?.inspectionResultLink ?? null,
  }
}

/** The most URLs one bulk check inspects (Google allows 600 a minute and 2,000 a day). */
export const BULK_LIMIT = 20

/** Inspects several URLs, five at a time; each result is the inspection or its error. */
export async function inspectMany(site: string, urls: string[]) {
  const results: ({ ok: true; inspection: Inspection } | { ok: false; url: string; error: string })[] = []
  for (let i = 0; i < urls.length; i += 5) {
    const batch = await Promise.all(
      urls.slice(i, i + 5).map(async (url) => {
        try {
          return { ok: true as const, inspection: await inspectUrl(site, url) }
        } catch (error) {
          return {
            ok: false as const,
            url,
            error: error instanceof SearchConsoleError ? error.message : "Couldn't check this page.",
          }
        }
      })
    )
    results.push(...batch)
  }
  return results
}

/** The website's address for a property: "sc-domain:dailymattr.com" -> "https://www.dailymattr.com". */
export function siteOrigin(site: string) {
  return site.startsWith("sc-domain:") ? `https://www.${site.slice("sc-domain:".length)}` : site.replace(/\/$/, "")
}

/** The newest story URLs, from the website's own 48-hour news sitemap (hidden stories aren't in it). */
export async function latestStoryUrls(site: string, count = BULK_LIMIT): Promise<string[]> {
  const response = await fetch(`${siteOrigin(site)}/news/sitemap.xml`, { cache: "no-store", signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new SearchConsoleError(`The website's news sitemap didn't load (HTTP ${response.status}).`)
  const xml = await response.text()
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&")).slice(0, count)
}

/**
 * The address a URL inspection needs: a full URL on the property's site. Accepts a path
 * ("/news/x") or a full URL, and returns null when it isn't on the property.
 */
export function inspectionTarget(site: string, input: string): string | null {
  const value = input.trim()
  if (!value) return null
  const domain = site.startsWith("sc-domain:") ? site.slice("sc-domain:".length).toLowerCase() : null
  const base = domain ? `https://www.${domain}/` : site
  let url: URL
  try {
    url = new URL(value, base)
  } catch {
    return null
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null
  if (domain) {
    const host = url.hostname.toLowerCase()
    return host === domain || host.endsWith(`.${domain}`) ? url.toString() : null
  }
  return url.toString().startsWith(site) ? url.toString() : null
}
