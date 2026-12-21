import "server-only"

import { prisma } from "@/lib/db"
import type { NewsStudioSeo } from "@/lib/generated/prisma/client"
import { formatDay, formatTime, INDIA_TIME } from "@/lib/news/format"
import { emptyStorySeo, truncateAtWord, type StorySeo } from "@/lib/news/seo-fields"
import { websiteUrl } from "@/lib/seo/website"

import { STUDIO_OTHER, studioSections } from "./sections"
import { studioSlug } from "./seo"

export { STUDIO_OTHER, studioSections }

/**
 * News Studio for the CMS's News Studio page: the stories the website shows at /news-studio
 * (the email agent's database, Supabase project ygxdrphajvrbjcaxhvcn), and the CMS's choices for
 * them (news_studio_visibility, news_studio_seo). Every story shows unless it's hidden here.
 *
 * The agent's database is read through its public REST API with the anon key, which row-level
 * security limits to finished stories, as the website does (dailymattr/lib/news-studio.ts).
 */

const SUPABASE_URL = (process.env.NEWS_STUDIO_SUPABASE_URL || "https://ygxdrphajvrbjcaxhvcn.supabase.co").replace(/\/+$/, "")
const ANON_KEY =
  process.env.NEWS_STUDIO_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlneGRycGhhanZyYmpjYXhodmNuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzNDU0MjEsImV4cCI6MjA5NDkyMTQyMX0.odfY4E1DCxjb8kaXOkax4c_VI96QrzhoIW7cF6WMbes"

export const STUDIO_PAGE_SIZE = 24

export type StudioStatus = "all" | "showing" | "hidden"

export type StudioFilters = {
  q: string
  /** A studioSections slug, "other", or "" for every section. */
  section: string
  status: StudioStatus
  /** YYYY-MM-DD (India time) or "". */
  date: string
  /** 1-based. */
  page: number
}

export type StudioItem = {
  id: string
  headline: string
  image: string | null
  section: { slug: string; label: string } | null
  day: string
  time: string
  publishedAt: string
  summary: string
  source: { label: string; url: string } | null
  factScore: number | null
  show: boolean
  changed: { by: string | null; at: string } | null
  websiteHref: string | null
  seo: StorySeo
  seoDefaults: { title: string; description: string; slug: string; image: string | null }
}

export type StudioOverview = {
  totals: { published: number; showing: number; hidden: number; today: number }
  sectionCounts: Record<string, number>
  matching: number
  items: StudioItem[]
}

/** A setup or connection problem worth showing as-is. */
export class StudioSetupError extends Error {}

type Row = {
  id: string
  title: string | null
  edited_title: string | null
  summary: string | null
  edited_summary: string | null
  source: string | null
  url: string | null
  topic: string | null
  reviewed_at: string | null
  scraped_at: string | null
  created_at: string | null
  fact_score: number | null
  image_url: string | null
}

const AGENT_CATEGORIES = ["Real Estate", "Automobile", "Health & Wellness", "Tech & AI", "Markets & Startups"]
const BASE_FILTERS = [
  "status=in.(summarized,approved,sent)",
  `or=${encodeURIComponent(`(category.is.null,category.not.in.(${AGENT_CATEGORIES.map((c) => `"${c}"`).join(",")}))`)}`,
]
const COLUMNS = "id,title,edited_title,summary,edited_summary,source,url,topic,reviewed_at,scraped_at,created_at,fact_score,image_url"
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const KNOWN_TOPICS = studioSections.map((s) => s.topic)

async function rest(path: string, count = false) {
  let response: Response
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, ...(count && { Prefer: "count=exact" }) },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new StudioSetupError("The News Studio database didn't answer. Reload the page to try again.")
  }
  if (!response.ok) throw new StudioSetupError(`The News Studio database refused the request (${response.status}).`)
  return response
}

/** How many rows match, from PostgREST's Content-Range ("0-0/16549"). */
async function countWhere(filters: string[]) {
  const response = await rest(`public_articles_feed?select=id&${filters.join("&")}&limit=1`, true)
  const total = Number(response.headers.get("content-range")?.split("/")[1])
  return Number.isFinite(total) ? total : 0
}

