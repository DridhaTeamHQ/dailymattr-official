import "server-only"

import { cacheLife, cacheTag } from "next/cache"

import { getPrisma } from "./db"
import { storySlug } from "./news"

/**
 * News Studio (/news-studio): the day's news from the email agent's database (Supabase project
 * ygxdrphajvrbjcaxhvcn), as the old site's News Studio app showed it (its news-studio/src/lib/
 * content.js). Every summarized story appears; editors' edited title / summary win.
 *
 * - Stories: the public_articles_feed view, statuses summarized / approved / sent, general news
 *   only (the agent's five topic categories, like Real Estate, aren't part of News Studio).
 * - Trending topics: the agent's approved story clusters (topics + topic_articles) with 3 or
 *   more stories, ranked by how fast they are gathering coverage.
 *
 * The anon key is public (row-level security decides what it can read), as in the old app.
 * Reads are cached for a few minutes, so new stories appear within minutes.
 *
 * The CMS's News Studio page can hide a story or set its SEO (its news_studio_visibility and
 * news_studio_seo tables, read here as the website's read-only role): hidden stories are left
 * out everywhere, and a custom slug changes the story's address.
 */

const SUPABASE_URL = (process.env.NEWS_STUDIO_SUPABASE_URL || "https://ygxdrphajvrbjcaxhvcn.supabase.co").replace(/\/+$/, "")
const ANON_KEY =
  process.env.NEWS_STUDIO_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlneGRycGhhanZyYmpjYXhodmNuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzNDU0MjEsImV4cCI6MjA5NDkyMTQyMX0.odfY4E1DCxjb8kaXOkax4c_VI96QrzhoIW7cF6WMbes"

/** Cache tag for every News Studio read. */
export const NEWS_STUDIO_TAG = "news-studio"

/** The page's public URL. */
export const NEWS_STUDIO_PATH = "/news-studio"

/** Stories per feed request (the first page, and each "Load more"). */
export const STUDIO_PAGE_SIZE = 30

export function studioQuery(params: Record<string, string | string[] | undefined>) {
  const section = typeof params.section === "string" && topicForSection(params.section) ? params.section : ""
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : ""
  const pageNumber = typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1
  const href = (number: number) => {
    const search = new URLSearchParams()
    if (section) search.set("section", section)
    if (query) search.set("q", query)
    if (number > 1) search.set("page", String(number))
    return NEWS_STUDIO_PATH + (search.size ? "?" + search : "")
  }
  return { section, query, pageNumber, href }
}

/** Sections readers can filter by: the agent's feed topic, and the label the site shows. */
export const studioSections = [
  { topic: "India", label: "National" },
  { topic: "World", label: "International" },
  { topic: "Politics", label: "Politics" },
  { topic: "Business", label: "Business" },
  { topic: "Sports", label: "Sports" },
  { topic: "Technology", label: "Tech" },
  { topic: "Science", label: "Science" },
  { topic: "Explained", label: "Explained" },
] as const

const SECTION_LABEL: Record<string, string> = Object.fromEntries(studioSections.map((s) => [s.topic, s.label]))

/** A section's ?section= value: its label in lower case ("national"). */
export const sectionSlug = (label: string) => label.toLowerCase()

/** ?section=national -> the agent's topic ("India"); "" for every section or an unknown one. */
export const topicForSection = (slug: string) => studioSections.find((s) => sectionSlug(s.label) === slug)?.topic ?? ""

/** The five agent categories with pages of their own on the old site; News Studio leaves them out. */
const AGENT_CATEGORIES = ["Real Estate", "Automobile", "Health & Wellness", "Tech & AI", "Markets & Startups"]

const PUBLIC_STATUSES = "status=in.(summarized,approved,sent)"
const GENERAL_ONLY = `or=${encodeURIComponent(`(category.is.null,category.not.in.(${AGENT_CATEGORIES.map((c) => `"${c}"`).join(",")}))`)}`
const COLUMNS =
  "id,title,edited_title,summary,edited_summary,source,url,topic,category,prominence,reviewed_at,scraped_at,created_at,fact_score,fact_label,fact_notes,versions,image_url"

