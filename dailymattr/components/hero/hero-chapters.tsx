"use client"

import { motion, useTransform, type MotionValue } from "motion/react"
import { TOUR_STOPS } from "@/lib/hero-tour.mjs"
export { TOUR_STOPS }

/**
 * The phone tour's chapters, and where each starts in the hero clip (v6), in seconds: a few
 * frames before the tap that opens it. Home starts where the scrolled opening ends: the phone
 * rising into the hand and turning upright, which only comes to rest at 2 s (measured frame to
 * frame with ffmpeg). Re-time these if the clip changes. `left` and `right` are the lines shown
 * either side of the phone while the chapter plays (see ChapterCaptions).
 */
export const CHAPTERS = [
  { label: "Home", start: 2, left: "Scroll. Roll. Streak.", right: "Keep your daily habit going." },
  { label: "Pix", start: 8.4, left: "100 daily handpicked stories.", right: "Clear, brief, and simple." },
  { label: "Nia", start: 14.4, left: "Dive in with AI. Meet NIA.", right: "Bring context to the conversation." },
  { label: "Qix", start: 20.4, left: "No wait. Just watch.", right: "Short explainers and episodes." },
  { label: "Trax", start: 33.5, left: "Be all ears.", right: "Audio stories and explainers on the go." },
] as const
/** Where the tour ends, leaving a small margin before the clip's end. */
export const CLIP_END = TOUR_STOPS[TOUR_STOPS.length - 1]
const LAST = CHAPTERS.length - 1
const TOUR_START = CHAPTERS[0].start

export const HOME_Y = 144
export const CUE_DISTANCE = 88
const SPLASH_DISTANCE = 48
export const LAST_CUE_Y = HOME_Y + (TOUR_STOPS.length - 1) * CUE_DISTANCE
export const TOUR_LENGTH = SPLASH_DISTANCE + (TOUR_STOPS.length - 1) * CUE_DISTANCE
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

export function tourTime(px: number) {
  if (px < SPLASH_DISTANCE) return TOUR_START + (4 - TOUR_START) * clamp(px / SPLASH_DISTANCE, 0, 1)
  const cue = clamp((px - SPLASH_DISTANCE) / CUE_DISTANCE, 0, TOUR_STOPS.length - 1)
  const lower = Math.floor(cue)
  return TOUR_STOPS[lower] + (TOUR_STOPS[Math.ceil(cue)] - TOUR_STOPS[lower]) * (cue - lower)
}

// Inverse of the timeline, including the frames *between* resting screens,
// so captions follow the image that is actually being presented.
export function tourOffset(time: number) {
  if (time <= 4) return SPLASH_DISTANCE * clamp((time - TOUR_START) / (4 - TOUR_START), 0, 1)
  const upper = TOUR_STOPS.findIndex(stop => stop >= time)
  if (upper < 1) return TOUR_LENGTH
  const lower = TOUR_STOPS[upper - 1]
  return SPLASH_DISTANCE + CUE_DISTANCE * (upper - 1 + (time - lower) / (TOUR_STOPS[upper] - lower))
}

const chapterEnd = (k: number) => (k < LAST ? CHAPTERS[k + 1].start : CLIP_END)

/**
 * How each chapter's lines come and go, in px of scroll. One at a time: the left line has the
 * first half of the chapter's scroll and the right line the second. Each rises RISE px into
 * place and fades in over its half's first ENTER px, holds, and rises on out and fades over its
 * half's last EXIT px (on short chapters, over at most EDGE_SHARE of the half each), so the
 * left line has gone before the right one comes, and the right before the next chapter's left.
 */
const CAPTION = { RISE: 56, ENTER: 160, EXIT: 140, EDGE_SHARE: 0.3 }

const easeOut = (t: number) => 1 - (1 - t) ** 3
const easeIn = (t: number) => t ** 3
type Phase = { in: number; out: number }
const visibility = (p: Phase) => p.in * (1 - p.out)
// Below its place on the way in, above it on the way out.
const offset = (p: Phase) => (1 - p.in - p.out) * CAPTION.RISE

/**
 * The lines either side of the phone for the chapter playing (CHAPTERS' `left` and `right`),
 * moved by the scroll like the clip, so they run backwards on scrolling back. Beside the phone
 * on wide screens; above and below it on narrow ones, where the phone fills the width.
 */
export function ChapterCaptions({ first, scrollY }: { first: number; scrollY: MotionValue<number> }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {CHAPTERS.map((c, k) => (
        <ChapterCaption key={c.label} index={k} first={first} scrollY={scrollY} />
      ))}
    </div>
  )
}

function ChapterCaption({ index, first, scrollY }: { index: number; first: number; scrollY: MotionValue<number> }) {
  const { left, right } = CHAPTERS[index]
  // The chapter's stretch of the page's scroll.
  const from = first + tourOffset(CHAPTERS[index].start)
  const length = first + tourOffset(chapterEnd(index)) - from
  const half = length / 2
  const enter = Math.min(CAPTION.ENTER, half * CAPTION.EDGE_SHARE)
  const exit = Math.min(CAPTION.EXIT, half * CAPTION.EDGE_SHARE)
  /** How far in (0 → 1) and back out (0 → 1) a line is: the left (0) in the first half, the right (1) in the second. */
  const phase = (side: 0 | 1): Phase => {
    const d = scrollY.get() - from
    const inAt = side * half
    const outAt = inAt + half - exit
    return { in: easeOut(clamp((d - inAt) / enter, 0, 1)), out: easeIn(clamp((d - outAt) / exit, 0, 1)) }
  }
  const leftOpacity = useTransform(() => visibility(phase(0)))
  const leftY = useTransform(() => offset(phase(0)))
  const rightOpacity = useTransform(() => visibility(phase(1)))
  const rightY = useTransform(() => offset(phase(1)))
  return (
    <>
      <div className="absolute inset-x-6 top-16 text-center sm:top-20 lg:inset-x-auto lg:top-1/2 lg:left-[6%] lg:w-[28%] lg:-translate-y-1/2 lg:text-left">
        <motion.p
          className="text-2xl leading-tight font-bold tracking-[-0.04em] text-balance text-[#3f3f42] sm:text-3xl lg:text-5xl"
          style={{ opacity: leftOpacity, y: leftY }}
        >
          {left}
        </motion.p>
      </div>
      <div className="absolute inset-x-6 bottom-24 text-center sm:bottom-28 lg:inset-x-auto lg:top-1/2 lg:right-[6%] lg:bottom-auto lg:w-[24%] lg:-translate-y-1/2 lg:text-left">
        <motion.p
          // Below the phone on narrow screens it sits over the hand: a frosted pill keeps it legible.
          className="inline-block rounded-2xl bg-background/85 px-4 py-2 text-base leading-snug font-medium tracking-[-0.01em] text-balance text-[#3f3f42] shadow-sm ring-1 ring-foreground/5 backdrop-blur-md sm:text-lg lg:block lg:rounded-none lg:bg-transparent lg:p-0 lg:text-3xl lg:text-muted-foreground lg:shadow-none lg:ring-0 lg:backdrop-blur-none"
          style={{ opacity: rightOpacity, y: rightY }}
        >
          {right}
        </motion.p>
      </div>
    </>
  )
}
