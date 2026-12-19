import { CINEMA_CROP, CINEMA_FIRST_FRAME, CINEMA_FPS, CINEMA_FRAME_COUNT } from "@/lib/hero-cinema.mjs"
import { CINEMA_REPEATS } from "@/lib/hero-cinema-repeats.mjs"

import { firstFrame, lastFrame, MOVES, moveFrame, movePoint, type Move, type MovePoint } from "./cinema-moves"
import { CHAPTERS } from "./hero-chapters"

/**
 * The home hero's choreography as pure functions of the scroll. It opens as the site always
 * has: the headline centred in the first screen, the top of the phone just peeking over its
 * bottom edge. Scrolling raises the phone into the hand, turning it to face the camera and
 * growing it to full size in the centre of the screen, while the headline scrolls away and
 * fades as the phone closes in. The dailymattr splash plays on its screen as it settles, then
 * the app tour is scrubbed by the scroll, its chapter captions typed in and swapped as it goes
 * (the pacing of Apple's product heroes, like the Mac mini page's).
 *
 * Every value below is a function of one number, the scroll's progress through the hero in
 * stage heights (`p`), so the same position always produces the same picture: scrolling faster
 * plays it faster, stopping freezes it, scrolling back reverses it. Nothing runs on a clock.
 */

// ---------------------------------------------------------------------------------------------
// The source frames

const { width: CROP_W, height: CROP_H, y: CROP_Y } = CINEMA_CROP

/** The phone's height once upright in the hand, in source pixels. */
export const PHONE_HEIGHT = 693
/** The upright phone's top in the crop. */
const REST_TOP = 11

/**
 * The phone's top edge in master rows for frames 31…120, as it rises into the hand (measured
 * frame by frame on the master; the same table as phone-turn.tsx). After that it rests at 163.
 */
const TURN_TOP = [
  586, 551, 520, 492, 466, 442, 420, 401, 382, 365, 349, 334, 320, 307, 295,
  284, 273, 264, 254, 246, 238, 231, 224, 218, 212, 206, 201, 197, 192, 188,
  184, 181, 178, 175, 173, 170, 168, 166, 164, 163, 162, 161, 160, 160, 159,
  159, 159, 159, 159, 159, 160, 160, 160, 160, 160, 160, 160, 160, 161, 161,
  161, 161, 161, 161, 161, 161, 161, 161, 161, 161, 162, 162, 162, 162, 162,
  162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 163, 163,
]

/**
 * The phone's horizontal centre in the crop at a few frames of the turn (measured across its
 * upper edge): it drifts right by about 30 px as it turns to face the camera.
 */
const CENTER_KNOTS: [frame: number, x: number][] = [
  [31, 252], [45, 251.5], [60, 257], [75, 263], [90, 268.5], [105, 273], [120, 277.5], [140, 280], [160, 282],
]

/** Where the phone's top is in the crop on a given frame (0-based index into the frames). */
export function phoneTopInCrop(index: number) {
  const k = index // frame CINEMA_FIRST_FRAME + index
  return (k < TURN_TOP.length ? TURN_TOP[k] : REST_TOP + CROP_Y) - CROP_Y
}

/** Where the phone's centre is in the crop on a given frame. */
export function phoneCenterInCrop(index: number) {
  const frame = CINEMA_FIRST_FRAME + index
  const last = CENTER_KNOTS[CENTER_KNOTS.length - 1]
  if (frame >= last[0]) return last[1]
  for (let i = 1; i < CENTER_KNOTS.length; i++) {
    const [f1, x1] = CENTER_KNOTS[i]
    if (frame <= f1) {
      const [f0, x0] = CENTER_KNOTS[i - 1]
      return x0 + ((x1 - x0) * (frame - f0)) / (f1 - f0)
    }
  }
  return last[1]
}

const indexAtTime = (t: number) => Math.round(t * CINEMA_FPS) - CINEMA_FIRST_FRAME
/** The film's time at a frame (0-based index into the frames). */
const timeOfIndex = (index: number) => (index + CINEMA_FIRST_FRAME) / CINEMA_FPS
const LAST_INDEX = CINEMA_FRAME_COUNT - 1