/* ---------- Types ---------- */

/** One claim the AI fact check graded. */
export type FactClaim = { claim: string; verdict: string }

/** The AI fact check's notes on a story (the agent's fact_notes). */
export type FactNotes = {
  rationale?: string
  claims?: FactClaim[]
  signals?: Record<string, number>
  sources?: { url: string; source?: string }[]
  source_count?: number
}

/** Other ways to read a story, written when it was approved. */
export type StudioVersions = {
  eli5?: string
  tldr?: string[]
  deep_dive?: string
  key_numbers?: string[]
  key_points?: string[]
}

export type StudioStory = {
  id: string
  /** The story's page: /news-studio/<headline>-<id>. */
  href: string
  headline: string
  summary: string
  source: string
  sourceUrl: string
  /** The agent's feed topic ("India", "World", ...) and the label shown for it ("National"). */
  topic: string | null
  section: string | null
  publishedAt: string
  /** Editor prominence, 1 to 5 (5 = breaking). */
  prominence: number | null
  factScore: number | null
  factNotes: FactNotes | null
  versions: StudioVersions | null
  /** The lead photo from the outlet (https only), or null. */
  image: string | null
  /** The other outlets' copies of this story, for the front page's same-story dedupe. */
  relatedUrls: string[]
}

export type StudioTopic = {
  id: string
  /** The topic's timeline page: /news-studio/topic/<title>-<id>. */
  href: string
  title: string
  description: string
  /** The newest story's time. */
  latestAt: string
  sourceCount: number
  trendScore: number
  image: string | null
  memberIds: string[]
}

type ArticleRow = {
  id: string
  title: string | null
  edited_title: string | null
  summary: string | null
  edited_summary: string | null
  source: string | null
  url: string | null
  topic: string | null
  category: string | null
  prominence: number | null
  reviewed_at: string | null
  scraped_at: string | null
  created_at: string | null
  fact_score: number | null
  fact_notes: FactNotes | null
  versions: StudioVersions | null
  image_url: string | null
}

/* ---------- Database ---------- */

async function rest<T>(path: string): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
  })
  if (!res.ok) throw new Error(`News Studio read failed (${res.status}): ${path.split("?")[0]}`)
  return res.json() as Promise<T>
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** A story's SEO set in the CMS's Customize dialog; unset fields keep the story's own. */
export type StudioSeoOverride = Partial<{
  title: string
  description: string
  /** The words part of the URL; the story id always follows. */
  slug: string
  image: string
  categories: string[]
  keywords: string[]
  altKeywords: string[]
}>

type StudioCms = { hidden: Set<string>; seo: Record<string, StudioSeoOverride> }

const noCms = (): StudioCms => ({ hidden: new Set(), seo: {} })

// The last good read, so a short CMS database outage keeps the stories hidden (per instance).
let lastCms: { hidden: string[]; seo: Record<string, StudioSeoOverride> } | null = null

/**
 * The CMS's choices for News Studio: the hidden story ids and each story's SEO. Without the CMS
 * database (or before its News Studio tables exist), the last good copy, else nothing set.
 */
