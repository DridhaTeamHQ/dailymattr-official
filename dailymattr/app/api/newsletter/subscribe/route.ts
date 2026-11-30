import { NewsletterError, cleanEmail, cleanName, subscribe } from "@/lib/newsletter"
import { clientIp, rateLimit, readJson, reply, sameOrigin } from "@/lib/request-guard"

/**
 * POST /api/newsletter/subscribe { email, firstName?, website? }: the /newsletter sign-up form.
 * `website` is a hidden honeypot field people never see; bots that fill it get a normal-looking
 * success and nothing is sent. Replies { outcome: "created" | "existing" | "resubscribed" }.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Forbidden" }, 403)

  const ip = clientIp(request)
  if (!rateLimit(`subscribe:${ip}`, 5, 10 * 60_000)) {
    return reply({ error: "Too many attempts. Please wait a few minutes and try again." }, 429, { "Retry-After": "600" })
  }

  const body = await readJson(request)
  if (!body) return reply({ error: "Bad request" }, 400)
  if (typeof body.website === "string" && body.website.trim()) return reply({ outcome: "created" })

  try {
    const email = cleanEmail(body.email)
    // A second, per-address brake so one inbox can't be flooded with welcome emails.
    if (!rateLimit(`subscribe-email:${email}`, 3, 60 * 60_000)) {
      return reply({ error: "Too many attempts for this address. Please try again later." }, 429)
    }
    const outcome = await subscribe(email, cleanName(body.firstName))
    return reply({ outcome })
  } catch (error) {
    if (error instanceof NewsletterError) return reply({ error: error.message }, error.status)
    return reply({ error: "We could not subscribe you just now. Please try again." }, 500)
  }
}