// ---------------------------------------------------------------------------------------------
// Easing and ranges

export const clamp01 = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 → 1 across [from, to]. */
export const range = (p: number, from: number, to: number) => clamp01((p - from) / (to - from))
export const easeOut = (t: number) => 1 - (1 - t) ** 3
export const easeIn = (t: number) => t ** 3
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
/** Past 1 and back, like a spring settling: for a pop-in. */
export const backOut = (t: number, overshoot = 1.7) => 1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2

// ---------------------------------------------------------------------------------------------
// Scenes, in stage heights of scroll from where the stage pins under the navbar

/**
 * The opening: the phone rises from below the first screen into the hand, turns to face the
 * camera and grows into the centre, quickly at first and settling as it arrives, while the
 * splash plays on its screen; it ends on the Home dashboard, where the tour begins.
 */
export const RISE = { from: 0, to: 1 }
/** The headline fades out as the rising phone closes in on it. */
const COPY_FADE = { from: 0.05, to: 0.28 }

/** The tour starts on the Home dashboard at 4 s. */
const TOUR_FIRST = indexAtTime(4)

/** The tour: video seconds per stage height of scroll, slower where the screen is still. */
const SCROLL_PER_SECOND = 0.21
const SCROLL_PER_STILL_SECOND = 0.07
/**
 * Stretches of the clip where the app's screen holds still (measured on the master): they take
 * a third of the scroll, so no scroll is spent on a picture that isn't changing.
 */
const STILLS: [number, number][] = [
  [8.45, 8.78], [9.15, 9.8], [10.4, 11.15], [12.4, 13.28], [13.92, 14.35], [15, 15.9],
  [16.5, 17.65], [18.5, 19.6], [20.4, 21], [21.86, 22.05], [26.8, 27.42], [28.15, 29.23],
]
/**
 * Pauses (stage heights of scroll with the frame held) on each chapter's first full screen, so
 * its caption lands on a still picture, and at the end before the page moves on.
 */
const HOLDS: [time: number, length: number][] = [
  [4, 0.22], [9.65, 0.28], [14.1, 0.16], [22, 0.16], [26.1, 0.16], [29.28, 0.32],
  // Pix feed: each story stays up long enough to read (article text, Bitcoin card, podium)
  [10.6, 0.25], [timeOfIndex(685), 0.25], [12.5, 0.25],
]
/**
 * In the Pix feed the presenter and the article text play on a little more slowly than the
 * rest of the tour, so each can be taken in before the next swipe.
 */
const SLOW_SPANS: [from: number, to: number][] = [[9.8, timeOfIndex(573)], [11.15, timeOfIndex(651)]]
const SCROLL_PER_SLOW_SECOND = 0.45
/**
 * The screen changes (cinema-moves.ts) take their own scroll, eased in and out, in place of
 * the film's third of a second: from their first frame to their last.
 */
const MOVE_SPANS = MOVES.map((move) => ({
  move,
  from: timeOfIndex(firstFrame(move)),
  to: timeOfIndex(lastFrame(move)),
}))
const TOUR_START_TIME = 4
const TOUR_END_TIME = 29.28

/**
 * Knots of the tour's scroll → time map, from the end of the rise: piecewise linear, except
 * across a screen change, where the knot ending it names the move (see moveAt).
 */
