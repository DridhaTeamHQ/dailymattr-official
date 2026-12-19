"use server"

import { refresh } from "next/cache"

import { requireAdmin } from "@/lib/dal"
import {
  BULK_LIMIT,
  disconnect,
  getConnection,
  inspectionTarget,
  inspectMany,
  latestStoryUrls,
  listSites,
  SearchConsoleError,
  setSite,
  type Inspection,
} from "@/lib/search-console"

// Each action checks the viewer itself: a server action is a public endpoint.

export type InspectItem = { ok: true; inspection: Inspection } | { ok: false; url: string; error: string }
export type InspectResult = { ok: true; results: InspectItem[] } | { ok: false; error: string }

function failure(error: unknown, what: string) {
  if (error instanceof SearchConsoleError) return error.message
  console.error(`[search-console] ${what} failed:`, error)
  return "Couldn't reach Google Search Console. Please try again."
}

/**
 * Google's index status for pages of the website: one per line (paths or full URLs), up to
 * BULK_LIMIT at a time. Admins only.
 */
export async function inspectPages(input: string): Promise<InspectResult> {
  await requireAdmin()
  const connection = await getConnection()
  if (!connection?.siteUrl) return { ok: false, error: "Search Console isn't connected yet." }
  const site = connection.siteUrl
  const lines = typeof input === "string" ? input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) : []
  if (!lines.length) return { ok: false, error: "Enter a page on the website, like /news/ or https://www.dailymattr.com/news/." }
  if (lines.length > BULK_LIMIT) return { ok: false, error: `Check up to ${BULK_LIMIT} pages at a time.` }
  const urls = lines.map((line) => inspectionTarget(site, line))
  const bad = lines.find((_, i) => !urls[i])
  if (bad) return { ok: false, error: `"${bad}" isn't a page on the website.` }
  try {
    return { ok: true, results: await inspectMany(site, [...new Set(urls as string[])]) }
  } catch (error) {
    return { ok: false, error: failure(error, "URL inspection") }
  }
}

/** Index status of the newest stories (from the website's news sitemap). Admins only. */
export async function inspectLatestStories(): Promise<InspectResult> {
  await requireAdmin()
  const connection = await getConnection()
  if (!connection?.siteUrl) return { ok: false, error: "Search Console isn't connected yet." }
  try {
    const urls = await latestStoryUrls(connection.siteUrl)
    if (!urls.length) return { ok: false, error: "No stories were published in the last 48 hours." }
    return { ok: true, results: await inspectMany(connection.siteUrl, urls) }
  } catch (error) {
    return { ok: false, error: failure(error, "Checking the latest stories") }
  }
}

/** Picks which Search Console property the page shows. Only one the connected account can see. */
export async function chooseSite(siteUrl: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()
  try {
    const sites = await listSites()
    if (!sites.some((s) => s.siteUrl === siteUrl)) return { ok: false, error: "That property isn't available to the connected account." }
    await setSite(siteUrl)
  } catch (error) {
    return { ok: false, error: failure(error, "Choosing a property") }
  }
  refresh()
  return { ok: true }
}

/** Forgets the connected Google account and revokes its access. */
export async function disconnectSearchConsole(): Promise<{ ok: boolean }> {
  await requireAdmin()
  await disconnect()
  refresh()
  return { ok: true }
}