async function getStudioCmsData(): Promise<{ hidden: string[]; seo: Record<string, StudioSeoOverride> }> {
  "use cache"
  cacheTag(NEWS_STUDIO_TAG)
  cacheLife("minutes")

  const prisma = getPrisma()
  if (!prisma) return { hidden: [], seo: {} }
  try {
    const [hidden, seo] = await Promise.all([
      prisma.newsStudioVisibility.findMany({ where: { showOnWebsite: false }, select: { postId: true } }),
      prisma.newsStudioSeo.findMany(),
    ])
    lastCms = {
      hidden: hidden.map((row) => row.postId),
      seo: Object.fromEntries(
        seo.map((row) => [
          row.postId,
          Object.fromEntries(
            Object.entries({
              title: row.title,
              description: row.description,
              slug: row.slug,
              image: row.image,
              categories: row.categories,
              keywords: row.keywords,
              altKeywords: row.altKeywords,
            }).filter(([, value]) => value != null && !(Array.isArray(value) && value.length === 0))
          ) as StudioSeoOverride,
        ])
      ),
    }
    return lastCms
  } catch (error) {
    console.warn("[news-studio] Couldn't read News Studio's settings from the CMS database:", error)
    return lastCms ?? { hidden: [], seo: {} }
  }
}

async function getStudioCms(): Promise<StudioCms> {
  const data = await getStudioCmsData().catch(() => null)
  return data ? { hidden: new Set(data.hidden), seo: data.seo } : noCms()
}

/** A story's SEO from the CMS ({} when none is set). */
export async function getStudioSeoOverride(id: string): Promise<StudioSeoOverride> {
  return (await getStudioCms()).seo[id] ?? {}
}

/** "<headline>-<uuid>" -> the uuid, or null. */
export function studioIdFromSlug(slug: string) {
  const match = /(?:^|-)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.exec(slug)
  return match?.[1] ?? null
}

/**
 * One page of stories, newest first: every section, or one (`topic`, e.g. "India"), and an
 * optional search over the headline, summary and outlet.
 */
export async function getStudioPage({
  topic = "",
  before,
  query = "",
  offset = 0,
  limit = STUDIO_PAGE_SIZE,
}: {
  topic?: string
  before?: string
  query?: string
  offset?: number
  limit?: number
}): Promise<{ items: StudioStory[]; hasMore: boolean; nextOffset: number }> {
  "use cache"
  cacheTag(NEWS_STUDIO_TAG)
  cacheLife("minutes")

  const cms = await getStudioCms()
  const filters = [PUBLIC_STATUSES, GENERAL_ONLY]
  if (before) filters.push(`scraped_at=lt.${encodeURIComponent(before)}`)
  if (topic && SECTION_LABEL[topic]) filters.push(`topic=eq.${encodeURIComponent(topic)}`)
  const q = searchTerm(query)
  if (q) {
    const any = ["title", "edited_title", "summary", "edited_summary", "source"].map((c) => `${c}.ilike."*${q}*"`).join(",")
    filters.push(`and=${encodeURIComponent(`(or(${any}))`)}`)
  }
  // id breaks timestamp ties, so offsets stay stable from page to page.
  const rows = await rest<ArticleRow[]>(
    `public_articles_feed?select=${COLUMNS}&${filters.join("&")}&order=scraped_at.desc,id.desc&offset=${Math.max(0, offset)}&limit=${limit}`
  )
  // Hidden and incomplete stories are dropped from the page, so the next page starts after the
  // rows read here (nextOffset), not after the stories shown.
  return {
    items: rows.filter((row) => !cms.hidden.has(row.id)).map((row) => toStory(row, cms.seo)).filter(isComplete),
    hasMore: rows.length === limit,
    nextOffset: Math.max(0, offset) + rows.length,
  }
}

/** One story by id; null when it doesn't exist or isn't public. */
export async function getStudioStory(id: string): Promise<StudioStory | null> {
  "use cache"
  cacheTag(NEWS_STUDIO_TAG)
  cacheLife("hours")

  if (!UUID.test(id)) return null
  const [cms, rows] = await Promise.all([
    getStudioCms(),
    rest<ArticleRow[]>(`public_articles_feed?select=${COLUMNS}&id=eq.${id}&${PUBLIC_STATUSES}&limit=1`),
  ])
  if (cms.hidden.has(id)) return null
  const story = rows[0] ? toStory(rows[0], cms.seo) : null
  return story && isComplete(story) ? story : null
}