const tourKnots = (() => {
  const marks = new Set<number>([TOUR_START_TIME, TOUR_END_TIME])
  for (const [a, b] of [...STILLS, ...SLOW_SPANS]) {
    marks.add(a)
    marks.add(b)
  }
  for (const [t] of HOLDS) marks.add(t)
  for (const { from, to } of MOVE_SPANS) {
    marks.add(from)
    marks.add(to)
  }
  // A screen change is one stretch of scroll: no other mark falls inside it.
  const inside = (t: number) => MOVE_SPANS.some(({ from, to }) => t > from + 1e-6 && t < to - 1e-6)
  const times = [...marks]
    .filter((t) => t >= TOUR_START_TIME && t <= TOUR_END_TIME && !inside(t))
    .sort((a, b) => a - b)
  const knots: { p: number; t: number; move?: Move }[] = []
  let p = RISE.to
  const hold = (t: number) => HOLDS.find(([at]) => Math.abs(at - t) < 1e-6)?.[1] ?? 0
  for (let i = 0; i < times.length; i++) {
    const t = times[i]
    let move: Move | undefined
    if (i > 0) {
      const previous = times[i - 1]
      move = MOVE_SPANS.find(({ from, to }) => Math.abs(from - previous) < 1e-6 && Math.abs(to - t) < 1e-6)?.move
      const within = ([a, b]: [number, number]) => previous >= a - 1e-6 && t <= b + 1e-6
      const rate = SLOW_SPANS.some(within)
        ? SCROLL_PER_SLOW_SECOND
        : STILLS.some(within)
          ? SCROLL_PER_STILL_SECOND
          : SCROLL_PER_SECOND
      p += move ? move.scroll : (t - previous) * rate
    }
    knots.push({ p, t, move })
    const pause = hold(t)
    if (pause) {
      p += pause
      knots.push({ p, t })
    }
  }
  return knots
})()

/** The hero's whole scroll, in stage heights, while the stage is pinned. */
export const HERO_SCROLL = tourKnots[tourKnots.length - 1].p

/** The knot a scroll position on the tour leads up to (1 … last). */
function knotAfter(p: number) {
  for (let i = 1; i < tourKnots.length; i++) if (p <= tourKnots[i].p) return i
  return tourKnots.length - 1
}

/** The screen change under way at a scroll position, and how far it has got; null between them. */
export function moveAt(p: number): MovePoint | null {
  if (p <= tourKnots[0].p || p >= HERO_SCROLL) return null
  const i = knotAfter(p)
  const b = tourKnots[i]
  if (!b.move) return null
  const a = tourKnots[i - 1]
  return movePoint(b.move, (p - a.p) / (b.p - a.p))
}

/** Where the tour is at a scroll position, in frames (0-based), between whole ones. */
function tourPosition(p: number) {
  const point = moveAt(p)
  if (point) return moveFrame(point)
  let t = TOUR_END_TIME
  if (p <= tourKnots[0].p) t = TOUR_START_TIME
  else if (p < HERO_SCROLL) {
    const i = knotAfter(p)
    const a = tourKnots[i - 1]
    const b = tourKnots[i]
    t = b.p === a.p ? b.t : mix(a.t, b.t, (p - a.p) / (b.p - a.p))
  }
  return t * CINEMA_FPS - CINEMA_FIRST_FRAME
}

/** The scroll position where the tour reaches a time (its first, for a held time). */
export function scrollAtTime(t: number) {
  if (t <= TOUR_START_TIME) return tourKnots[0].p
  for (let i = 1; i < tourKnots.length; i++) {
    const b = tourKnots[i]
    if (t <= b.t) {
      const a = tourKnots[i - 1]
      if (b.t === a.t) return a.p
      if (!b.move) return mix(a.p, b.p, (t - a.t) / (b.t - a.t))
      // Across a screen change the pacing is eased: find the point by halving.
      const target = t * CINEMA_FPS - CINEMA_FIRST_FRAME
      let low = a.p
      let high = b.p
      for (let n = 0; n < 40; n++) {
        const mid = (low + high) / 2
        if (moveFrame(movePoint(b.move, (mid - a.p) / (b.p - a.p))) < target) low = mid
        else high = mid
      }
      return high
    }
  }
  return HERO_SCROLL
}

/** Where the frames are at a scroll position, in frames (0-based), between whole ones. */
function framePosition(p: number) {
  if (p <= RISE.to) return mix(0, TOUR_FIRST, range(p, RISE.from, RISE.to))
  return Math.min(LAST_INDEX, tourPosition(p))
}

