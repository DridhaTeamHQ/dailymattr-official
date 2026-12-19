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
  const response = await fetch(url, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${init?.token ?? (await accessToken())}`,
      ...(init?.body !== undefined && { "Content-Type": "application/json" }),
    },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message: string = body?.error?.message ?? `HTTP ${response.status}`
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
export type Performance = {
  startDate: string
  endDate: string
  totals: Omit<PerformanceRow, "key">
  pages: PerformanceRow[]
  queries: PerformanceRow[]
}

type AnalyticsResponse = {
  rows?: { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number }[]
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

/**
 * Clicks, impressions, click-through rate and average position over `days` days. Search data
 * runs about three days behind, so the range ends three days ago.
 */
export async function loadPerformance(site: string, days = 28, limit = 50): Promise<Performance> {
  const end = new Date(Date.now() - 3 * 86_400_000)
  const start = new Date(end.getTime() - (days - 1) * 86_400_000)
  const range = { startDate: isoDate(start), endDate: isoDate(end), dataState: "final" }
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`
  const query = (dimensions: string[]) =>
    google<AnalyticsResponse>(url, { method: "POST", body: { ...range, dimensions, rowLimit: limit } })

  const [totals, pages, queries] = await Promise.all([query([]), query(["page"]), query(["query"])])
  const rows = (res: AnalyticsResponse) =>
    (res.rows ?? []).map((r) => ({ key: r.keys?.[0] ?? "", clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }))
  const total = totals.rows?.[0]

  return {
    startDate: range.startDate,
    endDate: range.endDate,
    totals: {
      clicks: total?.clicks ?? 0,
      impressions: total?.impressions ?? 0,
      ctr: total?.ctr ?? 0,
      position: total?.position ?? 0,
    },
    pages: rows(pages),
    queries: rows(queries),
  }
}

// ── Sitemaps ────────────────────────────────────────────────────────────────────────────────

export type Sitemap = {
  path: string
  lastSubmitted: string | null
  lastDownloaded: string | null
  isPending: boolean
  errors: number
  warnings: number
  submitted: number
}

type SitemapsResponse = {
  sitemap?: {
    path: string
    lastSubmitted?: string
    lastDownloaded?: string
    isPending?: boolean
    errors?: string
    warnings?: string
    contents?: { submitted?: string }[]
  }[]
}

export async function loadSitemaps(site: string): Promise<Sitemap[]> {
  const res = await google<SitemapsResponse>(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/sitemaps`)
  return (res.sitemap ?? []).map((s) => ({
    path: s.path,
    lastSubmitted: s.lastSubmitted ?? null,
    lastDownloaded: s.lastDownloaded ?? null,
    isPending: s.isPending ?? false,
    errors: Number(s.errors ?? 0),
    warnings: Number(s.warnings ?? 0),
    submitted: (s.contents ?? []).reduce((sum, c) => sum + Number(c.submitted ?? 0), 0),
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
  mobileVerdict: string | null
  richResultsVerdict: string | null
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
    }
    mobileUsabilityResult?: { verdict?: string }
    richResultsResult?: { verdict?: string }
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
    mobileVerdict: result?.mobileUsabilityResult?.verdict ?? null,
    richResultsVerdict: result?.richResultsResult?.verdict ?? null,
    inspectionLink: result?.inspectionResultLink ?? null,
  }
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
