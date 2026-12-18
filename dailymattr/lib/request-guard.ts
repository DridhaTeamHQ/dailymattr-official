import "server-only"

/**
 * Checks for the site's public form endpoints (app/api/newsletter/*, app/api/forms/*).
 *
 * - sameOrigin: the request must come from a page on this site (the Origin header's host matches
 *   the host it was sent to), which stops other sites posting forms through a visitor's browser.
 * - rateLimit: a fixed window per client IP. It lives in this server instance's memory, so on
 *   serverless it is per warm instance: a brake on scripted floods, not a hard quota. The
 *   Supabase functions behind it keep their own limits.
 * - readJson: refuses bodies over a small cap before parsing.
 */

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  if (!origin) return false
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  try {
    return !!host && new URL(origin).host === host
  } catch {
    return false
  }
}

export function clientIp(request: Request) {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  )
}

const windows = new Map<string, { count: number; resetAt: number }>()

/** True while `key` has made fewer than `limit` calls in the current `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  if (windows.size > 5000) {
    for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k)
  }
  const w = windows.get(key)
  if (!w || w.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  w.count += 1
  return w.count <= limit
}

export async function readJson(request: Request, maxBytes = 2048): Promise<Record<string, unknown> | null> {
  if (!request.headers.get("content-type")?.includes("application/json")) return null
  const text = await request.text()
  if (text.length > maxBytes) return null
  try {
    const value = JSON.parse(text)
    return value && typeof value === "object" && !Array.isArray(value) ? value : null
  } catch {
    return null
  }
}

/** JSON reply that is never cached and never sniffed. */
export function reply(body: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers },
  })
}
