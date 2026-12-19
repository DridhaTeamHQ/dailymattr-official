import { randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

import { requireAdmin } from "@/lib/dal"
import { authorizationUrl, oauthConfigured, STATE_COOKIE } from "@/lib/search-console"


/** GET /api/search-console/connect: admins only. Sends the admin to Google to allow Search Console access. */
export async function GET(request: Request) {
  await requireAdmin()
  const { origin } = new URL(request.url)
  if (!oauthConfigured()) {
    return NextResponse.redirect(new URL("/search-console?error=oauth", origin))
  }

  // Ties Google's reply to this browser, so a forged callback can't connect another account.
  const state = randomBytes(24).toString("base64url")
  ;(await cookies()).set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    path: "/api/search-console",
    maxAge: 10 * 60,
  })
  return NextResponse.redirect(authorizationUrl(origin, state))
}
