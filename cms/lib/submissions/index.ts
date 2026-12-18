import "server-only"

import { prisma } from "@/lib/db"

/**
 * Form submissions from the website (its app/api/forms routes): Circle invite requests and
 * Support (Contact) messages. Listed on the CMS Messages page (/messages).
 */

export type SubmissionKind = "circle" | "contact"

/** One row as the list shows it: a title line, labelled fields, and the long text. */
export type Submission = {
  id: string
  name: string
  email: string
  /** Short labelled facts, in display order. Empty values are left out. */
  fields: { label: string; value: string; href?: string }[]
  /** The long free-text answer and its label. */
  message: { label: string; text: string }
  handled: boolean
  handledBy: string | null
  createdAt: Date
}

/** LinkedIn answers are typed by hand ("linkedin.com/in/…"), so add the scheme for a link. */
function profileUrl(value: string) {
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`
  try {
    return new URL(url).protocol.startsWith("http") ? url : undefined
  } catch {
    return undefined
  }
}

export async function listSubmissions(kind: SubmissionKind): Promise<Submission[]> {
  if (kind === "circle") {
    const rows = await prisma.circleInvite.findMany({ orderBy: { createdAt: "desc" } })
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      fields: [
        { label: "Mobile", value: row.phone, href: `tel:${row.phone.replace(/\s+/g, "")}` },
        { label: "Role", value: row.role },
        { label: "Company", value: row.company ?? "" },
        { label: "Industry", value: row.industry },
        { label: "Expertise", value: row.expertise },
        { label: "LinkedIn", value: row.linkedin, href: profileUrl(row.linkedin) },
      ].filter((field) => field.value),
      message: { label: "What they'd like to share", text: row.share },
      handled: row.handled,
      handledBy: row.handledBy,
      createdAt: row.createdAt,
    }))
  }
  const rows = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } })
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    fields: [{ label: "Topic", value: row.topic }],
    message: { label: "Message", text: row.message },
    handled: row.handled,
    handledBy: row.handledBy,
    createdAt: row.createdAt,
  }))
}

export async function countNewSubmissions(kind: SubmissionKind) {
  const where = { handled: false }
  return kind === "circle" ? prisma.circleInvite.count({ where }) : prisma.contactMessage.count({ where })
}

export async function setSubmissionHandled(kind: SubmissionKind, id: string, handled: boolean, by: string) {
  const data = { handled, handledBy: handled ? by : null }
  const result =
    kind === "circle"
      ? await prisma.circleInvite.updateMany({ where: { id }, data })
      : await prisma.contactMessage.updateMany({ where: { id }, data })
  return result.count > 0
}

export async function deleteSubmission(kind: SubmissionKind, id: string) {
  const result =
    kind === "circle"
      ? await prisma.circleInvite.deleteMany({ where: { id } })
      : await prisma.contactMessage.deleteMany({ where: { id } })
  return result.count > 0
}
