import "server-only"

/**
 * Server side of the newsletter. It runs on the email agent's Supabase project (the same one
 * the old site's /newsletter and /unsubscribe pages called) through two edge functions:
 *
 * - `subscribers` (action "subscribe"): validates, upserts into public.subscribers, switches a
 *   lapsed reader back on, and sends the welcome email.
 * - `unsubscribe`: takes the email + signed token from the link in every email.
 *
 * Only this module talks to Supabase. The browser posts to this site's own routes
 * (app/api/newsletter/*), which check the request first, so the project URL and key stay in
 * server env (NEWSLETTER_SUPABASE_URL, NEWSLETTER_SUPABASE_ANON_KEY) and never ship to the page.
 */

/** What the subscribe call found: a new reader, one already on the list, or one switched back on. */
export type SubscribeOutcome = "created" | "existing" | "resubscribed"

export type UnsubscribeAction = "unsubscribe" | "delete" | "resubscribe"
export const UNSUBSCRIBE_ACTIONS: readonly UnsubscribeAction[] = ["unsubscribe", "delete", "resubscribe"]

/** Plain-language failure the routes can show as is (never the upstream body). */
export class NewsletterError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message)
  }
}

const EMAIL_MAX = 254
const NAME_MAX = 80
const TOKEN_MAX = 512

export function cleanEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : ""
  if (!email || email.length > EMAIL_MAX || !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(email)) {
    throw new NewsletterError("Please enter a valid email address.")
  }
  return email
}

export function cleanName(value: unknown) {
  if (typeof value !== "string") return undefined
  // Strip control characters and anything that could act as markup in the welcome email.
  const name = value.replace(/[\u0000-\u001f\u007f<>"`]/g, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX)
  return name || undefined
}

export function cleanToken(value: unknown) {
  const token = typeof value === "string" ? value.trim() : ""
  if (!token || token.length > TOKEN_MAX || !/^[A-Za-z0-9._~+/=-]+$/.test(token)) {
    throw new NewsletterError("Invalid or expired unsubscribe link.")
  }
  return token
}

function config() {
  const url = process.env.NEWSLETTER_SUPABASE_URL
  const key = process.env.NEWSLETTER_SUPABASE_ANON_KEY
  if (!url || !key) throw new NewsletterError("The newsletter is not available right now.", 503)
  return { url: url.replace(/\/+$/, ""), key }
}

async function callFunction(name: string, payload: unknown) {
  const { url, key } = config()
  try {
    const response = await fetch(`${url}/functions/v1/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    })
    const body = await response.json().catch(() => null)
    return { ok: response.ok, status: response.status, body }
  } catch {
    throw new NewsletterError("We couldn't reach our servers. Please try again.", 502)
  }
}

export async function subscribe(email: string, name?: string): Promise<SubscribeOutcome> {
  const { ok, status, body } = await callFunction("subscribers", {
    action: "subscribe",
    email,
    name,
    rhythm: "daily",
    categories: ["general"],
    source_preference: "mixed",
  })
  if (!ok || !body || body.error) {
    throw new NewsletterError(
      "We could not subscribe you just now. Please try again.",
      status >= 500 || !status ? 502 : 400,
    )
  }
  if (body.existing) return body.resubscribed ? "resubscribed" : "existing"
  return "created"
}

/** Resolves to whether the address can be switched back on (false when it was never a subscriber). */
export async function updateSubscription(email: string, token: string, action: UnsubscribeAction) {
  const { ok, status, body } = await callFunction("unsubscribe", { email, token, action })
  if (!ok || !body?.ok) {
    throw new NewsletterError(
      status >= 500 ? "Something went wrong on our side. Please open the link again later." : "Invalid or expired unsubscribe link.",
      status >= 500 ? 502 : 400,
    )
  }
  return { canResubscribe: body.can_resubscribe !== false }
}
