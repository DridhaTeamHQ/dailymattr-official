"use server"

import { refresh } from "next/cache"

import { requireAdmin, requireApprovedUser } from "@/lib/dal"
import { deleteSubmission, setSubmissionHandled, type SubmissionKind } from "@/lib/submissions"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Result = { ok: boolean; error?: string }

function valid(kind: unknown, id: unknown): kind is SubmissionKind {
  return (kind === "circle" || kind === "contact") && typeof id === "string" && UUID.test(id)
}

// Each action checks the viewer itself: a server action is a public endpoint.

/** Marks a Circle request or Contact message as dealt with (or back to new). Any approved user. */
export async function markSubmission(kind: SubmissionKind, id: string, handled: boolean): Promise<Result> {
  const user = await requireApprovedUser()
  if (!valid(kind, id)) return { ok: false, error: "Invalid submission" }
  const changed = await setSubmissionHandled(kind, id, handled === true, user.email)
  if (!changed) return { ok: false, error: "It may already have been deleted." }
  refresh()
  return { ok: true }
}

/** Deletes a submission for good. Admins only. */
export async function removeSubmission(kind: SubmissionKind, id: string): Promise<Result> {
  await requireAdmin()
  if (!valid(kind, id)) return { ok: false, error: "Invalid submission" }
  const deleted = await deleteSubmission(kind, id)
  if (!deleted) return { ok: false, error: "It may already have been deleted." }
  refresh()
  return { ok: true }
}
