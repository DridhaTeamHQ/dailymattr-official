"use client"

import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { layout } from "@/components/shared/page-glide"
import { cn } from "@/lib/utils"
import { linkedinPosts } from "./linkedin-posts-content"
import { dragScroll } from "./drag-scroll"
import { deal } from "./page-deal"

/**
 * LinkedIn posts under the explainer videos: four to a page from md up (two and a peek on
 * phones). The arrows step a page at a time (page-deal.ts: the old cards fade back, the new
 * ones come in one after another); a swipe, trackpad scroll or mouse drag (drag-scroll.ts)
 * slides the row and snaps to a card.
 */
export function LinkedinPosts() {
  const trackRef = useRef<HTMLUListElement>(null)
  /** The page a running change is heading to, so quick presses count on from it. */
  const headingTo = useRef<number | null>(null)
  const dragRef = useRef<ReturnType<typeof dragScroll> | null>(null)
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(Math.ceil(linkedinPosts.length / 4))
  const [range, setRange] = useState<[number, number]>([1, 4])

  // Pages follow the scroll position, so swiping and the arrows keep the counter in step.
  const measure = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const { perPage, step } = layout(el)
    const count = Math.max(1, Math.ceil(el.children.length / perPage))
    const max = el.scrollWidth - el.clientWidth
    const current = max <= 1 ? 0 : el.scrollLeft >= max - 2 ? count - 1 : Math.round(el.scrollLeft / (perPage * step))
    const first = Math.min(el.children.length - perPage, Math.round(el.scrollLeft / step)) + 1
    setPages(count)
    setPage(Math.min(current, count - 1))
    setRange([Math.max(1, first), Math.min(el.children.length, first + perPage - 1)])
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    el.addEventListener("scroll", measure, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener("scroll", measure)
    }
  }, [measure])

  useEffect(() => {
    if (!trackRef.current) return
    const drag = dragScroll(trackRef.current)
    dragRef.current = drag
    return () => drag.destroy()
  }, [])

  function step(by: number) {
    goTo((headingTo.current ?? page) + by)
  }

  /** Bring in the page so the first card of page `n` sits at the left edge (the last page: the end). */
  function goTo(n: number) {
    const el = trackRef.current
    if (!el) return
    const target = Math.max(0, Math.min(n, pages - 1))
    const cards = Array.from(el.children) as HTMLElement[]
    const { perPage } = layout(el)
    const card = cards[Math.min(target * perPage, cards.length - 1)]
    const max = el.scrollWidth - el.clientWidth
    const left = target === pages - 1 ? max : card ? Math.min(max, card.offsetLeft - el.offsetLeft) : 0
    dragRef.current?.stop()
    headingTo.current = target
    deal(el, left).then(() => {
      if (headingTo.current === target) headingTo.current = null
    })
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8" aria-roledescription="carousel" aria-label="LinkedIn posts about dailymattr">
      <ul
        ref={trackRef}
        className="flex cursor-grab select-none active:cursor-grabbing snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] max-sm:-mx-4 max-sm:scroll-px-4 max-sm:px-4 [&::-webkit-scrollbar]:hidden"
      >
        {linkedinPosts.map((post) => (
          <li
            key={post.name}
            className="relative aspect-[1080/1532] w-[44%] shrink-0 snap-start overflow-hidden rounded-xl bg-white sm:w-[calc((100%-1.5rem)/3)] md:w-[calc((100%-2.25rem)/4)]"
          >
            <Image
              src={post.src}
              alt={`${post.name}'s LinkedIn post about dailymattr`}
              fill
              placeholder="blur"
              sizes="(min-width: 768px) 25vw, (min-width: 640px) 33vw, 44vw"
              className="object-contain"
              draggable={false}
            />
          </li>
        ))}
      </ul>

      {/* Same look as the videos' progress bar (shared/video-progress.tsx): a dot per page. */}
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        <ArrowButton label="Previous posts" disabled={page === 0} onClick={() => step(-1)}>
          <ChevronLeft className="size-5" strokeWidth={2.5} aria-hidden />
        </ArrowButton>
        <div className="flex h-12 min-w-0 items-center rounded-full bg-[#e8e8ed] px-3 sm:h-14 sm:px-4">
          {Array.from({ length: pages }, (_, i) => {
            const current = i === page
            return (
              // Phones have about twice the pages, so the dots sit closer and may shrink to fit.
              <button
                key={i}
                type="button"
                aria-label={`Go to page ${i + 1} of ${pages}`}
                aria-current={current || undefined}
                onClick={() => goTo(i)}
                className={cn(
                  "group/dot flex h-full min-w-0 cursor-pointer items-center justify-center rounded-full outline-none transition-[width] duration-500 ease-out focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                  current ? "w-9 shrink-0 sm:w-16" : "w-3 sm:w-6"
                )}
              >
                <span
                  className={cn(
                    "block h-1.5 shrink-0 rounded-full transition-[width,background-color] duration-500 ease-out motion-reduce:transition-none sm:h-2",
                    current ? "w-7 bg-[#1d1d1f] sm:w-12" : "w-1.5 bg-[#86868b] group-hover/dot:bg-[#1d1d1f] sm:w-2"
                  )}
                />
              </button>
            )
          })}
        </div>
        <ArrowButton label="Next posts" disabled={page >= pages - 1} onClick={() => step(1)}>
          <ChevronRight className="size-5" strokeWidth={2.5} aria-hidden />
        </ArrowButton>
        <p className="sr-only" aria-live="polite">
          Posts {range[0]}–{range[1]} of {linkedinPosts.length}
        </p>
      </div>
    </div>
  )
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[#e8e8ed] text-[#1d1d1f] transition-[background-color,opacity] outline-none hover:bg-[#dedee3] focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 min-[360px]:size-12 sm:size-14"
    >
      {children}
    </button>
  )
}