/** For each frame, the first frame showing the same picture (see CINEMA_REPEATS). */
const PICTURE_START = (() => {
  const start = new Uint16Array(CINEMA_FRAME_COUNT)
  for (let i = 0; i < start.length; i++) start[i] = i
  for (let k = 0; k < CINEMA_REPEATS.length; k += 2) {
    start.fill(CINEMA_REPEATS[k] - 1, CINEMA_REPEATS[k], CINEMA_REPEATS[k + 1] + 1)
  }
  return start
})()

/**
 * The one frame to paint at a scroll position: the frame nearest the timeline's position there.
 * Frames are never blended: two pictures drawn over each other show both, text and panels doubled.
 * Where the master holds a picture for several frames (its stills, and its 30 fps stretches, where
 * every frame is doubled), the first frame of the run stands for all of it: the encoder redraws a
 * held picture slightly differently at each keyframe, which would flicker on a still screen.
 */
export function frameAt(p: number) {
  const point = moveAt(p)
  if (point) {
    // During a screen change, the nearer of the two frames it is being drawn between.
    const { move, k, lambda } = point
    return PICTURE_START[move.keys[lambda < 0.5 ? k : k + 1][0]]
  }
  return PICTURE_START[Math.min(LAST_INDEX, Math.round(framePosition(p)))]
}

/** The frame that stands for a frame's picture (see frameAt): the one to decode and draw. */
export const pictureOf = (index: number) => PICTURE_START[Math.max(0, Math.min(LAST_INDEX, index))]

// ---------------------------------------------------------------------------------------------
// Where the phone goes

/** The phone's place on the stage: its height, its top edge and its centre line, in CSS px. */
export type Pose = { height: number; top: number; center: number }

export type Layout = {
  width: number
  height: number
  /** Captions beside the phone (wide and landscape screens) rather than above it. */
  side: boolean
  /** Below the first screen, its top just showing. */
  start: Pose
  /** Upright in the centre for the tour. */
  tour: Pose
}

/** How far past the stage's bottom the frame's own bottom edge (a cut through the hand) is kept. */
const BLEED = 2
/** How much of the phone's top shows over the bottom of the first screen before any scroll (px). */
export const PEEK = 10
/** The phone's size as it starts to rise, as a share of its size for the tour. */
export const START_SCALE = 0.6
/** The tour phone's height and top as shares of the stage height, with the captions beside it. */
export const TOUR_SIDE_HEIGHT = 0.74
const TOUR_SIDE_TOP = 0.094
/** On narrow portrait screens the captions sit above the phone, so it is smaller and lower. */
export const TOUR_HEIGHT = 0.68
/** …and never taller than this many times the stage's width. */
export const TOUR_MAX_WIDTH = 1.05

/**
 * The two poses for a stage of this size. `firstScreen` is how much of the stage shows on the
 * first screen, before any scroll (px): the phone starts with its top PEEK px above that edge.
 * (The first paint's CSS mirrors this: see START_STYLE in hero-cinema.tsx.)
 */
export function layoutFor(width: number, height: number, firstScreen: number): Layout {
  const H = height
  const side = width >= 1024 || width > height
  // The frame's bottom edge has to stay below the stage: top + (CROP_H − REST_TOP) · scale ≥ H.
  const below = (CROP_H - REST_TOP) / PHONE_HEIGHT
  const tourHeight = Math.min((side ? TOUR_SIDE_HEIGHT : TOUR_HEIGHT) * H, TOUR_MAX_WIDTH * width)
  const lowest = H + BLEED - tourHeight * below
  const tourTop = Math.max(side ? TOUR_SIDE_TOP * H : (H - tourHeight) / 2, lowest)
  const center = width / 2
  return {
    width,
    height,
    side,
    start: { height: START_SCALE * tourHeight, top: firstScreen - PEEK, center },
    tour: { height: tourHeight, top: tourTop, center },
  }
}