/** The day's start and the next day's, in India time, as ISO times. */
function indiaDayRange(date: string) {
  const start = new Date(`${date}T00:00:00+05:30`)
  return [start.toISOString(), new Date(start.getTime() + 86_400_000).toISOString()]
}

function sectionFilter(slug: string) {
  const section = studioSections.find((s) => s.slug === slug)
  if (section) return `topic=eq.${encodeURIComponent(section.topic)}`
  if (slug === STUDIO_OTHER.slug) return `or=${encodeURIComponent(`(topic.is.null,topic.not.in.(${KNOWN_TOPICS.join(",")}))`)}`
  return null
}

/** The filters (all but the section) as PostgREST query parts. */
function filtersFor(filters: StudioFilters, hidden: string[]) {
  const parts = [...BASE_FILTERS]
  const q = filters.q.trim().replace(/[,()*%\\"]/g, " ").replace(/\s+/g, " ").trim()
  if (q) {
    if (UUID.test(q)) parts.push(`id=eq.${q.toLowerCase()}`)
    else {
      const any = ["title", "edited_title", "source"].map((c) => `${c}.ilike."*${q}*"`).join(",")
      parts.push(`and=${encodeURIComponent(`(or(${any}))`)}`)
    }
  }
  if (filters.date) {
    const [from, to] = indiaDayRange(filters.date)
    parts.push(`scraped_at=gte.${encodeURIComponent(from)}`, `scraped_at=lt.${encodeURIComponent(to)}`)
  }
  if (filters.status === "hidden") parts.push(`id=in.(${hidden.join(",") || "00000000-0000-0000-0000-000000000000"})`)
  if (filters.status === "showing" && hidden.length) parts.push(`id=not.in.(${hidden.join(",")})`)
  return parts
}

/** One page of stories for the filters, with the totals for the stat cards. */
export async function loadStudio(filters: StudioFilters): Promise<StudioOverview> {
  const hiddenRows = await prisma.newsStudioVisibility.findMany({ where: { showOnWebsite: false }, select: { postId: true } })
  const hidden = hiddenRows.map((row) => row.postId)
  const parts = filtersFor(filters, hidden)
  const section = filters.section ? sectionFilter(filters.section) : null
  const list = section ? [...parts, section] : parts
  const [todayFrom, todayTo] = indiaDayRange(new Date().toLocaleDateString("en-CA", { timeZone: INDIA_TIME }))

  const sectionSlugs = ["", ...studioSections.map((s) => s.slug), STUDIO_OTHER.slug]
  const [published, today, counts, rows] = await Promise.all([
    countWhere(BASE_FILTERS),
    countWhere([...BASE_FILTERS, `scraped_at=gte.${encodeURIComponent(todayFrom)}`, `scraped_at=lt.${encodeURIComponent(todayTo)}`]),
    Promise.all(sectionSlugs.map((slug) => countWhere(slug ? [...parts, sectionFilter(slug)!] : parts))),
    rest(
      `public_articles_feed?select=${COLUMNS}&${list.join("&")}&order=scraped_at.desc,id.desc&offset=${(filters.page - 1) * STUDIO_PAGE_SIZE}&limit=${STUDIO_PAGE_SIZE}`
    ).then((r) => r.json() as Promise<Row[]>),
  ])
  const sectionCounts = Object.fromEntries(sectionSlugs.map((slug, i) => [slug, counts[i]]))

  const ids = rows.map((row) => row.id)
  const [changes, seoRows] = ids.length
    ? await Promise.all([
        prisma.newsStudioVisibility.findMany({ where: { postId: { in: ids } } }),
        prisma.newsStudioSeo.findMany({ where: { postId: { in: ids } } }),
      ])
    : [[], []]
  const changeById = new Map(changes.map((c) => [c.postId, c]))
  const seoById = new Map(seoRows.map((s) => [s.postId, s]))

  return {
    totals: { published, today, hidden: hidden.length, showing: Math.max(0, published - hidden.length) },
    sectionCounts,
    matching: sectionCounts[filters.section] ?? 0,
    items: rows.map((row) => {
      const change = changeById.get(row.id)
      const seo = toStorySeo(seoById.get(row.id))
      const headline = text(row.edited_title || row.title) || "Untitled story"
      const summary = text(row.edited_summary || row.summary)
      const at = new Date(row.reviewed_at || row.scraped_at || row.created_at || 0)
      const known = studioSections.find((s) => s.topic === row.topic)
      const ownSlug = studioSlug(headline)
      const image = row.image_url?.startsWith("https://") ? row.image_url : null
      return {
        id: row.id,
        headline,
        image,
        section: known ? { slug: known.slug, label: known.label } : row.topic ? { slug: STUDIO_OTHER.slug, label: row.topic } : null,
        day: formatDay(at),
        time: formatTime(at),
        publishedAt: at.toISOString(),
        summary,
        source: sourceOf(row.url, row.source),
        factScore: row.fact_score,
        show: change ? change.showOnWebsite : true,
        changed: change ? { by: change.updatedBy, at: `${formatDay(change.updatedAt)}, ${formatTime(change.updatedAt)}` } : null,
        websiteHref: websiteUrl ? `${websiteUrl}/news-studio/${seo.slug || ownSlug}-${row.id}` : null,
        seo,
        seoDefaults: { title: headline, description: truncateAtWord(summary, 155) || headline, slug: ownSlug, image },
      }
    }),
  }
}

/** Parses the page's ?q=&section=&status=&date=&page= search params. */
export function parseStudioFilters(params: Record<string, string | string[] | undefined>): StudioFilters {
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "")
  const section = one("section")
  const status = one("status")
  const date = one("date")
  const page = Number.parseInt(one("page"), 10)
  return {
    q: one("q").slice(0, 200),
    section: studioSections.some((s) => s.slug === section) || section === STUDIO_OTHER.slug ? section : "",
    status: status === "showing" || status === "hidden" ? status : "all",
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 10_000) : 1,
  }
}

