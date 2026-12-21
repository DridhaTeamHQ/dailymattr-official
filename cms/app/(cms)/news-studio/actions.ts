"use server"

import { refresh } from "next/cache"

import { requireApprovedUser } from "@/lib/dal"
import { deleteUnusedMedia } from "@/lib/media/storage"
import { getStudioSeo, saveStudioSeo, saveStudioVisibility } from "@/lib/news-studio/data"
import { cleanStudioSlug } from "@/lib/news-studio/seo"
import type { StorySeo, StorySeoForm } from "@/lib/news/seo-fields"
import { parseKeywords } from "@/lib/seo/fields"
import type { SaveResult } from "@/lib/seo/forms"
import { notifyWebsite } from "@/lib/seo/website"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const validId = (id: unknown): id is string => typeof id === "string" && UUID.test(id)

/**
 * Shows or hides News Studio stories on the website, then tells the website to refresh. A server
 * action is a public endpoint, so it re-checks the session.
 */
export async function setStudioVisibility(ids: string[], show: boolean): Promise<SaveResult> {
  const user = await requireApprovedUser()
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 100) return { ok: false, error: "Pick between 1 and 100 stories." }
  if (!ids.every(validId)) return { ok: false, error: "Unknown story." }
  await saveStudioVisibility(
    ids.map((id) => id.toLowerCase()),
    show === true,
    user.email
  )
  const live = await notifyWebsite()
  refresh()
  return { ok: true, live }
}

/** Saves a story's SEO from the Customize dialog (all but the image, which saves on its own). */
export async function saveStudioSeoForm(id: string, form: StorySeoForm): Promise<SaveResult> {
  const user = await requireApprovedUser()
  if (!validId(id)) return { ok: false, error: "Unknown story." }
  const postId = id.toLowerCase()
  const errors: Record<string, string> = {}

  const text = (value: string, max: number, field: string) => {
    const trimmed = String(value ?? "").trim()
    if (trimmed.length > max) errors[field] = `Keep it under ${max} characters.`
    return trimmed || null
  }
  const list = (value: string, max: number, field: string, label: string) => {
    const items = parseKeywords(String(value ?? ""))
    if (items && items.length > max) errors[field] = `Use ${max} ${label} at most.`
    if (items?.some((item) => item.length > 80)) errors[field] = "Keep each one under 80 characters."
    return items
  }

  const slug = cleanStudioSlug(String(form.slug ?? ""), postId) || null
  if (String(form.slug ?? "").trim() && !slug) errors.slug = "Use letters or numbers, e.g. bank-of-maharashtra-cyberattack."

  const current = await getStudioSeo(postId)
  const seo: StorySeo = {
    title: text(form.title, 120, "title"),
    description: text(form.description, 400, "description"),
    slug,
    image: current.image,
    categories: list(form.categories, 10, "categories", "categories"),
    keywords: list(form.keywords, 20, "keywords", "focus keywords"),
    altKeywords: list(form.altKeywords, 30, "altKeywords", "alternative keywords"),
  }
  if (Object.keys(errors).length) return { ok: false, error: "Check the highlighted fields.", fieldErrors: errors }

  await saveStudioSeo(postId, seo, user.email)
  const live = await notifyWebsite()
  refresh()
  return { ok: true, live }
}

/** Saves only a story's share image, straight after it's uploaded or removed. */
export async function saveStudioImage(id: string, image: string): Promise<SaveResult> {
  const user = await requireApprovedUser()
  if (!validId(id)) return { ok: false, error: "Unknown story." }
  let url: string | null = null
  const trimmed = String(image ?? "").trim()
  if (trimmed) {
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol === "https:") url = parsed.toString()
    } catch {}
    if (!url) return { ok: false, error: "Use a full https:// image URL.", fieldErrors: { image: "Use a full https:// image URL." } }
  }

  const postId = id.toLowerCase()
  const current = await getStudioSeo(postId)
  await saveStudioSeo(postId, { ...current, image: url }, user.email)
  if (current.image && current.image !== url) await deleteUnusedMedia([current.image])
  const live = await notifyWebsite()
  refresh()
  return { ok: true, live }
}