const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  height: mix(a.height, b.height, t),
  top: mix(a.top, b.top, t),
  center: mix(a.center, b.center, t),
})

/** The phone's pose at a scroll position: rising fast at first, settling into the tour pose. */
export function poseAt(p: number, layout: Layout): Pose {
  return mixPose(layout.start, layout.tour, easeOut(range(p, RISE.from, RISE.to)))
}

/**
 * Where to draw the crop for a pose, given the frame actually being drawn (which may trail the
 * one asked for while it decodes): the phone's own top and centre on that frame land on the
 * pose's, so the phone holds its place even when the picture is a frame or two behind.
 */
export function cropRect(pose: Pose, index: number) {
  const scale = pose.height / PHONE_HEIGHT
  return {
    x: pose.center - phoneCenterInCrop(index) * scale,
    y: pose.top - phoneTopInCrop(index) * scale,
    width: CROP_W * scale,
    height: CROP_H * scale,
  }
}

// ---------------------------------------------------------------------------------------------
// The headline

/** The gap (px) the headline keeps above the rising phone: if the phone catches it, it pushes. */
const COPY_GAP = 16
/** Over how many px of being pushed the headline fades out, if the phone catches it. */
const COPY_PUSH_FADE = 72

/**
 * The headline at `p`: carried up with the page (it scrolls away 1:1, as it would unpinned),
 * pushed further if the phone would otherwise reach it, and faded out as the phone closes in.
 * `bottom` is its lower edge before any scroll and `phoneTop` the phone's top now (stage px).
 */
export function copyAt(p: number, H: number, bottom: number, phoneTop: number) {
  const lift = p * H
  const push = Math.max(0, bottom - lift + COPY_GAP - phoneTop)
  const fade = easeInOut(range(p, COPY_FADE.from, COPY_FADE.to))
  return { y: -(lift + push), opacity: (1 - fade) * Math.max(0, 1 - push / COPY_PUSH_FADE) }
}

// ---------------------------------------------------------------------------------------------
// Chapter captions during the tour

/** A chapter's stretch of scroll. On the `last` one the right line stays up as the stage leaves. */
export type ChapterSpan = { from: number; to: number; last: boolean }

/**
 * Each chapter's stretch of scroll: from its start (Home: as the phone settles, the splash
 * still on its screen) to the next's, the last one's to the end of the tour.
 */
export const CHAPTER_SPANS: ChapterSpan[] = CHAPTERS.map((chapter, k) => ({
  from: k === 0 ? RISE.to - 0.18 : scrollAtTime(chapter.start),
  to: k < CHAPTERS.length - 1 ? scrollAtTime(CHAPTERS[k + 1].start) : HERO_SCROLL,
  last: k === CHAPTERS.length - 1,
}))

/**
 * How each chapter's lines come and go, as on the live site: one at a time, the left line in
 * the first half of the chapter's scroll and the right line in the second. Each rises RISE px
 * into place as it fades in over its half's first ENTER (stage heights of scroll), holds, then
 * rises on out as it fades over its half's last EXIT (on short chapters, at most EDGE_SHARE of
 * the half each), so the left line has gone before the right one comes, and the right before
 * the next chapter's left.
 */
const CAPTION = { RISE: 56, ENTER: 0.2, EXIT: 0.16, EDGE_SHARE: 0.3 }

/** How far a line is in (0 → 1) and back out (0 → 1). */
type Phase = { in: number; out: number }

const lineAt = ({ in: arrived, out }: Phase) => ({
  opacity: arrived * (1 - out),
  // Below its place on the way in, above it on the way out.
  y: (1 - arrived - out) * CAPTION.RISE,
})

