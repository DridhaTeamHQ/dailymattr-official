"use server"

import { refresh } from "next/cache"

import { requireApprovedUser } from "@/lib/dal"
import { deleteUnusedMedia } from "@/lib/media/storage"
import { getStorySeo, saveNewsVisibility, saveStorySeo } from "@/lib/news/data"
import { cleanSlug, type StorySeo, type StorySeoForm } from "@/lib/news/seo-fields"
import { parseKeywords } from "@/lib/seo/fields"
import type { SaveResult } from "@/lib/seo/forms"
import { notifyWebsite } from "@/lib/seo/website"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Shows or hides stories in the website's news section (the Customize button), then tells
 * the website to refresh. A server action is a public endpoint, so it re-checks the session.
 */
export async function setNewsVisibility(
  stories: { id: string; pixId: string }[],
  show: boolean
): Promise<SaveResult> {
  const user = await requireApprovedUser()
  if (!Array.isArray(stories) || stories.length === 0 || stories.length > 100) {
    return { ok: false, error: "Pick between 1 and 100 stories." }
  }
  if (!stories.every((s) => typeof s?.id === "string" && UUID.test(s.id) && /^\d{1,12}$/.test(String(s.pixId)))) {
    return { ok: false, error: "Unknown story." }
  }

  await saveNewsVisibility(
    stories.map((s) => ({ id: s.id.toLowerCase(), pixId: String(s.pixId) })),
    show === true,
    user.email
  )
  const live = await notifyWebsite()
  refresh()
  return { ok: true, live }
}

type StoryRef = { id: string; pixId: string }

const validStory = (s: StoryRef) => typeof s?.id === "string" && UUID.test(s.id) && /^\d{1,12}$/.test(String(s.pixId))

/** An https URL for a share image, or null for "use the story's own". */
function imageUrl(value: string, errors: Record<string, string>) {
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol === "https:") return url.toString()
  } catch {}
  errors.image = "Use a full https:// image URL."
  return null
}

/**
 * Saves a story's SEO from the Customize dialog (every field but the image, which saves on
 * its own as soon as it's uploaded: saveStoryImage), then tells the website to refresh.
 */
export async function saveStorySeoForm(story: StoryRef, form: StorySeoForm): Promise<SaveResult> {
  const user = await requireApprovedUser()
  if (!validStory(story)) return { ok: false, error: "Unknown story." }
  const pixId = String(story.pixId)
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

  const slug = cleanSlug(String(form.slug ?? ""), pixId) || null
  if (String(form.slug ?? "").trim() && !slug) errors.slug = "Use letters or numbers, e.g. afd-takes-saxony-anhalt."

  const current = await getStorySeo(story.id.toLowerCase())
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

  await saveStorySeo({ id: story.id.toLowerCase(), pixId }, seo, user.email)
  const live = await notifyWebsite()
  refresh()
  return { ok: true, live }
}

/** Saves only a story's share image, straight after it's uploaded or removed. */
export async function saveStoryImage(story: StoryRef, image: string): Promise<SaveResult> {
  const user = await requireApprovedUser()
  if (!validStory(story)) return { ok: false, error: "Unknown story." }
  const errors: Record<string, string> = {}
  const url = imageUrl(String(image ?? ""), errors)
  if (errors.image) return { ok: false, error: errors.image, fieldErrors: errors }

  const id = story.id.toLowerCase()
  const current = await getStorySeo(id)
  await saveStorySeo({ id, pixId: String(story.pixId) }, { ...current, image: url }, user.email)
  if (current.image && current.image !== url) await deleteUnusedMedia([current.image])
  const live = await notifyWebsite()
  refresh()
  return { ok: true, live }
}