/** Stories by id, newest first (a topic's timeline). */
export async function getStudioStoriesByIds(ids: string[]): Promise<StudioStory[]> {
  "use cache"
  cacheTag(NEWS_STUDIO_TAG)
  cacheLife("minutes")

  const valid = ids.filter((id) => UUID.test(id))
  if (!valid.length) return []
  const [cms, rows] = await Promise.all([
    getStudioCms(),
    rest<ArticleRow[]>(`public_articles_feed?select=${COLUMNS}&id=in.(${valid.join(",")})&${PUBLIC_STATUSES}`),
  ])
  return rows
    .filter((row) => !cms.hidden.has(row.id))
    .map((row) => toStory(row, cms.seo))
    .filter(isComplete)
    .sort(newestFirst)
}

/** How many days back the News Studio sitemap lists stories. */
const SITEMAP_DAYS = 30

/**
 * Every story of the last 30 days for the News Studio sitemap (/news-studio/sitemap.xml):
 * its address and time, read in pages of 1,000 (the database's most per request).
 */
export async function getStudioSitemapStories(): Promise<{ href: string; publishedAt: string }[]> {
  "use cache"
  cacheTag(NEWS_STUDIO_TAG)
  cacheLife("minutes")

  const since = encodeURIComponent(new Date(Date.now() - SITEMAP_DAYS * 86_400_000).toISOString())
  // Only stories with text (the pages show none without it).
  const hasText = `and=${encodeURIComponent("(or(summary.not.is.null,edited_summary.not.is.null))")}`
  const cms = await getStudioCms()
  const out: { href: string; publishedAt: string }[] = []
  const seen = new Set<string>()
  for (let offset = 0; offset < 20_000; offset += 1000) {
    const rows = await rest<Pick<ArticleRow, "id" | "title" | "edited_title" | "summary" | "edited_summary" | "reviewed_at" | "scraped_at" | "created_at">[]>(
      `public_articles_feed?select=id,title,edited_title,summary,edited_summary,reviewed_at,scraped_at,created_at&${PUBLIC_STATUSES}&${GENERAL_ONLY}&${hasText}&scraped_at=gte.${since}&order=scraped_at.desc,id.desc&offset=${offset}&limit=1000`
    )
    for (const row of rows) {
      const headline = text(row.edited_title || row.title)
      const summary = stripArtifacts(text(row.edited_summary || row.summary))
      if (seen.has(row.id) || cms.hidden.has(row.id) || !isComplete({ headline, summary })) continue
      seen.add(row.id)
      out.push({
        href: storyHref(headline, row.id, cms.seo),
        publishedAt: new Date(row.reviewed_at || row.scraped_at || row.created_at || 0).toISOString(),
      })
    }
    if (rows.length < 1000) break
  }
  return out
}

type TopicRow = {
  id: string
  title: string | null
  description: string | null
  approved_at: string | null
  topic_articles: {
    article_id: string
    position: number | null
    added_at: string | null
    articles: { source: string | null; image_url: string | null; reviewed_at: string | null; scraped_at: string | null } | null
  }[]
}

/** How many of the newest approved topics are considered for the trending row. */
const TOPICS_CONSIDERED = 80

/**
 * Trending topics, most trending first: the agent's approved clusters of 3 or more stories,
 * scored live (each story decays over about 18 hours, plus 2 per independent media group, and
 * a single-outlet cluster is marked down), as the old app ranked them.
 */
export async function getStudioTopics(): Promise<StudioTopic[]> {
  return readStudioTopics()
}

