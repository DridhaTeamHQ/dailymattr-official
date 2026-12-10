"use client"

import { useLayoutEffect, useState } from "react"
import { motion, transform, useMotionValueEvent, useTransform, type MotionValue, type Variants } from "motion/react"
import { cn } from "@/lib/utils"
import { TOUR_SCROLL_ANCHORS, TOUR_STOPS, TURN_FIRST_FRAME } from "@/lib/hero-tour.mjs"
export { TOUR_STOPS }

/**
 * The phone tour's chapters, and where each starts in the 30-second clip, in seconds: a few
 * frames before the tap that opens it. Home starts where the scrolled opening ends: the phone
 * rising into the hand and turning upright, which only comes to rest at 2 s (measured frame to
 * frame with ffmpeg). Re-time these if the clip changes. `left` and `right` are the lines shown
 * either side of the phone while the chapter plays (see ChapterCaptions). `mark` is the part of
 * the left line picked out in dailymattr blue, or in NIA's gradient where `nia` is set.
 */
export const CHAPTERS = [
  { label: "Home", start: 2, left: "Scroll. Roll. Streak.", mark: "Streak.", right: "Keep your daily habit going." },
  { label: "Pix", start: 8.9, left: "100 daily handpicked stories.", mark: "100", right: "Clear, brief, and simple." },
  {
    label: "Nia",
    start: 13.45,
    left: "Meet NIA. Dive in with AI.",
    mark: "Meet NIA.",
    nia: true,
    right: "Bring context to the conversation.",
  },
  {
    label: "Qix",
    start: 21.65,
    left: "No wait. Just watch.",
    mark: "watch.",
    twoLine: true,
    right: "Short explainers and episodes.",
  },
  {
    label: "Trax",
    start: 25.94,
    left: "Be all ears.",
    mark: "all ears.",
    right: "Audio stories and explainers on the go.",
  },
] as const
/** Where the tour ends, leaving a small margin before the clip's end. */
export const CLIP_END = TOUR_STOPS[TOUR_STOPS.length - 1]
const LAST = CHAPTERS.length - 1
const TOUR_START = CHAPTERS[0].start

export const HOME_Y = 144
export const CUE_DISTANCE = 88
const SPLASH_DISTANCE = 48
export const REVEAL_DISTANCE = HOME_Y - SPLASH_DISTANCE
// Frame 199 of the master matches the upright blue phone in the first scroll reference.
export const OPENING_STOP = 199 / 60
export const OPENING_Y = 128
// Scroll 2 passes the initial dashboard and settles when its counters finish.
export const SECOND_SCROLL_STOP = TOUR_STOPS[1]
export const SECOND_SCROLL_Y = HOME_Y + CUE_DISTANCE
export const START = TURN_FIRST_FRAME / 60

// Insert intermediate stops on whole scroll pixels. All the established screen
// and caption positions keep their places, and each new stop selects an exact frame.
const anchorOffsets = TOUR_SCROLL_ANCHORS.map((_, i) => SPLASH_DISTANCE + i * CUE_DISTANCE)
const offsetAtTime = transform(TOUR_SCROLL_ANCHORS, anchorOffsets)
const offsets = [0, OPENING_Y - REVEAL_DISTANCE, ...TOUR_STOPS.map(time => Math.round(offsetAtTime(time)))]
const times = [TOUR_START, OPENING_STOP, ...TOUR_STOPS]
export const tourTime = transform(offsets, times)
export const tourOffset = transform(times, offsets)

export const TOUR_LENGTH = offsets[offsets.length - 1]
export const LAST_CUE_Y = REVEAL_DISTANCE + TOUR_LENGTH
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

export function timeAtY(y: number) {
  if (y < REVEAL_DISTANCE) return START + (TOUR_START - START) * clamp(y / REVEAL_DISTANCE, 0, 1)
  return tourTime(y - REVEAL_DISTANCE)
}

