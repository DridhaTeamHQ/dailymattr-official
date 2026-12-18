import "server-only"

import { getPrisma } from "./db"
import { clientIp, rateLimit, readJson, reply, sameOrigin } from "./request-guard"

/**
 * Saves the site's Circle invite and Support (Contact) form submissions to the CMS database
 * (tables circle_invites and contact_messages, owned by cms/prisma), where the CMS lists them on
 * its Circle and Contact pages. The website's database role may only insert into these tables.
 */

/** Plain-language failure the forms can show as is. */
export class FormError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message)
  }
}

type Body = Record<string, unknown>

/** Trimmed single-line text with control characters removed, at most `max` characters. */
function text(body: Body, key: string, label: string, max: number, required = true) {
  const raw = typeof body[key] === "string" ? (body[key] as string) : ""
  const value = raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim()
  if (!value && required) throw new FormError(`Please fill in ${label}.`)
  if (value.length > max) throw new FormError(`${label[0].toUpperCase()}${label.slice(1)} is too long.`)
  return value
}

/** Like text() but keeps line breaks, for the long message fields. */
function longText(body: Body, key: string, label: string, max: number) {
  const raw = typeof body[key] === "string" ? (body[key] as string) : ""
  const value = raw.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").trim()
  if (!value) throw new FormError(`Please fill in ${label}.`)
  if (value.length > max) throw new FormError(`${label[0].toUpperCase()}${label.slice(1)} is too long.`)
  return value
}

function email(body: Body) {
  const value = text(body, "email", "your email address", 254).toLowerCase()
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(value)) {
    throw new FormError("Please enter a valid email address.")
  }
  return value
}

function phone(body: Body) {
  const value = text(body, "phone", "your mobile number", 20)
  if (!/^\+?[0-9 ]{7,19}$/.test(value)) throw new FormError("Please enter a valid mobile number.")
  return value
}

function db() {
  const prisma = getPrisma()
  if (!prisma) throw new FormError("This form isn't available right now. Please email us instead.", 503)
  return prisma
}

export async function saveCircleInvite(body: Body) {
  const data = {
    name: text(body, "name", "your name", 120),
    email: email(body),
    phone: phone(body),
    role: text(body, "role", "your role", 120),
    company: text(body, "company", "your company", 160, false) || null,
    industry: text(body, "industry", "your industry", 120),
    expertise: text(body, "expertise", "your area of expertise", 200),
    linkedin: text(body, "profile", "your LinkedIn profile", 300),
    share: longText(body, "share", "what you'd like to share", 4000),
  }
  // createMany: an insert without RETURNING, since the website's role can't read the table.
  await db().circleInvite.createMany({ data: [data] })
}

export async function saveContactMessage(body: Body) {
  const data = {
    name: text(body, "name", "your name", 120),
    email: email(body),
    topic: text(body, "topic", "a topic", 120),
    message: longText(body, "message", "your message", 4000),
  }
  await db().contactMessage.createMany({ data: [data] })
}

/**
 * The shared POST handler: same-origin only, rate limited per IP, a hidden `website` honeypot
 * (bots that fill it get a normal-looking success and nothing is saved), then `save`.
 */
export async function handleFormPost(request: Request, kind: string, save: (body: Body) => Promise<void>) {
  if (!sameOrigin(request)) return reply({ error: "Forbidden" }, 403)

  const ip = clientIp(request)
  if (!rateLimit(`form-${kind}:${ip}`, 5, 10 * 60_000)) {
    return reply({ error: "Too many attempts. Please wait a few minutes and try again." }, 429, { "Retry-After": "600" })
  }

  const body = await readJson(request, 16 * 1024)
  if (!body) return reply({ error: "Bad request" }, 400)
  if (typeof body.website === "string" && body.website.trim()) return reply({ ok: true })

  try {
    await save(body)
    return reply({ ok: true })
  } catch (error) {
    if (error instanceof FormError) return reply({ error: error.message }, error.status)
    console.error(`[forms] Couldn't save a ${kind} submission:`, error)
    return reply({ error: "We couldn't send this just now. Please try again." }, 500)
  }
}
