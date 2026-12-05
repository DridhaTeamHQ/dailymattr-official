"use client"

import { useEffect, useState } from "react"
import { motion, useMotionValueEvent, useTransform, type MotionValue } from "motion/react"
import { useLenis } from "lenis/react"

/**
 * The phone tour's chapters, and where each starts in the hero clip (v3), in seconds: a few
 * frames before the tap that opens it. Home starts where the scrolled opening ends: the phone
 * rising into the hand and turning upright, which only comes to rest at 2 s (measured frame to
 * frame with ffmpeg). Re-time these if the clip changes. `left` and `right` are the lines shown
 * either side of the phone while the chapter plays (see ChapterCaptions).
 */
export const CHAPTERS = [
  { label: "Home", start: 2, left: "Scroll. Roll. Streak.", right: "Keep your daily habit going." },
  { label: "Pix", start: 13.4, left: "100 daily handpicked stories.", right: "Clear, brief, and simple." },
  { label: "Nia", start: 20.7, left: "Dive in with AI. Meet NIA.", right: "Bring context to the conversation." },
  { label: "Qix", start: 30.9, left: "No wait. Just watch.", right: "Short explainers and episodes." },
  { label: "Trax", start: 45.4, left: "Be all ears.", right: "Audio stories and explainers on the go." },
] as const
/** Where the tour ends: the clip's last frame (51.68 s, less ScrubVideo's margin). */
export const CLIP_END = 51.62
const LAST = CHAPTERS.length - 1
const TOUR_START = CHAPTERS[0].start

/**
 * How much the picture changes in each half second of the tour, from TOUR_START on: the mean
 * difference between successive frames (ffmpeg: fps=30, scale=480, tblend difference,
 * signalstats YAVG), so ~0.03 is the phone holding still on a screen and 1–2 is a swipe or a
 * screen change. Re-measure if the clip changes.
 */
const MOTION = [
  0.15, 0.07, 0.04, 0.73, 0.04, 0.04, 0.04, 0.03, 0.03, 0.12, 0.05, 0.74, 0.41, 0.03, 0.03, 0.91, 0.35, 0.02, 0.03,
  0.95, 0.65, 0.09, 0.03, 0.03, 0.48, 0.02, 0.99, 0.19, 0.03, 2.01, 0.07, 2.0, 0.32, 1.85, 0.69, 1.43, 1.2, 0.03, 0.47,
  0.16, 0.02, 0.04, 0.02, 0.02, 0.07, 0.04, 0.02, 0.02, 0.53, 0.46, 0.02, 0.02, 0.06, 0.41, 0.03, 0.02, 0.36, 0.86,
  0.03, 0.39, 0.03, 1.56, 0.57, 2.36, 1.63, 0.51, 0.03, 0.43, 1.04, 0.19, 0.1, 0.14, 0.22, 0.25, 1.02, 0.38, 1.36, 0.11,
  0.45, 1.45, 0.45, 0.48, 0.58, 0.55, 0.55, 1.26, 0.37, 0.14, 0.21, 0.76, 1.84, 0.41, 0.89, 1.73, 0.24, 0.03, 1.44,
  0.02, 0.02, 0.02,
]
const BIN = 0.5 // seconds per MOTION entry

/**
 * The scroll each moment of the tour gets: px per second of the clip, for a moment that moves
 * this much (MOTION, smoothed over a second either way so the pace never changes abruptly).
 * A still screen still gets STILL × PX_PER_SECOND, so it shows for a moment before the next
 * thing happens; a screen change gets several times that, so a wheel notch (65 px, see
 * smooth-scroll.tsx) moves it on by a fraction of a second, the way Apple's product pages
 * scrub their videos.
 */
const STILL = 0.25
const PX_PER_SECOND = 110

const smoothed = MOTION.map((_, i) => {
  let sum = 0
  let weights = 0
  for (let d = -2; d <= 2; d++) {
    const m = MOTION[i + d]
    if (m === undefined) continue
    const w = 3 - Math.abs(d)
    sum += m * w
    weights += w
  }
  return sum / weights
})
/** Each bin of the clip: where it starts in the clip (s) and on the tour's scroll (px). */
const BINS = (() => {
  const bins: { time: number; seconds: number; px: number; at: number }[] = []
  let at = 0
  for (let i = 0; TOUR_START + i * BIN < CLIP_END; i++) {
    const time = TOUR_START + i * BIN
    const seconds = Math.min(BIN, CLIP_END - time)
    const px = seconds * PX_PER_SECOND * (STILL + (smoothed[i] ?? STILL))
    bins.push({ time, seconds, px, at })
    at += px
  }
  return bins
})()
/** The tour's scroll length (px): the page pins the stage this far. */
export const TOUR_LENGTH = Math.round(BINS.reduce((sum, b) => sum + b.px, 0))

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

