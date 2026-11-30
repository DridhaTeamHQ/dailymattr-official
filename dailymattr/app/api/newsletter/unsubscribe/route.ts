import {
  NewsletterError,
  UNSUBSCRIBE_ACTIONS,
  type UnsubscribeAction,
  cleanEmail,
  cleanToken,
  updateSubscription,
} from "@/lib/newsletter"
import { clientIp, rateLimit, readJson, reply, sameOrigin } from "@/lib/request-guard"

/**
 * POST /api/newsletter/unsubscribe { email, token, action }: the /unsubscribe page, opened from
 * the link in every email. The token is signed by the email sender and checked by the Supabase
 * function; this site only passes it on and never logs or stores it.
 * Replies { ok: true, canResubscribe }.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Forbidden" }, 403)

  if (!rateLimit(`unsubscribe:${clientIp(request)}`, 20, 10 * 60_000)) {
    return reply({ error: "Too many attempts. Please wait a few minutes and open the link again." }, 429, {
      "Retry-After": "600",
    })
  }

  const body = await readJson(request)
  if (!body) return reply({ error: "Bad request" }, 400)

  const action = UNSUBSCRIBE_ACTIONS.includes(body.action as UnsubscribeAction)
    ? (body.action as UnsubscribeAction)
    : "unsubscribe"

  try {
    const { canResubscribe } = await updateSubscription(cleanEmail(body.email), cleanToken(body.token), action)
    return reply({ ok: true, canResubscribe })
  } catch (error) {
    if (error instanceof NewsletterError) {
      // An email that fails validation here came from a bad link, not a typo.
      const message = error.message.startsWith("Please enter") ? "Invalid or expired unsubscribe link." : error.message
      return reply({ error: message }, error.status)
    }
    return reply({ error: "Something went wrong on our side. Please open the link again later." }, 500)
  }
}
