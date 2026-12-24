import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"

import { auth } from "@/auth"
import { findUserByEmail } from "@/lib/users"

/**
 * Who is looking at the page: their Google email (from the session cookie) and their
 * CMS account (from the database, so approvals and rejections apply straight away).
 * Cached per request, so the nav and the page share one lookup.
 */
export const getViewer = cache(async () => {
  // Per request, never prerendered: auth() draws random values before it reads the cookie.
  await connection()
  const session = await auth()
  const email = session?.user?.email?.toLowerCase()
  if (!email) return null
  const user = await findUserByEmail(email)
  return { email, user: user ?? null }
})

/** For CMS pages: signed out → /login, not yet approved → /verification. */
export async function requireApprovedUser() {
  const viewer = await getViewer()
  if (!viewer) redirect("/login")
  if (viewer.user?.status !== "approved") redirect("/verification")
  return viewer.user
}

/** Where each role lands: content creators have no Dashboard, so they start on News. */
export function homeFor(role: string) {
  return role === "content_creator" ? "/news" : "/"
}

/**
 * For every page and action outside News, News Studio and Messages: admins and members only.
 * Content creators are sent to the News page; those three are the parts of the CMS they can use.
 */
export async function requireStaff() {
  const user = await requireApprovedUser()
  if (user.role === "content_creator") redirect("/news")
  return user
}

/** For admin pages and actions: non-admins are sent to their home page. */
export async function requireAdmin() {
  const user = await requireApprovedUser()
  if (user.role !== "admin") redirect(homeFor(user.role))
  return user
}
