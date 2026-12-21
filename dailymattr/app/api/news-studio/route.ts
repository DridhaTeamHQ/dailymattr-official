import { getStudioPage, topicForSection } from "@/lib/news-studio"

/**
 * GET /api/news-studio?offset=30&section=national&q=fog: the next page of News Studio stories
 * for the feed's "Load more" (components/news-studio/feed.tsx), as JSON { items, hasMore }.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const offset = Math.min(Math.max(0, Number.parseInt(params.get("offset") ?? "0", 10) || 0), 5_000)
  try {
    const page = await getStudioPage({
      topic: topicForSection(params.get("section") ?? ""),
      query: (params.get("q") ?? "").slice(0, 80),
      offset,
    })
    return Response.json(page, { headers: { "Cache-Control": "public, max-age=60, s-maxage=120" } })
  } catch (error) {
    console.warn("[news-studio] Couldn't read a page of stories:", error)
    return Response.json({ error: "Couldn't load stories" }, { status: 502 })
  }
}
