"use server"

import { refresh } from "next/cache"

import { requireAdmin } from "@/lib/dal"
import {
  disconnect,
  getConnection,
  inspectionTarget,
  inspectUrl,
  listSites,
  SearchConsoleError,
  setSite,
  type Inspection,
} from "@/lib/search-console"

// Each action checks the viewer itself: a server action is a public endpoint.

export type InspectResult = { ok: true; inspection: Inspection } | { ok: false; error: string }

function failure(error: unknown, what: string) {
  if (error instanceof SearchConsoleError) return error.message
  console.error(`[search-console] ${what} failed:`, error)
  return "Couldn't reach Google Search Console. Please try again."
}

/** Google's index status for one page of the website. Admins only. */
export async function inspectPage(input: string): Promise<InspectResult> {
  await requireAdmin()
  const connection = await getConnection()
  if (!connection?.siteUrl) return { ok: false, error: "Search Console isn't connected yet." }
  const url = typeof input === "string" ? inspectionTarget(connection.siteUrl, input) : null
  if (!url) return { ok: false, error: "Enter a page on the website, like /news or https://www.dailymattr.com/news." }
  try {
    return { ok: true, inspection: await inspectUrl(connection.siteUrl, url) }
  } catch (error) {
    return { ok: false, error: failure(error, "URL inspection") }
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
