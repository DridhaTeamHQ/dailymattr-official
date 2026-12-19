import "server-only"

import { prisma } from "@/lib/db"
import type { UserRole, UserStatus } from "@/lib/generated/prisma/client"

/** Admins are set in AUTH_ADMIN_EMAILS (comma-separated). Only they can approve users. */
export const adminEmails = (process.env.AUTH_ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean)

/** Whether an account is on AUTH_ADMIN_EMAILS: always an approved admin, locked in the CMS. */
export function isListedAdmin(email: string) {
  return adminEmails.includes(email.toLowerCase())
}

/**
 * Saves a Google sign-in. New people are added as pending members. Anyone on the
 * admin list is always an approved admin. Everyone else keeps the role set on the
 * Users page.
 */
export async function recordSignIn(profile: { email: string; name: string | null; image: string | null }) {
  const email = profile.email.toLowerCase()
  const isAdmin = adminEmails.includes(email)
  const now = new Date()

  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name: profile.name,
      image: profile.image,
      role: isAdmin ? "admin" : "member",
      status: isAdmin ? "approved" : "pending",
      lastLoginAt: now,
    },
    update: {
      name: profile.name,
      image: profile.image,
      lastLoginAt: now,
      ...(isAdmin && { role: "admin" as const, status: "approved" as const }),
    },
  })
}

export function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email: email.toLowerCase() } })
}

// The functions below are for admins only. Callers check with requireAdmin() first.

export function listUsers() {
  return prisma.user.findMany({ orderBy: { createdAt: "desc" } })
}

export function countPendingUsers() {
  return prisma.user.count({ where: { status: "pending" } })
}

/** Approves or rejects someone. Accounts on AUTH_ADMIN_EMAILS can't be changed here. */
export async function setUserStatus(userId: string, status: UserStatus, reviewerEmail: string) {
  await prisma.user.updateMany({
    where: { id: userId, email: { notIn: adminEmails } },
    data: { status, reviewedBy: reviewerEmail, reviewedAt: new Date() },
  })
}

/**
 * Makes an approved user an admin, a member or a content creator. Accounts on AUTH_ADMIN_EMAILS and the
 * admin making the change are left alone. Returns whether a row changed.
 */
export async function setUserRole(userId: string, role: UserRole, changedBy: { id: string; email: string }) {
  if (userId === changedBy.id) return false
  const { count } = await prisma.user.updateMany({
    where: { id: userId, status: "approved", email: { notIn: adminEmails } },
    data: { role, reviewedBy: changedBy.email, reviewedAt: new Date() },
  })
  return count > 0
}
