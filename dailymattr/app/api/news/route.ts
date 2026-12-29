import { getNewsCategory } from "@/components/news/content"
import { getNewsPage, NEWS_PAGE_SIZE } from "@/lib/news"

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const category = params.get("category") || undefined
  const date = params.get("date") || undefined
  const page = Number(params.get("page"))
  if (
    !Number.isInteger(page) || page < 1 || page > 100_000 ||
    (category && !getNewsCategory(category)) ||
    (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date))
  ) {
    return Response.json({ error: "Invalid news filters" }, { status: 400 })
  }

  const { stories, total } = await getNewsPage({ category, date, page })
  // getNewsPage also returns zero on a database outage. Allow a retry mid-feed.
  if (!total && page > 1) {
    return Response.json({ error: "News unavailable" }, { status: 503 })
  }
  return Response.json({ stories, hasMore: page * NEWS_PAGE_SIZE < total })
}