/** How a chapter's caption stands at `p`: its left line, then its right line. */
export function captionAt(p: number, span: ChapterSpan) {
  const half = (span.to - span.from) / 2
  const enter = Math.min(CAPTION.ENTER, half * CAPTION.EDGE_SHARE)
  const exit = Math.min(CAPTION.EXIT, half * CAPTION.EDGE_SHARE)
  const phase = (start: number, stays: boolean): Phase => ({
    in: easeOut(range(p, start, start + enter)),
    out: stays ? 0 : easeIn(range(p, start + half - exit, start + half)),
  })
  return {
    visible: p >= span.from && (span.last || p <= span.to),
    left: lineAt(phase(span.from, false)),
    right: lineAt(phase(span.from + half, span.last)),
    /** NIA's mark pops in as its line rises in, then its star flares. */
    pop: range(p, span.from + 0.2 * enter, span.from + 0.8 * enter),
    star: range(p, span.from + 0.8 * enter, span.from + 1.3 * enter),
  }
}

// ---------------------------------------------------------------------------------------------
// The atmosphere behind the phone: its light, NIA's dark chapter, and the blue after it

/** The NIA chapter's stretch of scroll: the stage goes dark for it. */
const NIA_SPAN = CHAPTER_SPANS[CHAPTERS.findIndex((chapter) => "nia" in chapter && chapter.nia)]

/**
 * The light rises in with the phone: from the first scroll it fades in and comes up from below
 * the screen, arriving as the phone settles (the first screen, unscrolled, stays plain white).
 * While the phone is still rising its frames carry their white box (no matte yet), so the
 * light stays clear of it; once the matte applies it flows in behind the hand (CLEAR_OUT).
 */
const GLOW_IN = { from: 0.02, to: 0.4 }
/** How far below its place the light starts, in screen heights. */
const GLOW_LIFT = 0.9
/** Over this scroll the clearing around the phone's box closes (the matte is on from 0.77). */
export const CLEAR_OUT = { from: 0.78, to: 0.98 }
/**
 * NIA's dark blooms out from behind the phone as NIA arrives (white → pale blue → deep blue →
 * near-black, spreading to the edges; see glow.ts), filled just as its line rises in, and draws
 * back into the phone as its last line leaves. Long ranges, so the colour change is soft and
 * gradual, following the scroll both ways.
 */
const DARK_IN = { lead: 0.5, after: 0.06 }
const DARK_OUT = { before: 0.3, after: 0.12 }

export type Atmosphere = {
  /** 0 → 1: how much of the light shows. */
  glow: number
  /** 0 (white stage) → 1 (the dark NIA stage, in its icon's colours). */
  dark: number
  /**
   * 0 (white) → 1 (dailymattr blue): as NIA's dark lifts the stage comes back blue, not white,
   * and stays so to the end of the hero.
   */
  tint: number
  /** The light's phase: it drifts with the scroll, slowly. */
  phase: number
  /** How far below its place the light is (screen heights): it rises in with the phone. */
  lift: number
  /** 1 → 0: how much the light keeps clear of the phone's box (before the matte takes over). */
  clear: number
}

export function atmosphereAt(p: number): Atmosphere {
  const darkIn = easeInOut(range(p, NIA_SPAN.from - DARK_IN.lead, NIA_SPAN.from + DARK_IN.after))
  const darkOut = easeInOut(range(p, NIA_SPAN.to - DARK_OUT.before, NIA_SPAN.to + DARK_OUT.after))
  return {
    glow: easeInOut(range(p, GLOW_IN.from, GLOW_IN.to)),
    dark: darkIn * (1 - darkOut),
    // After NIA the stage returns to plain white (no light-blue stage).
    tint: 0,
    phase: p * 0.55,
    lift: GLOW_LIFT * (1 - easeOut(range(p, RISE.from, RISE.to))),
    clear: 1 - easeInOut(range(p, CLEAR_OUT.from, CLEAR_OUT.to)),
  }
}

// ---------------------------------------------------------------------------------------------
// The app row: once "dailymattr" is on the phone's screen, the film holds while NIA and Pix come
// in from the left and Qix and Trax from the right, fading in either side of the phone; their
// labels rise in as the captions do; then the row swipes up and away and the tour carries on.

