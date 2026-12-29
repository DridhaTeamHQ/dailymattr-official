"use client"

import { useEffect, useRef, useState } from "react"
import { NewsCard } from "./story-card"
import type { Story } from "./stories"

type Props = {
  initial: Story[]
  category?: string
  date: string
  start: number
  pages: number
  grid: string
}

export function NewsFeed({ initial, category, date, start, pages, grid }: Props) {
  const [stories, setStories] = useState(initial)
  const [page, setPage] = useState(start)
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "end">(start < pages ? "idle" : "end")
  const marker = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (status !== "idle" || !marker.current || !("IntersectionObserver" in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setStatus((value) => value === "idle" ? "loading" : value)
    }, { rootMargin: "0px 0px 500px" })
    observer.observe(marker.current)
    return () => observer.disconnect()
  }, [status, page])

  useEffect(() => {
    if (status !== "loading") return
    const controller = new AbortController()
    const params = new URLSearchParams({ page: String(page + 1) })
    if (category) params.set("category", category)
    if (date) params.set("date", date)

    async function load() {
      try {
        const response = await fetch("/api/news?" + params, { signal: controller.signal })
        if (!response.ok) throw new Error("News unavailable")
        const data: { stories: Story[]; hasMore: boolean } = await response.json()
        if (controller.signal.aborted) return
        setStories((previous) => {
          // New publications can shift the boundary between two pages.
          const seen = new Set(previous.map((story) => story.id))
          return previous.concat(data.stories.filter((story) => !seen.has(story.id)))
        })
        setPage(page + 1)
        setStatus(data.hasMore && data.stories.length ? "idle" : "end")
      } catch {
        if (!controller.signal.aborted) setStatus("error")
      }
    }
    void load()
    return () => controller.abort()
  }, [category, date, page, status])

  return (
    <>
      <ul className={grid} aria-busy={status === "loading"}>
        {stories.map((story, i) => (
          <li key={story.id}>
            <NewsCard story={story} priority={start === 1 && i < 5} />
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="text-center text-sm font-semibold">
        {status === "end" ? (
          page > start && <p className="mt-8">You’re all caught up.</p>
        ) : (
          <button
            type="button"
            ref={marker}
            disabled={status === "loading"}
            onClick={() => setStatus("loading")}
            className="mt-8 cursor-pointer rounded-full border px-5 py-3 hover:bg-[#f7f7f9] disabled:cursor-wait"
          >
            {status === "loading" ? "Loading more stories…" : status === "error" ? "Couldn’t load stories. Try again" : "Load more stories"}
          </button>
        )}
      </div>
    </>
  )
}