export function yAtTime(time: number) {
  if (time < TOUR_START) return REVEAL_DISTANCE * clamp((time - START) / (TOUR_START - START), 0, 1)
  return REVEAL_DISTANCE + tourOffset(time)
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
 * Where the captions go, in px within the stage (the pinned, full-screen video): `side` puts
 * them beside the phone (wide and landscape screens); otherwise they go in the gaps above and
 * below it, worked out from where the phone actually rests on this screen.
 */
export type CaptionLayout = {
  side: boolean
  /** The stage's height. */
  height: number
  /** The resting phone's top and bottom edges. */
  phoneTop: number
  phoneBottom: number
}

// The download bar at the bottom of the screen (FloatingActions): the lower line has to sit
// between it and the phone. Measured, since its size follows the rem scale.
function useActionsTop(height: number) {
  const [top, setTop] = useState(height)
  useLayoutEffect(() => {
    const bar = document.querySelector<HTMLElement>("[data-hero-actions]")
    if (!bar) return setTop(height)
    const measure = () => setTop(height - bar.offsetHeight - parseFloat(getComputedStyle(bar).bottom || "0"))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [height])
  return top
}

/** Least room (px) the lower line needs between the phone and the download bar. */
const BOTTOM_ROOM = 52

/**
 * The lines either side of the phone for the chapter playing (CHAPTERS' `left` and `right`),
 * moved by the scroll like the clip, so they run backwards on scrolling back. Beside the phone
 * on wide screens; above and below it on narrow ones, each centred in the gap between the phone
 * and the navbar or the download bar. Where there is no room below the phone (short phones),
 * the lower line takes the upper one's place: the two never show at once.
 */
export function ChapterCaptions({
  first,
  scrollY,
  layout,
}: {
  first: number
  scrollY: MotionValue<number>
  layout: CaptionLayout
}) {
  const actionsTop = useActionsTop(layout.height)
  const above = { top: 0, height: Math.max(0, layout.phoneTop) }
  const belowRoom = actionsTop - layout.phoneBottom
  const below = belowRoom >= BOTTOM_ROOM ? { top: layout.phoneBottom, height: belowRoom } : null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {CHAPTERS.map((c, k) => (
        <ChapterCaption
          key={c.label}
          index={k}
          first={first}
          scrollY={scrollY}
          side={layout.side}
          above={above}
          below={below}
        />
      ))}
    </div>
  )
}

type Slot = { top: number; height: number }

function ChapterCaption({
  index,
  first,
  scrollY,
  side,
  above,
  below,
}: {
  index: number
  first: number
  scrollY: MotionValue<number>
  side: boolean
  above: Slot
  below: Slot | null
}) {
  const chapter: (typeof CHAPTERS)[number] = CHAPTERS[index]
  const { right } = chapter
  const isNia = "nia" in chapter && chapter.nia
  const isTwoLine = "twoLine" in chapter && chapter.twoLine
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
  // "Meet NIA." is hidden until its chapter is reached, then pops in as a timed animation (not tied to
  // the scroll's pace); the star follows once it has landed. The rest of the line moves with the scroll.
  const niaReached = () => {
    const p = phase(0)
    return p.in > 0.05 && p.out < 1
  }
  const [niaShown, setNiaShown] = useState(() => isNia && niaReached())
  useMotionValueEvent(scrollY, "change", () => {
    if (isNia) setNiaShown(niaReached())
  })
  const leftStyle = { opacity: leftOpacity, y: leftY }
  const left = <Marked text={chapter.left} mark={chapter.mark} nia={isNia} twoLine={isTwoLine} popped={niaShown} />
  if (side) {
    return (
      <>
        <div className="absolute top-1/2 left-[6%] w-[28%] -translate-y-1/2 text-left">
          <motion.p
            className="text-2xl leading-tight font-bold tracking-[-0.04em] text-balance text-[#3f3f42] lg:text-5xl"
            style={leftStyle}
          >
            {left}
          </motion.p>
        </div>
        <div className="absolute top-1/2 right-[6%] w-[22%] -translate-y-1/2 text-left">
          <motion.p
            // The same size as the left line; lighter, as the second line.
            className="text-2xl leading-tight font-semibold tracking-[-0.04em] text-balance text-muted-foreground lg:text-5xl"
            style={{ opacity: rightOpacity, y: rightY }}
          >
            {right}
          </motion.p>
        </div>
      </>
    )
  }

  // Above the phone the line sits on the white backdrop; below it, over the hand, a frosted pill
  // keeps it legible. Short gaps get a smaller size so two lines still fit.
  const slot = "absolute inset-x-5 flex items-center justify-center text-center"
  const size = above.height < 84 ? "text-xl" : "text-2xl sm:text-3xl"
  const heading = cn("leading-tight font-bold tracking-[-0.04em] text-balance text-[#3f3f42]", size)
  return (
    <>
      <div className={slot} style={above}>
        <motion.p className={heading} style={leftStyle}>
          {left}
        </motion.p>
      </div>
      <div className={slot} style={below ?? above}>
        <motion.p
          className={
            below
              ? cn(
                  "rounded-2xl bg-background/85 px-4 py-2 leading-tight font-semibold tracking-[-0.04em] text-balance text-[#3f3f42] shadow-sm ring-1 ring-foreground/5 backdrop-blur-md",
                  size,
                )
              : // In the top spot it stays the lighter, secondary line, as beside the phone on desktop.
                cn("leading-tight font-semibold tracking-[-0.04em] text-balance text-muted-foreground", size)
          }
          style={{ opacity: rightOpacity, y: rightY }}
        >
          {right}
        </motion.p>
      </div>
    </>
  )
}

/** NIA's brand gradient, as on the NIA title in the bento, About and the app preview tabs. */
const NIA_GRADIENT = "bg-[linear-gradient(246.16deg,#af75ff_3.11%,#4d90fd_93.93%)] bg-clip-text text-transparent"
/** The same gradient as a CSS value for the glow's box-shadow / background. */
const NIA_GLOW_FROM = "#4d90fd"
const NIA_GLOW_TO = "#af75ff"
const glow = (g: number) => `drop-shadow(0 0 ${6 + g * 10}px ${NIA_GLOW_FROM}) drop-shadow(0 0 ${g * 20}px ${NIA_GLOW_TO})`

/** "Meet NIA.": from nothing to a bounce past full size, settling at 1. Gone at once on the way back. */
const NIA_POP: Variants = {
  hidden: { scale: 0, opacity: 0, transition: { duration: 0.15 } },
  shown: {
    scale: 1,
    opacity: 1,
    transition: { scale: { type: "spring", bounce: 0.5, visualDuration: 0.45 }, opacity: { duration: 0.12 } },
  },
}
/** NIA's star: pops (0 → 1.5 → 1) once the line has landed, with a glow that flares and settles. */
const STAR_POP: Variants = {
  hidden: { scale: 0, filter: glow(0), transition: { duration: 0.1 } },
  shown: {
    scale: [0, 1.5, 1],
    filter: [glow(0), glow(1), glow(0.4)],
    transition: { delay: 0.85, duration: 0.5, times: [0, 0.55, 1], ease: "easeOut" },
  },
}

/**
 * The 4-pointed sparkle star used on NIA in the format-tabs bar, inlined so there is no image
 * import and it can take a gradient fill.
 */
function NiaStar({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      aria-hidden
      className={className}
      style={style}
      viewBox="0 0 7.023 7.023"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="nia-star-grad" x1="0" y1="0" x2="7" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="3.11%" stopColor="#4d90fd" />
          <stop offset="93.93%" stopColor="#af75ff" />
        </linearGradient>
      </defs>
      <path
        d="M3.405.089a.112.112 0 01.213 0l.502 2.727a.112.112 0 00.087.087l2.727.502a.112.112 0 010 .213l-2.727.502a.112.112 0 00-.087.087l-.502 2.727a.112.112 0 01-.213 0l-.502-2.727a.112.112 0 00-.087-.087L.089 3.618a.112.112 0 010-.213l2.727-.502a.112.112 0 00.087-.087L3.405.089z"
        fill="url(#nia-star-grad)"
      />
    </svg>
  )
}

/** A line with `mark` in it picked out: dailymattr blue, or NIA's gradient with a sparkle star. */
function Marked({
  text,
  mark,
  nia,
  twoLine,
  popped,
}: {
  text: string
  mark: string
  nia: boolean
  twoLine?: boolean
  /** NIA only: whether the line has popped in, which brings the star in after it. */
  popped?: boolean
}) {
  const at = text.indexOf(mark)
  if (at < 0) return text
  const before = text.slice(0, at)
  const after = text.slice(at + mark.length)
  // For twoLine chapters (not NIA), split the pre-mark text at the last ". " boundary.
  const splitAt = twoLine && !nia ? before.lastIndexOf(". ") : -1
  const beforeLine1 = splitAt >= 0 ? before.slice(0, splitAt + 1) : ""
  const beforeLine2 = splitAt >= 0 ? before.slice(splitAt + 2) : before
  return (
    <>
      {splitAt >= 0 && (
        <>
          {beforeLine1}
          <br />
        </>
      )}
      {beforeLine2}
      {/* box-decoration-clone: a gradient that wraps onto a second line starts afresh there. */}
      {nia ? (
        <motion.span
          className={cn("relative inline-block origin-center", NIA_GRADIENT)}
          initial={false}
          animate={popped ? "shown" : "hidden"}
          variants={NIA_POP}
        >
          {mark}
          <motion.span
            className="absolute -top-[0.15em] -right-[0.6em] block size-[0.5em] origin-center"
            initial={false}
            animate={popped ? "shown" : "hidden"}
            variants={STAR_POP}
          >
            <NiaStar className="size-full" />
          </motion.span>
        </motion.span>
      ) : (
        <span className="relative text-brand-blue">{mark}</span>
      )}
      {nia && <br />}
      {after.trimStart()}
    </>
  )
}
