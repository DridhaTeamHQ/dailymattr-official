import type { StudioStory } from "@/lib/news-studio"

// Small helpers for the News Studio pages, safe on the server and in the browser. Times are
// shown in India time with a fixed zone, so the server's and the browser's text match.

const IST = "Asia/Kolkata"

/** "9:30 am" in India time. */
export const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit", hour12: true })

/** "21 Dec 2026" in India time. */
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short", year: "numeric" })

/** The day a time falls on in India, as YYYY-MM-DD. */
export const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: IST })

/** "Today, 21 December 2026" or "Saturday, 20 December 2026" (`today` is YYYY-MM-DD in India). */
export function dayHeading(iso: string, today: string) {
  const date = new Date(iso).toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "long", year: "numeric" })
  const weekday = new Date(iso).toLocaleDateString("en-GB", { timeZone: IST, weekday: "long" })
  return `${dayOf(iso) === today ? "Today" : weekday}, ${date}`
}

/** Reading time at about 200 words a minute, at least 1. */
export const readMinutes = (...texts: (string | undefined)[]) =>
  Math.max(1, Math.round(texts.filter(Boolean).join(" ").split(/\s+/).filter(Boolean).length / 200))

/** The AI fact check's score bands, as the agent sets them. */
export function factBand(score: number) {
  if (score >= 85) return { label: "Verified", text: "#0f7a52", bg: "rgba(15,157,105,0.10)" }
  if (score >= 65) return { label: "Mostly factual", text: "#8a6d00", bg: "rgba(196,159,23,0.12)" }
  if (score >= 40) return { label: "Mixed", text: "#9a4a0f", bg: "rgba(217,126,66,0.12)" }
  return { label: "Unverified", text: "#9d1f1f", bg: "rgba(224,96,96,0.12)" }
}

/** How many outlets the claims were checked against. */
export function factSources(story: StudioStory) {
  const n = story.factNotes?.source_count
  if (typeof n === "number" && n > 0) return n
  return story.factNotes?.sources?.length ?? 0
}

/**
 * How hot a story is, as the agent scores it: editor prominence, how many outlets carry it and
 * the fact check, fading over about 8 hours.
 */
export function breakingScore(story: StudioStory, now: number) {
  const prominence = story.prominence ?? 2
  const sources = factSources(story) || 1
  const fact = story.factScore ?? 60
  const ageHours = Math.max((now - new Date(story.publishedAt).getTime()) / 3_600_000, 0)
  const raw = (prominence / 5) * 45 + (Math.min(Math.max(sources - 1, 0), 3) / 3) * 30 + (fact / 100) * 25
  return raw * Math.exp(-ageHours / 8)
}

/** Worth the Breaking strip: rated 4 or 5, carried by 2+ outlets (or rated 5), under a day old, not unverified. */
export function isBreaking(story: StudioStory, now: number) {
  const prominence = story.prominence ?? 0
  const sources = factSources(story) || 1
  const ageHours = (now - new Date(story.publishedAt).getTime()) / 3_600_000
  const factOk = story.factScore == null || story.factScore >= 40
  return prominence >= 4 && (sources >= 2 || prominence === 5) && ageHours < 24 && factOk
}

const STOP = new Set(
  "the a an and or for to of in on at by with from as is are was were has have had his her their any after over into says said new".split(" ")
)

function titleTokens(headline: string) {
  const out = new Set<string>()
  for (const t of headline.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)) {
    if (t && (t.length >= 3 || /\d/.test(t)) && !STOP.has(t)) out.add(t)
  }
  return out
}

function similarTitles(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return false
  let shared = 0
  for (const t of a) if (b.has(t)) shared++
  return shared / (a.size + b.size - shared) >= 0.5 || shared >= 7
}

/**
 * One copy of each story. Outlets file the same story under different headlines; the fact
 * check links them (each copy lists the others' URLs), and near-identical headlines count too.
 * The better-corroborated copy stays, in the feed's order.
 */
export function dedupeStories(stories: StudioStory[]) {
  const strength = (s: StudioStory) => (factSources(s) || 1) * 1000 + (s.factScore ?? 0)
  const picked: { story: StudioStory; tokens: Set<string> }[] = []
  for (const story of [...stories].sort((a, b) => strength(b) - strength(a))) {
    const tokens = titleTokens(story.headline)
    const same = picked.some(
      (p) =>
        (story.sourceUrl && p.story.relatedUrls.includes(story.sourceUrl)) ||
        (p.story.sourceUrl && story.relatedUrls.includes(p.story.sourceUrl)) ||
        similarTitles(tokens, p.tokens)
    )
    if (!same) picked.push({ story, tokens })
  }
  const kept = new Set(picked.map((p) => p.story.id))
  return stories.filter((s) => kept.has(s.id))
}