/**
 * Where the row plays (stage heights of scroll): the film holds at `at` (the dailymattr splash on
 * the screen, the phone settled) for `length`, then everything before and after runs as before.
 */
export const ROW = { at: 0.8, length: 1.6 }

/**
 * The hero's whole pinned scroll: the rise, then the row, and no more. Once the row has swiped
 * away the stage lets go and the page carries on (the app tour after the splash is not shown;
 * its timings above are kept so it can come back).
 */
export const STAGE_SCROLL = ROW.at + ROW.length

/**
 * The film's own scroll position (what every scene above is timed on) for a scroll position on
 * the stage: the same before the row, held through it, and the row's length behind after it.
 */
export const filmP = (p: number) => Math.min(p, ROW.at)

/** The row's cards, left to right around the phone: −2, −1 to its left, 1, 2 to its right. */
export const ROW_CARDS = [
  { key: "nia", label: "NIA", slot: -2, src: "/images/hero-row/nia.png", alt: "Ask NIA: your personal news and infotainment assistant." },
  { key: "pix", label: "PIX", slot: -1, src: "/images/hero-row/pix.webp", alt: "100 Stories: one daily destination." },
  { key: "qix", label: "QIX", slot: 1, src: "/images/hero-row/qix.webp", alt: "Watch: two minutes, the whole story." },
  { key: "trax", label: "TRAX", slot: 2, src: "/images/hero-row/trax.webp", alt: "Listen: the world, in your ears." },
] as const

/** Figma 10807:8689…8869: each card 436 × 531, corners 26.8. */
export const ROW_CARD_ASPECT = 436 / 531
export const ROW_CARD_RADIUS = 26.8 / 436

/** The phone's width as a share of its height (its body, not the hand). */
const PHONE_ASPECT = 0.49

/** A card's resting box (stage px), and the side it comes in from (−1 left, 1 right). */
export type RowBox = { left: number; top: number; width: number; height: number; from: number; leads: boolean }

/** Room left above each card for its label (px). */
const LABEL_ROOM = 26

/**
 * On narrow portrait screens there is no room beside the phone: the four cards sit in two rows
 * above it (NIA, PIX; then QIX, TRAX) while the phone steps down and shrinks below them. This is
 * the grid's size and the phone's place under it.
 */
function narrowRow(layout: Layout) {
  const { width: W, height: H, tour } = layout
  const gap = 12
  const margin = Math.max(14, W * 0.04)
  const cardW = Math.min((W - 2 * margin - gap) / 2, ((0.6 * H - 2 * LABEL_ROOM - gap) / 2) * ROW_CARD_ASPECT)
  const cardH = cardW / ROW_CARD_ASPECT
  const gridTop = Math.max(10, H * 0.02) + LABEL_ROOM
  const gridBottom = gridTop + 2 * cardH + gap + LABEL_ROOM
  const top = gridBottom + 18
  // The frame's bottom (a cut through the hand) stays below the stage's.
  const below = (CROP_H - REST_TOP) / PHONE_HEIGHT
  const height = Math.max(Math.min(tour.height * 0.62, (H - top) / 0.72), (H + BLEED - top) / below)
  return { gap, cardW, cardH, gridTop, phone: { height, top, center: tour.center } as Pose }
}

/**
 * Where each card rests (stage px): a row centred on the phone's screen, the cards either side
 * of it with even gaps, as large as fits (at most the phone's height). On narrow screens the row
 * keeps its order and runs past the edges, the phone in the middle.
 */