/** Records a show / hide for each story. */
export async function saveStudioVisibility(ids: string[], show: boolean, email: string) {
  await prisma.$transaction(
    ids.map((postId) =>
      prisma.newsStudioVisibility.upsert({
        where: { postId },
        create: { postId, showOnWebsite: show, updatedBy: email },
        update: { showOnWebsite: show, updatedBy: email },
      })
    )
  )
}

/** Saves a story's SEO. With nothing left to set, the row is removed. */
export async function saveStudioSeo(id: string, seo: StorySeo, email: string) {
  if (Object.values(seo).every((value) => value == null)) {
    await prisma.newsStudioSeo.deleteMany({ where: { postId: id } })
    return
  }
  const data = {
    ...seo,
    categories: seo.categories ?? [],
    keywords: seo.keywords ?? [],
    altKeywords: seo.altKeywords ?? [],
    updatedBy: email,
  }
  await prisma.newsStudioSeo.upsert({ where: { postId: id }, create: { postId: id, ...data }, update: data })
}

export async function getStudioSeo(id: string): Promise<StorySeo> {
  return toStorySeo(await prisma.newsStudioSeo.findUnique({ where: { postId: id } }))
}

function toStorySeo(row: NewsStudioSeo | null | undefined): StorySeo {
  if (!row) return emptyStorySeo
  return {
    title: row.title,
    description: row.description,
    slug: row.slug,
    image: row.image,
    categories: row.categories.length ? row.categories : null,
    keywords: row.keywords.length ? row.keywords : null,
    altKeywords: row.altKeywords.length ? row.altKeywords : null,
  }
}

function sourceOf(url: string | null, name: string | null) {
  try {
    const parsed = new URL((url ?? "").split("#shortly")[0])
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null
    return { label: text(name) || parsed.hostname.replace(/^www\./, ""), url: parsed.href }
  } catch {
    return null
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" }

/** Feed text with entities decoded and long dashes as "-", as the website shows it. */
function text(s: string | null | undefined) {
  return (s ?? "")
    .replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, code: string) => {
      if (code[0] === "#") {
        const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
        return Number.isFinite(n) ? String.fromCodePoint(n) : m
      }
      return ENTITIES[code] ?? (code === "mdash" || code === "ndash" ? "-" : m)
    })
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
}