/** The clip's time (s) at a scroll distance (px) into the tour. */
export function tourTime(px: number) {
  const d = clamp(px, 0, TOUR_LENGTH)
  let k = BINS.length - 1
  while (k > 0 && BINS[k].at > d) k--
  const b = BINS[k]
  return Math.min(b.time + (b.px ? ((d - b.at) / b.px) * b.seconds : 0), CLIP_END)
}

/** The scroll distance (px) into the tour that shows a time of the clip (the inverse). */
function tourOffset(time: number) {
  const t = clamp(time, TOUR_START, CLIP_END)
  const b = BINS[clamp(Math.floor((t - TOUR_START) / BIN), 0, BINS.length - 1)]
  return b.at + ((t - b.time) / b.seconds) * b.px
}

const chapterEnd = (k: number) => (k < LAST ? CHAPTERS[k + 1].start : CLIP_END)
const chapterAt = (time: number) => {
  let k = LAST
  while (k > 0 && time < CHAPTERS[k].start - 0.01) k--
  return k
}

// Within this many px of the tour's start, it has begun: the grow's last pixels barely move
// the card, and a smooth scroll creeps through them for a second.
const EDGE = 8

/**
 * The hero's phone tour, scrubbed by the page's scroll the way the grow is: once the card has
 * grown to fill the screen (the scroll reaches `first`), the stage pins and every pixel of
 * scroll moves the clip on by a little (see tourTime), until it ends TOUR_LENGTH further down
 * and the page scrolls on. It never plays by itself: scrolling stops, it stops; scrolling back
 * runs it backwards. `time` is the clip's time at the current scroll, during the tour.
 */
export function useChapterTour({
  first,
  scrollY,
  time,
}: {
  /** Scroll (px) at which the tour starts, on the first chapter's first frame. */
  first: number
  scrollY: MotionValue<number>
  time: MotionValue<number>
}) {
  const lenis = useLenis()
  /** The tour is on: the card is full screen, or past it. */
  const [active, setActive] = useState(false)
  const [chapter, setChapter] = useState(0)

  useMotionValueEvent(scrollY, "change", (y) => setActive(y >= first - EDGE))
  useMotionValueEvent(time, "change", (t) => setChapter(chapterAt(t)))
  // Where the page already is (a reload halfway down), and again whenever the tour moves.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setActive(scrollY.get() >= first - EDGE)
      setChapter(chapterAt(time.get()))
    })
    return () => cancelAnimationFrame(frame)
  }, [first, scrollY, time])

  /** Scrolls to chapter k's start (the bar), playing through the frames between. */
  const select = (k: number) => {
    const y = Math.ceil(first + tourOffset(CHAPTERS[k].start)) + 1
    const distance = Math.abs(y - window.scrollY)
    if (lenis) lenis.scrollTo(y, { duration: clamp(distance / 2500, 0.6, 1.8), force: true })
    else window.scrollTo({ top: y, behavior: "smooth" })
  }

  return { active, chapter, select }
}

/**
 * The tour's chapters, across the top of the stage while it plays. The one playing is marked
 * and the line under each fills as it plays; picking one scrolls there.
 */
export function ChapterBar({
  visible,
  chapter,
  time,
  onSelect,
}: {
  visible: boolean
  chapter: number
  time: MotionValue<number>
  onSelect: (k: number) => void
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-4 sm:top-4">
      {/* The fade sits on the blurred box itself: an ancestor's opacity would switch its
          backdrop blur off until the fade finished. */}
      <motion.nav
        aria-label="App tour"
        // Hidden buttons stay out of the tab order and the accessibility tree.
        inert={!visible}
        className="flex gap-0.5 rounded-full bg-background/80 p-1 shadow-lg ring-1 ring-foreground/10 backdrop-blur-md data-[visible=true]:pointer-events-auto"
        data-visible={visible}
        initial={false}
        animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: -16 }}
        transition={{ duration: visible ? 0.6 : 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        {CHAPTERS.map((c, k) => (
          <ChapterButton key={c.label} index={k} current={k === chapter} time={time} onSelect={onSelect} />
        ))}
      </motion.nav>
    </div>
  )
}

function ChapterButton({
  index,
  current,
  time,
  onSelect,
}: {
  index: number
  current: boolean
  time: MotionValue<number>
  onSelect: (k: number) => void
}) {
  const { label, start } = CHAPTERS[index]
  const end = chapterEnd(index)
  const fill = useTransform(() => clamp((time.get() - start) / (end - start), 0, 1))
  return (
    <button
      type="button"
      onClick={() => onSelect(index)}
      aria-current={current ? "step" : undefined}
      className="flex flex-col items-stretch gap-1 rounded-full px-3 pt-1.5 pb-2 text-xs leading-4 font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=step]:bg-foreground/5 aria-[current=step]:text-foreground sm:px-4 sm:text-sm sm:leading-5"
    >
      {label}
      <span className="h-0.5 overflow-hidden rounded-full bg-foreground/10">
        <motion.span className="block h-full origin-left bg-primary" style={{ scaleX: fill }} />
      </span>
    </button>
  )
}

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