export function rowLayout(layout: Layout): Record<string, RowBox> {
  const { width: W, tour } = layout
  if (!layout.side) {
    const { gap, cardW, cardH, gridTop } = narrowRow(layout)
    const boxes: Record<string, RowBox> = {}
    ROW_CARDS.forEach((card, k) => {
      const column = k % 2
      const line = Math.floor(k / 2)
      boxes[card.key] = {
        left: W / 2 + (column ? gap / 2 : -gap / 2 - cardW),
        top: gridTop + line * (cardH + gap + LABEL_ROOM),
        width: cardW,
        height: cardH,
        from: column ? 1 : -1,
        // The top row leaves first, so no card crosses another on the way up.
        leads: line === 0,
      }
    })
    return boxes
  }
  const phoneW = tour.height * PHONE_ASPECT
  const gap = Math.max(12, Math.min(28, W * 0.0125))
  const margin = Math.max(16, W * 0.04)
  // The hand reaches past the phone on both sides (most on the right, with the thumb): the inner
  // cards keep this far from the phone's edge, so the hand stays clear.
  const handClear = phoneW * 0.42
  const fitW = (W - phoneW - 2 * handClear - 2 * margin - 2 * gap) / 4
  const cardW = layout.side ? Math.max(Math.min(fitW, tour.height * 0.82 * ROW_CARD_ASPECT), 150) : W * 0.36
  const cardH = cardW / ROW_CARD_ASPECT
  const middle = tour.top + tour.height / 2
  const boxes: Record<string, RowBox> = {}
  for (const card of ROW_CARDS) {
    const side = Math.sign(card.slot)
    const inner = tour.center + side * (phoneW / 2 + handClear)
    const n = Math.abs(card.slot) - 1
    const near = inner + side * n * (cardW + gap)
    boxes[card.key] = {
      left: side > 0 ? near : near - cardW,
      top: middle - cardH / 2,
      width: cardW,
      height: cardH,
      from: side,
      leads: Math.abs(card.slot) === 2,
    }
  }
  return boxes
}

/**
 * The phone's pose while the row plays: on narrow screens it steps down and shrinks to make room
 * for the cards above it as they come in, and goes back as they leave; elsewhere it stays.
 */
export function rowPose(p: number, layout: Layout, pose: Pose): Pose {
  if (layout.side) return pose
  const t = (p - ROW.at) / ROW.length
  if (t <= 0 || t >= 1) return pose
  const away = easeInOut(range(t, 0, ROW_PACE.enter[1])) * (1 - easeInOut(range(t, ROW_PACE.leave[0], ROW_PACE.leave[1])))
  return away > 0 ? mixPose(pose, narrowRow(layout).phone, away) : pose
}

/** The row's pacing, as shares of its scroll. */
const ROW_PACE = {
  /** The cards nearest the phone start in; the outer ones follow by `stagger`. */
  enter: [0.02, 0.32],
  stagger: 0.08,
  /** How far out each card starts, as a share of the stage's width. */
  travel: 0.18,
  /** The labels rise in as the captions do (CAPTION.RISE), once their cards have landed. */
  label: [0.3, 0.44],
  /** Then the row swipes up and out, the outer cards leading by `stagger`. */
  leave: [0.7, 0.98],
}
const LABEL_RISE = 24

/** One card at a scroll position on the stage: how far in it is and where it is pushed. */
export function rowCardAt(p: number, slot: number, from: number, leads: boolean, H: number, W: number) {
  const t = (p - ROW.at) / ROW.length
  if (t <= 0 || t >= 1) return { visible: false, opacity: 0, x: 0, y: 0, label: { opacity: 0, y: 0 } }
  const outer = Math.abs(slot) === 2
  const delay = outer ? ROW_PACE.stagger : 0
  const arrive = easeOut(range(t, ROW_PACE.enter[0] + delay, ROW_PACE.enter[1] + delay))
  const leave = easeIn(range(t, ROW_PACE.leave[0] + (leads ? 0 : ROW_PACE.stagger), ROW_PACE.leave[1] - (leads ? ROW_PACE.stagger : 0)))
  const label = easeOut(range(t, ROW_PACE.label[0] + delay, ROW_PACE.label[1] + delay))
  const opacity = arrive * (1 - leave)
  return {
    visible: opacity > 0,
    opacity,
    // In from its own side, then up and away.
    x: from * (1 - arrive) * ROW_PACE.travel * W,
    y: -leave * 0.55 * H,
    label: { opacity: label * (1 - leave), y: (1 - label) * LABEL_RISE },
  }
}
