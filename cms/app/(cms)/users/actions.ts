"use server"

import { refresh } from "next/cache"

import { requireAdmin } from "@/lib/dal"
import type { UserRole, UserStatus } from "@/lib/generated/prisma/client"
import { setUserRole, setUserStatus } from "@/lib/users"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Each action checks for an admin itself: a server action is a public endpoint,
// so hiding the buttons from non-admins isn't enough.
async function review(userId: string, status: UserStatus) {
  const admin = await requireAdmin()
  if (!UUID.test(userId)) throw new Error("Invalid user id")
  // Admins can't lock themselves out.
  if (userId === admin.id) throw new Error("You can't change your own access")
  await setUserStatus(userId, status, admin.email)
  refresh()
}

/** Makes an approved user an admin, a member or a content creator (News, News Studio and Messages only). Not for yourself or AUTH_ADMIN_EMAILS accounts. */
export async function changeUserRole(userId: string, role: UserRole): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdmin()
  if (!UUID.test(userId)) return { ok: false, error: "Invalid user id" }
  if (role !== "admin" && role !== "member" && role !== "content_creator") return { ok: false, error: "Unknown role" }
  if (userId === admin.id) return { ok: false, error: "You can't change your own role." }
  const changed = await setUserRole(userId, role, admin)
  if (!changed) return { ok: false, error: "This user's role can't be changed." }
  refresh()
  return { ok: true }
}

/** Lets the user sign in (from pending or rejected). */
export async function approveUser(userId: string) {
  await review(userId, "approved")
}

/** Declines a pending request, or takes access away from an approved user. */
export async function rejectUser(userId: string) {
  await review(userId, "rejected")
}