// Older published timelines remain reachable after leaving the trending list.
async function readStudioTopics(id?: string): Promise<StudioTopic[]> {
  "use cache"
  cacheTag(NEWS_STUDIO_TAG)
  cacheLife("minutes")

  const [cms, fetched] = await Promise.all([
    getStudioCms(),
    rest<TopicRow[]>(
      `topics?select=id,title,description,approved_at,topic_articles(article_id,position,added_at,articles(source,image_url,reviewed_at,scraped_at))&approved_at=not.is.null&order=approved_at.desc&${id ? "id=eq." + id + "&limit=1" : "limit=" + TOPICS_CONSIDERED}`
    ),
  ])
  // Stories hidden in the CMS leave their topics too (and a topic left with fewer than 3 goes).
  const rows = fetched.map((t) => ({ ...t, topic_articles: (t.topic_articles ?? []).filter((m) => !cms.hidden.has(m.article_id)) }))
  const now = Date.now()
  return rows
    .filter((t) => (t.topic_articles ?? []).length >= 3 && text(t.title))
    .map((t): StudioTopic => {
      const members = [...t.topic_articles].sort((a, b) =>
        a.position != null && b.position != null
          ? a.position - b.position
          : a.position != null
            ? -1
            : b.position != null
              ? 1
              : time(a.added_at) - time(b.added_at)
      )
      const sources = members.map((m) => (m.articles?.source ?? "").trim()).filter(Boolean)
      const outlets = new Set(sources.map((s) => s.toLowerCase()))
      const groups = new Set(sources.map(mediaGroupOf))
      const times = members.map((m) => time(m.articles?.reviewed_at ?? m.articles?.scraped_at))
      const latest = Math.max(0, ...times)
      const velocity = times.reduce((sum, ms) => (ms ? sum + Math.exp(-Math.max(0, now - ms) / 3_600_000 / 18) : sum), 0)
      const title = text(t.title)
      return {
        id: t.id,
        href: `${NEWS_STUDIO_PATH}/topic/${storySlug(title, t.id)}`,
        title,
        description: text(t.description),
        latestAt: new Date(latest || time(t.approved_at)).toISOString(),
        sourceCount: outlets.size,
        trendScore: (velocity + groups.size * 2) * (outlets.size <= 1 ? 0.6 : 1),
        image: members.map((m) => httpsImage(m.articles?.image_url)).find(Boolean) ?? null,
        memberIds: members.map((m) => m.article_id),
      }
    })
    .sort((a, b) => b.trendScore - a.trendScore || time(b.latestAt) - time(a.latestAt))
}

/** One topic by id, or null. */
export async function getStudioTopic(id: string): Promise<StudioTopic | null> {
  if (!UUID.test(id)) return null
  return (await getStudioTopics()).find((t) => t.id === id) ?? (await readStudioTopics(id))[0] ?? null
}

/**
 * Topics still getting coverage: those with a story on the newest day in `stories` (the
 * unfiltered feed), not "today" by the clock, so the row isn't empty each morning before the
 * day's stories land.
 */
export function freshTopics(topics: StudioTopic[], stories: StudioStory[]) {
  if (!stories.length) return topics
  const newest = istDay(stories.reduce((max, s) => (s.publishedAt > max ? s.publishedAt : max), ""))
  return topics.filter((t) => istDay(t.latestAt) === newest)
}

/* ---------- Rows -> stories ---------- */

const time = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() || 0 : 0)
const newestFirst = (a: StudioStory, b: StudioStory) => time(b.publishedAt) - time(a.publishedAt)

/** The day a time falls on in India, as YYYY-MM-DD. */
export const istDay = (iso: string) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "")

