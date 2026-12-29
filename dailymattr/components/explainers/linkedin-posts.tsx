"use client"

import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { layout } from "@/components/shared/page-glide"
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
  const [pages, setPages] = useState(1)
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

      <div className="flex items-center justify-center gap-3">
        <ArrowButton label="Previous posts" disabled={page === 0} onClick={() => step(-1)}>
          <ChevronLeft className="size-5" strokeWidth={2} aria-hidden />
        </ArrowButton>
        {/* Wide enough for "22–25 of 25", so the arrows stay put as the numbers change */}
        <p className="min-w-24 text-center text-sm leading-5 text-[#696969] tabular-nums" aria-live="polite">
          {range[0]}–{range[1]} of {linkedinPosts.length}
        </p>
        <ArrowButton label="Next posts" disabled={page >= pages - 1} onClick={() => step(1)}>
          <ChevronRight className="size-5" strokeWidth={2} aria-hidden />
        </ArrowButton>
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
      className="grid size-10 place-items-center rounded-full border border-[#ececf0] bg-white text-[#1c1c1e] shadow-[0px_1px_1px_0px_rgba(16,24,40,0.04),0px_4px_12px_0px_rgba(16,24,40,0.06)] transition-[background-color,opacity] outline-none hover:bg-[#f7f7f7] focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  )
}
