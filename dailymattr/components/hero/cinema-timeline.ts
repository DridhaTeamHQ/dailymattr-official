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