/** PostgREST filter text: drops the characters that would break out of the filter. */
const searchTerm = (q: string) => q.replace(/[,()*%\\"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80)

/** A story needs a headline and some text to be shown. */
const isComplete = (s: Pick<StudioStory, "headline" | "summary">) => /[\p{L}\p{N}]/u.test(s.headline) && /[\p{L}\p{N}]/u.test(s.summary)

/** A story's address: the CMS's slug when set, else the old site's slug of its headline, then the id. */
function storyHref(headline: string, id: string, seo: Record<string, StudioSeoOverride>) {
  const custom = seo[id]?.slug
  return `${NEWS_STUDIO_PATH}/${custom ? `${custom}-${id}` : storySlug(headline, id)}`
}

function toStory(row: ArticleRow, seo: Record<string, StudioSeoOverride>): StudioStory {
  const headline = text(row.edited_title || row.title)
  const sourceUrl = httpUrl((row.url ?? "").split("#shortly")[0])
  const notes = row.fact_notes && typeof row.fact_notes === "object" ? row.fact_notes : null
  return {
    id: row.id,
    href: storyHref(headline, row.id, seo),
    headline,
    summary: stripArtifacts(text(row.edited_summary || row.summary)),
    source: text(row.source),
    sourceUrl,
    topic: row.topic,
    section: row.topic ? (SECTION_LABEL[row.topic] ?? row.topic) : null,
    publishedAt: new Date(row.reviewed_at || row.scraped_at || row.created_at || 0).toISOString(),
    prominence: row.prominence,
    factScore: typeof row.fact_score === "number" ? row.fact_score : null,
    factNotes: notes,
    versions: row.versions && typeof row.versions === "object" ? cleanVersions(row.versions) : null,
    image: httpsImage(row.image_url),
    relatedUrls: (notes?.sources ?? []).map((s) => httpUrl((s?.url ?? "").split("#shortly")[0])).filter(Boolean),
  }
}

/** The other versions' text tidied like the story's (entities, long dashes). */
function cleanVersions(v: StudioVersions): StudioVersions {
  const list = (items: unknown) => (Array.isArray(items) ? items.filter((i): i is string => typeof i === "string").map(text).filter(Boolean) : undefined)
  const prose = (s: unknown) => (typeof s === "string" ? s.split(/\n{2,}/).map(text).filter(Boolean).join("\n\n") : undefined)
  return {
    eli5: prose(v.eli5),
    tldr: list(v.tldr),
    deep_dive: prose(v.deep_dive),
    key_numbers: list(v.key_numbers),
    key_points: list(v.key_points),
  }
}

/** Outlets owned by one media house count once (TOI and ET are both the Times Group, ...). */
function mediaGroupOf(source: string) {
  const s = source.toLowerCase()
  if (s.includes("times of india") || s.includes("economic times") || s.startsWith("toi")) return "times-group"
  if (s.includes("hindustan times") || s.startsWith("ht ") || s === "mint" || s.includes("livemint")) return "ht-media"
  if (s.includes("ndtv")) return "ndtv"
  if (s.includes("indian express") || s.startsWith("ie ")) return "indian-express"
  if (s.includes("the hindu")) return "the-hindu"
  if (s.includes("bbc")) return "bbc"
  return s || "unknown"
}

function httpUrl(url: string) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : ""
  } catch {
    return ""
  }
}

/** Outlet photos are shown only over https. */
function httpsImage(url: string | null | undefined) {
  const href = httpUrl(url ?? "")
  return href.startsWith("https://") ? href : null
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "-",
  ndash: "-",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  deg: "°",
  eacute: "é",
}

/** Feed text with HTML entities decoded, long dashes as "-" and spaces tidied. */
function text(s: string | null | undefined) {
  return (s ?? "")
    .replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, code: string) => {
      if (code[0] === "#") {
        const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
        return Number.isFinite(n) ? String.fromCodePoint(n) : m
      }
      return NAMED_ENTITIES[code] ?? m
    })
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[ \t]+/g, " ")
    .trim()
}

/** Older summaries carry the outlet's page furniture ("Published on: ...", "3 min read"). */
function stripArtifacts(s: string) {
  return s
    .replace(/Published on:\s*\d{1,2}\s+\w+\s+\d{4},?\s*\d{1,2}:\d{2}\s*[ap]m/gi, " ")
    .replace(/Updated:\s*\w+\s+\d{1,2},\s*\d{4}[^.]*?(IST)?/gi, " ")
    .replace(/\b\d+\s*min read\b/gi, " ")
    .replace(/\bListen to this article\b/gi, " ")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
}
