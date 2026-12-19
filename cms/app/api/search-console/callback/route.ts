import { timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

import { requireAdmin } from "@/lib/dal"
import { completeConnection, SearchConsoleError, STATE_COOKIE } from "@/lib/search-console"

function sameState(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** GET /api/search-console/callback: where Google sends the admin back after "Connect Google". */
export async function GET(request: Request) {
  const admin = await requireAdmin()
  const url = new URL(request.url)
  const back = (params: Record<string, string>) =>
    NextResponse.redirect(new URL(`/search-console?${new URLSearchParams(params)}`, url.origin))

  const jar = await cookies()
  const expected = jar.get(STATE_COOKIE)?.value
  jar.delete({ name: STATE_COOKIE, path: "/api/search-console" })

  if (url.searchParams.get("error")) return back({ error: "denied" })
  const code = url.searchParams.get("code")
  const state = url.searchParams.get("state")
  if (!code || !state || !expected || !sameState(state, expected)) return back({ error: "state" })

  try {
    const { siteUrl } = await completeConnection(code, url.origin, admin.email)
    return back(siteUrl ? { connected: "1" } : { connected: "1", site: "none" })
  } catch (error) {
    if (!(error instanceof SearchConsoleError)) console.error("[search-console] Connecting failed:", error)
    const message = error instanceof SearchConsoleError ? error.message : "Couldn't finish connecting to Google. Please try again."
    return back({ error: "connect", message })
  }
}
