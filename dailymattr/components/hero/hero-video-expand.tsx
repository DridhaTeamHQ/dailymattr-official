"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { preload } from "react-dom"
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react"
import { useLenis } from "lenis/react"

import { useNavHeight } from "@/components/navbar/nav-height"
import { ScrubVideo } from "@/components/shared/scrub-video"
import type { VideoAsset } from "@/lib/videos"
import { SCRUB_IMAGE, tourMediaUrl } from "@/lib/hero-tour.mjs"

import { CHAPTERS, CLIP_END, ChapterCaptions, type CaptionLayout, HOME_Y, OPENING_STOP, OPENING_Y, REVEAL_DISTANCE, SECOND_SCROLL_STOP, SECOND_SCROLL_Y, START, TOUR_LENGTH, TOUR_STOPS, timeAtY, tourOffset, yAtTime } from "./hero-chapters"
import { HeroShowcase } from "./hero-showcase"
import { PhoneTurn, phoneTopAt } from "./phone-turn"
import { ChapterFrames } from "./chapter-frames"
import { useTourInput } from "./tour-input"
import { useScrubPreview } from "./scrub-preview"

// r = root font size / 16: the rem scale, which shrinks on laptops (see app/globals.css).
// d = devicePixelRatio: screen pixels per CSS pixel (1.5 on Windows at 150%).
type Size = { w: number; h: number; r: number; d: number }
type Box = { x: number; y: number; width: number; height: number }

// Mirrors the hero section's container: max-w-6xl with px-4 / sm:px-6 / lg:px-8 (at a 16px
// root; multiplied by the rem scale r).
const MAX_WIDTH = 1152
const sidePadding = (w: number) => (w >= 1024 ? 32 : w >= 640 ? 24 : 16)
const CARD_RATIO = 2 // the hero card is 2:1

/** The contained 2:1 card, at the top of the frame (growing) or the bottom (shrinking). */
function cardBox({ w, h, r }: Size, align: "top" | "bottom"): Box {
  const width = Math.min(w, MAX_WIDTH * r) - sidePadding(w) * r * 2
  const height = Math.min(width / CARD_RATIO, h)
  return { x: (w - width) / 2, y: align === "top" ? 0 : h - height, width, height }
}

/**
 * Edge to edge: the box fills the whole viewport whatever its aspect ratio, and the video's
 * object-cover crops the overflow. Fitting the video's own ratio instead left empty bands on
 * any screen that isn't exactly 16:9 (16:10 laptops, ultrawides, short browser windows).
 */
function fullBox({ w, h }: Size): Box {
  return { x: 0, y: 0, width: w, height: h }
}

/**
 * How far (px) the video reaches past its clipping box on every side, so the video's own
 * outermost pixel column (which the browser blends with the empty space beyond it) is never
 * on screen.
 */
const BLEED = 2

// The full-screen hold shows the video at exactly one video pixel per screen pixel whenever
// that still covers the screen, cropping at most this much more than a plain cover fit would.
// Any other scale resamples every frame, and even a 1% resample (e.g. a 1920px video on a
// 1265px-wide window at 150%) smears each fine line across two pixels: the phone's text and
// edges read as blurred.
const MAX_NATIVE_CROP = 0.15

/** Rounds a CSS length to the nearest whole screen pixel. */
const snap = (v: number, d: number) => Math.round(v * d) / d
/**
 * The box with every edge on a whole screen pixel. Mid-grow the box's edges land between
 * screen pixels, and on a 1.5x screen (Windows at 150%) Chrome then leaves a 1px gap down the
 * video's right edge: a thin dark line that follows the card as it grows. Each edge is
 * rounded on its own (not the size), so the right edge lands on a pixel too.
 */
const snapBox = ({ x, y, width, height }: Box, d: number): Box => {
  const left = snap(x, d)
  const top = snap(y, d)
  return { x: left, y: top, width: snap(x + width, d) - left, height: snap(y + height, d) - top }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)
// Ease in-out, so each stage starts and settles gently rather than at constant speed.
const ease = (t: number) => t * t * (3 - 2 * t)
const mixBox = (a: Box, b: Box, t: number): Box => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  width: mix(a.width, b.width, t),
  height: mix(a.height, b.height, t),
})

// The clip opens on 0.4 s of empty white, then the phone rises in fast;
// the scroll starts it at frame 31 (0.517 s), so the phone is already in frame on load. At that
// moment the phone's top edge sits at row 586 of 1080 (PHONE_TOP, a share of the frame's
// height); PEEK is how much of it shows above the bottom of the first screen on load.
// The grow scrubs it on to where the tour's first chapter starts (the phone at rest, upright in the
// hand); from there the tour scrubs it on to the end (see hero-chapters.tsx).
const PHONE_TOP = phoneTopAt(START)
const PEEK = 10
// The phone's top and bottom edges once it rests upright in the hand for the tour, as rows of
// the 1080-row frame (top from phone-turn's TOP table; bottom measured on screen).
const PHONE_REST_TOP = 163 / 1080
const PHONE_REST_BOTTOM = 856 / 1080

// A discrete gesture plays the opening on a display clock. Native scrollbar
// movement selects an exact position, including during the turn.
const clampHome = (y: number) => Math.max(0, Math.min(SECOND_SCROLL_Y, y))
const MAX_OPENING_PACE = 2.3
const DASHBOARD_PACE = 1.25

function useHomePosition(scroll: MotionValue<number>, gestureTarget: MotionValue<number | null>, turnWaiting: MotionValue<boolean>, buffering: MotionValue<boolean>, mediaPace: MotionValue<number>, painted: MotionValue<number>) {
  const position = useMotionValue(clampHome(scroll.get()))
  useLayoutEffect(() => {
    const destination = () => clampHome(scroll.get())
    position.set(destination())
    let raf = 0
    let previous = 0
    let velocity = 0
    let holdUntil = 0
    let lastGoal = destination()
    let dragStart: { y: number; now: number; direction: number } | null = null
    let releasePace = MAX_OPENING_PACE
    const step = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 1 / 30)
      previous = now
      if (turnWaiting.get() || buffering.get() || mediaPace.get() === 0) {
        raf = requestAnimationFrame(step)
        return
      }
      const goal = destination()
      // Finish returning from later chapters before moving back through Scroll 2.
      if (goal < SECOND_SCROLL_Y && position.get() === SECOND_SCROLL_Y && painted.get() > SECOND_SCROLL_STOP + 1 / 120) {
        raf = requestAnimationFrame(step)
        return
      }
      const y = position.get()
      if (y === OPENING_Y && now < holdUntil) {
        raf = requestAnimationFrame(step)
        return
      }
      // Ease in source seconds so the change in scroll distance at the top
      // of the rise does not introduce a jump in the phone's rotation speed.
      const at = timeAtY(y)
      const crossing = (y < OPENING_Y && goal >= OPENING_Y) || (y > OPENING_Y && goal <= OPENING_Y)
      const end = crossing ? OPENING_Y : goal
      const distance = timeAtY(end) - at
      // The first frames move the phone the farthest. Stay near native speed
      // there and gradually pick up speed as the upright pose steadies.
      const openingPace = mix(1.05, MAX_OPENING_PACE, ease(clamp01((at - START) / (CHAPTERS[0].start - START))))
      const inTurn = at < OPENING_STOP || (at === OPENING_STOP && distance < 0)
      const pace = Math.min(inTurn ? openingPace : DASHBOARD_PACE, releasePace)
      const speed = at > TOUR_STOPS[0] ? Math.min(pace, mediaPace.get()) :
        pace * (y >= REVEAL_DISTANCE ? Math.min(1, mediaPace.get()) : 1)
      const desired = Math.max(-speed, Math.min(speed, distance * 14))
      velocity += (desired - velocity) * (1 - Math.exp(-dt * 24))
      const advance = velocity * dt
      if (Math.abs(distance) < 0.001 || (Math.sign(advance) === Math.sign(distance) && Math.abs(advance) >= Math.abs(distance))) {
        position.set(end)
        velocity = 0
        if (crossing) holdUntil = now + SCREEN_DWELL_MS
        raf = end === goal ? 0 : requestAnimationFrame(step)
        return
      }
      // Paint the zero-streak dashboard on the way through in either direction.
      // Carry velocity across it so the counters fill during the same gesture.
      const next = at + advance
      const dashboard = TOUR_STOPS[0]
      const crossesDashboard = (at < dashboard && next >= dashboard) || (at > dashboard && next <= dashboard)
      position.set(crossesDashboard ? HOME_Y : clampHome(yAtTime(next)))
      raf = requestAnimationFrame(step)
    }
    const unsubscribe = scroll.on("change", y => {
      const expected = gestureTarget.get()
      const goal = clampHome(y)
      const direction = Math.sign(goal - lastGoal)
      if (expected !== null && goal > 0 && goal < SECOND_SCROLL_Y && goal !== OPENING_Y) {
        if (!dragStart || dragStart.direction !== direction) dragStart = { y: lastGoal, now: performance.now(), direction }
        releasePace = MAX_OPENING_PACE
      } else {
        // Carry a slow finger's pace into the short settle after release.
        // A single wheel notch or keypress has no continuous input history.
        releasePace = MAX_OPENING_PACE
        if (dragStart && direction === dragStart.direction && (goal === 0 || goal === OPENING_Y || goal === SECOND_SCROLL_Y)) {
          const seconds = Math.max(0.001, (performance.now() - dragStart.now) / 1000)
          const speed = Math.abs(timeAtY(lastGoal) - timeAtY(dragStart.y)) / seconds
          releasePace = Math.max(0.85, Math.min(MAX_OPENING_PACE, speed))
        }
        dragStart = null
      }
      lastGoal = goal
      if (expected === null) {
        cancelAnimationFrame(raf)
        raf = velocity = holdUntil = 0
        position.set(goal)
        return
      }
      if (raf || destination() === position.get()) return
      previous = performance.now()
      raf = requestAnimationFrame(step)
    })
    return () => {
      unsubscribe()
      cancelAnimationFrame(raf)
    }
  }, [scroll, position, gestureTarget, turnWaiting, buffering, mediaPace, painted])
  return useTransform(() => {
    const home = position.get()
    const overflow = Math.max(0, scroll.get() - SECOND_SCROLL_Y)
    return home + (home === SECOND_SCROLL_Y ? overflow : 0)
  })
}

// Measured intervals where the source holds on the same screen. Keep the
// actual feed scrolls, video opens and page slides at the previewed 1.25x pace.
const STILL_INTERVALS = [
  [8.45, 8.78], [9.15, 9.8],
  [10.4, 11.15], [12.4, 13.28], [13.92, 14.35], [15, 15.9],
  [16.5, 17.65], [18.5, 19.6], [20.4, 21], [21.86, 22.05],
  [26.8, 27.42], [28.15, 29.23],
]
const SCREEN_DWELL_MS = 180
const FRAME = 1 / 60

function useTourPlayback(target: MotionValue<number>, painted: MotionValue<number>, covered: MotionValue<boolean>, buffering: MotionValue<boolean>, gestureTarget: MotionValue<number | null>, mediaPace: MotionValue<number>) {
  const time = useMotionValue(target.get())
  useLayoutEffect(() => {
    let raf = 0
    let last = 0
    let direction = 0
    let resting: number | undefined
    let arrived = 0

    function cancel() {
      cancelAnimationFrame(raf)
      raf = last = direction = 0
      resting = undefined
    }
    function schedule() {
      if (!raf) raf = requestAnimationFrame(step)
    }
    function step(now: number) {
      raf = 0
      const at = time.get()
      const goal = target.get()
      const travel = Math.sign(goal - at)
      const dt = Math.min(last ? (now - last) / 1000 : FRAME, 2 * FRAME)
      last = now
      if (!travel) {
        last = 0
        return
      }

      // A reversal starts at the rendered picture even when an older request
      // is still decoding. Setting a new time also reprioritizes the loader.
      if (direction && travel !== direction) {
        resting = undefined
        if (covered.get()) time.set(painted.get())
        direction = travel
        schedule()
        return
      }
      direction = travel
      if (buffering.get() || (covered.get() && (at - painted.get()) * travel > FRAME)) {
        schedule()
        return
      }

      if (resting === at) {
        if (!arrived) arrived = now
        if (now - arrived < SCREEN_DWELL_MS) {
          schedule()
          return
        }
      }
      const stop = travel > 0
        ? TOUR_STOPS.find(t => t > at && t <= goal)
        : TOUR_STOPS.findLast(t => t < at && t >= goal)
      const end = stop ?? goal
      const still = STILL_INTERVALS.find(([from, to]) => at >= from && at <= to)
      const distance = Math.abs(end - at)
      const speed = Math.min(still ? 3 : 1.25, mediaPace.get())
      const next = distance <= dt * speed ? end : at + travel * dt * speed
      if (stop !== undefined && next === stop) {
        resting = stop
        arrived = 0
      }
      time.set(next)
      if (next !== goal) schedule()
      else {
        // Let an isolated gesture count its time at rest toward a later flick.
        arrived = now
        last = 0
      }
    }
    function update(goal: number) {
      if (gestureTarget.get() === null || (goal <= SECOND_SCROLL_STOP && time.get() <= SECOND_SCROLL_STOP)) {
        cancel()
        time.set(goal)
        if (goal === SECOND_SCROLL_STOP) {
          resting = goal
          arrived = performance.now()
        }
        return
      }
      if (goal !== time.get()) schedule()
    }
    const offTarget = target.on("change", update)
    let direct = gestureTarget.get() === null
    const offGesture = gestureTarget.on("change", value => {
      if (value === null) update(target.get())
      else if (direct && covered.get()) time.set(painted.get())
      direct = value === null
    })
    update(target.get())
    return () => { offTarget(); offGesture(); cancel() }
  }, [target, time, painted, covered, buffering, gestureTarget, mediaPace])
  return time
}
// The headline keeps this far (px) above the rising phone, and fades out over FADE px of being
// pushed up by it.
const COPY_GAP = 16
const COPY_FADE = 72

/** Frame rate of home-hero.mobile.mp4 (mobileFps in scripts/encode-videos.mjs). */
const MOBILE_FPS = 30

/**
 * The screen's height with the mobile browser toolbar tucked away (100lvh). innerHeight grows
 * and shrinks as that toolbar slides in and out on every change of scroll direction, and the
 * stage's scroll length is many screen heights, so following it would make the page jump by
 * hundreds of pixels mid-scroll. On desktop it is simply the window's height.
 */
function stableViewportHeight() {
  const probe = document.createElement("div")
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none"
  document.body.appendChild(probe)
  const h = probe.getBoundingClientRect().height
  probe.remove()
  return h || window.innerHeight
}

/**
 * Where the text in a box ends on the page: the bottom of its lowest child (0 without one). The
 * hero copy's own box fills the first screen, with its text centred in it.
 */
function textBottom(box: Element | null) {
  let bottom = -Infinity
  for (const child of box?.children ?? []) bottom = Math.max(bottom, child.getBoundingClientRect().bottom)
  return Number.isFinite(bottom) ? bottom + window.scrollY : null
}

/**
 * The hero video, the same on every screen: it starts as the contained 2:1 card and, as the
 * page scrolls, grows to fill the screen edge to edge (the clip following the scroll, so
 * scrolling back up reverses it). Full screen, it pins while the scroll scrubs on through the
 * phone tour, then scrolls away.
 * On portrait screens the full-screen video is cropped to its middle, which is where the hand
 * and phone stand.
 */
export function HeroVideoExpand({ video: asset }: { video: VideoAsset }) {
  preload(tourMediaUrl(SCRUB_IMAGE), { as: "image", media: "(prefers-reduced-motion: no-preference)" })
  const reduceMotion = useReducedMotion()
  const [size, setSize] = useState<Size | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const next: Size = {
        w: document.documentElement.clientWidth,
        h: stableViewportHeight(),
        r: parseFloat(getComputedStyle(document.documentElement).fontSize) / 16,
        d: window.devicePixelRatio || 1,
      }
      // The toolbar sliding on phones fires resize without changing any of these: skip those.
      setSize((prev) =>
        prev && prev.w === next.w && prev.h === next.h && prev.r === next.r && prev.d === next.d ? prev : next,
      )
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [])

  // Its frames follow the page scroll (see ScrubVideo), all the way through the grow and the tour.
  // mix-blend-multiply keeps Chrome from handing the video to a hardware overlay (overlays
  // only take plain source-over quads). On Windows at 150% an overlaid video gets a 1px dark
  // seam down its right edge that the Bleed can't hide, since Chrome crops the video to its
  // box before overlaying it; it comes and goes as Chrome promotes and demotes the overlay.
  // The clip is flattened onto the page's white, and white × white is white, so it looks the same.
  // Not on touch screens: they have no such overlay seam, and a blended video costs iOS Safari
  // an extra compositing pass on every scrubbed frame.
  const video = ({ progress }: VideoProps = {}, source: VideoAsset = asset, whole = false) => (
    <ScrubVideo
      video={source}
      progress={progress}
      preload="metadata"
      whole={whole}
      fps={whole ? MOBILE_FPS : 60}
      start={START}
      end={CLIP_END}
      className={whole ? "size-full object-cover" : "size-full object-cover mix-blend-multiply"}
    />
  )

  // No motion, or not measured yet on the server: the plain contained card.
  if (reduceMotion || !size) {
    return (
      <div className="mx-auto mt-14 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <HeroShowcase>{video()}</HeroShowcase>
      </div>
    )
  }

  // Phones and tablets (touch screens) download the lighter mobile cut whole before scrubbing
  // it (see ScrubVideo's `whole`): streamed, it never shows on iPhones. Large screens (lg and
  // up) scrub the full-colour encode where the browser can decode it: the mp4's half-resolution
  // colour visibly softens the phone screen's coloured text at this size. Other screens stream
  // the mp4.
  const touch = window.matchMedia("(pointer: coarse)").matches
  const whole = touch && !!asset.mobile
  const source = whole
    ? { ...asset, sources: [asset.mobile!, ...asset.sources] }
    : asset.fullColor && size.w >= 1024
      ? { ...asset, sources: [asset.fullColor, ...asset.sources] }
      : asset
  return (
    <PinnedExpand
      size={size}
      video={(props) => video(props, source, whole)}
      pixels={{ width: asset.width, height: asset.height }}
    />
  )
}

type VideoProps = {
  /** The scroll's place in the clip, from START (0) to CLIP_END (1). */
  progress?: MotionValue<number>
}
type RenderVideo = (props: VideoProps) => React.ReactNode

/**
 * Grows to full screen, then stays pinned there while the tour plays, then scrolls on.
 * "Full screen" is the part of the screen below the pinned navbar: the stage pins just under
 * it, and every distance here is measured in that space.
 */
function PinnedExpand({
  size,
  video,
  pixels,
}: {
  size: Size
  video: RenderVideo
  /** The video file's own width and height, in video pixels. */
  pixels: { width: number; height: number }
}) {
  const ref = useRef<HTMLDivElement>(null)
  // The stage's top on a whole screen pixel, so the full-screen video lands on the pixel grid.
  const top = snap(useNavHeight(), size.d)
  const stage = { ...size, h: size.h - top }
  const { h } = stage

  // The card's first-frame geometry (worked out below) decides how far the section is pulled
  // up under the centred copy: just enough that the phone's top shows PEEK px above the bottom
  // of the first screen.
  const [layout, setLayout] = useState<{ pageTop: number; copyBottom: number; copyHeight: number } | null>(null)
  // How far (px) the copy is pushed up just now, so measuring it can undo that.
  const pushed = useRef(0)
  // Where the section starts on the page (measured before the first paint), and where the copy
  // above it ends, re-measured as the copy settles (fonts).
  useLayoutEffect(() => {
    const el = ref.current
    const copy = document.querySelector("[data-hero-copy]")
    if (!el || !copy) return
    const measure = () => {
      const bottom = textBottom(copy)
      // Measured where the copy sits unpushed (see `push` below).
      const next = {
        pageTop: copy.getBoundingClientRect().top + window.scrollY + pushed.current,
        copyHeight: copy.getBoundingClientRect().height,
        copyBottom: bottom === null ? 0 : bottom + pushed.current,
      }
      setLayout((prev) => (prev && prev.pageTop === next.pageTop && prev.copyBottom === next.copyBottom && prev.copyHeight === next.copyHeight ? prev : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    observer.observe(copy)
    for (const line of copy?.children ?? []) observer.observe(line)
    return () => observer.disconnect()
  }, [])
  // Start the sticky container behind the headline. Once the phone is upright the
  // browser alone holds it at the navbar, even between scroll and animation callbacks.
  const pinDistance = Math.max(0, (layout?.pageTop ?? top) - top)
  const copyHeight = layout?.copyHeight ?? size.h
  const tourStart = REVEAL_DISTANCE
  // The tour's scroll while pinned: more for the moments where the phone moves (see TOUR_LENGTH).
  const tourLength = TOUR_LENGTH

  // The card and the clip reach their upright, full-screen pose together.
  const { scrollY: nativeScroll } = useScroll()
  const lenis = useLenis()
  const gestureTarget = useMotionValue<number | null>(null)
  const turnWaiting = useMotionValue(false)
  const splashPace = useMotionValue(1)
  const painted = useMotionValue<number>(CHAPTERS[0].start)
  const buffering = useMotionValue(false)
  const scrollY = useHomePosition(nativeScroll, gestureTarget, turnWaiting, buffering, splashPace, painted)
  const preview = useScrubPreview()
  const grow = useTransform(() => clamp01(scrollY.get() / tourStart))

  // The clip follows the reveal first, then the chapter tour.
  const targetTime = useTransform(() => timeAtY(scrollY.get()))
  const turnCovered = useMotionValue(false)
  const chapterCovered = useMotionValue(false)
  const videoVisibility = useTransform(() => {
    const turn = turnCovered.get()
    const chapter = chapterCovered.get()
    return turn || chapter ? "hidden" : "visible"
  })
  const time = useTourPlayback(targetTime, painted, chapterCovered, buffering, gestureTarget, splashPace)
  const visibleTime = useTransform(() => {
    const frame = painted.get()
    const clock = time.get()
    return chapterCovered.get() ? frame : clock
  })
  useTourInput(ref, lenis, visibleTime, gestureTarget)
  const captionPosition = useTransform(() => visibleTime.get() < CHAPTERS[0].start
    ? scrollY.get() : tourStart + tourOffset(visibleTime.get()))
  const progress = useTransform(() => {
    const seconds = time.get()
    // While the turn is drawn from memory, park the video at the handoff to Home.
    return ((turnCovered.get() || chapterCovered.get() ? CHAPTERS[0].start : seconds) - START) / (CLIP_END - START)
  })

  // No shrink: once full screen it stays full screen and, when the pin releases, scrolls up
  // with the page. Scrolling back to the top reverses the grow, back down to the card.
  // Snapped once here, so the one-to-one zoom below is worked out from the very box it fills.
  const full = snapBox(fullBox(stage), size.d)
  const boxAt = (g: number): Box =>
    g >= 1 ? full : mixBox(cardBox(stage, "top"), full, ease(g))

  // The video's size at one video pixel per screen pixel, and the scale (relative to that) at
  // which it just covers a box.
  const native = { width: pixels.width / size.d, height: pixels.height / size.d }
  const cover = (box: Box) => Math.max(box.width / native.width, box.height / native.height)
  const bled = (box: Box): Box => ({ ...box, width: box.width + 2 * BLEED, height: box.height + 2 * BLEED })
  // Where one-to-one reaches past the screen's edges, the whole grow is zoomed by the same small
  // factor so it ends exactly there; otherwise (a screen larger than the video, or far smaller)
  // it covers the box as usual.
  const fullCover = cover(full)
  const zoom = cover(bled(full)) <= 1 && fullCover >= 1 - MAX_NATIVE_CROP ? 1 / fullCover : 1
  /** The video's frame inside the box: centred, covering it plus the bleed, on whole pixels. */
  const frameAt = (g: number): Box => {
    const box = boxAt(g)
    const scale = Math.max(cover(box) * zoom, cover(bled(box)))
    const width = native.width * scale
    const height = native.height * scale
    const x = (box.width - width) / 2
    const y = (box.height - height) / 2
    return { x: g >= 1 ? snap(x, size.d) : x, y: g >= 1 ? snap(y, size.d) : y, width, height }
  }

  const x = useTransform(() => boxAt(grow.get()).x)
  const y = useTransform(() => boxAt(grow.get()).y)
  const width = useTransform(() => boxAt(grow.get()).width)
  const height = useTransform(() => boxAt(grow.get()).height)
  const radius = useTransform(() => 12 * size.r * (1 - grow.get())) // a card's corners, square full screen
  const frameX = useTransform(() => frameAt(grow.get()).x)
  const frameY = useTransform(() => frameAt(grow.get()).y)
  const frameScale = useTransform(() => frameAt(grow.get()).width / native.width)

  // Where the phone rests on screen during the tour (full screen, so the box sits at 0,0), for
  // the captions around it. Beside it on wide screens and on any landscape one, where the
  // phone leaves the sides free but little room above and below.
  const rest = frameAt(1)
  const captionLayout: CaptionLayout = {
    side: stage.w >= 1024 || stage.w > stage.h,
    height: h,
    phoneTop: rest.y + PHONE_REST_TOP * rest.height,
    phoneBottom: rest.y + PHONE_REST_BOTTOM * rest.height,
  }

  // The phone's top within the card on load, and the pull-up that puts it PEEK px above the
  // bottom of the first screen (the copy above fills that screen exactly).
  const first = frameAt(0)
  const pullUp = -(first.y + PHONE_TOP * first.height + PEEK)
  const stageLift = useTransform(() => {
    const desiredTop = Math.max(0, pinDistance + copyHeight + pullUp - scrollY.get()) * (1 - ease(grow.get()))
    return desiredTop - Math.max(0, pinDistance - nativeScroll.get())
  })

  // Move the headline ahead of the rising phone and clear it by the time Home starts.
  const push = useTransform(() => {
    if (!layout?.copyBottom) return 0
    const y = scrollY.get()
    const g = grow.get()
    const stageTop = Math.max(top, layout.pageTop - nativeScroll.get()) + stageLift.get()
    const frame = frameAt(g)
    const phoneTop = stageTop + boxAt(g).y + frame.y + phoneTopAt(time.get()) * frame.height
    const clearHeadline = Math.max(0, layout.copyBottom - y - top) * ease(g)
    return Math.max(clearHeadline, layout.copyBottom - y + COPY_GAP - phoneTop) + y - nativeScroll.get()
  })
  useMotionValueEvent(push, "change", (p) => {
    const copy = document.querySelector<HTMLElement>("[data-hero-copy]")
    if (!copy) return
    pushed.current = p
    copy.style.transform = p ? `translateY(${-p}px)` : ""
    copy.style.opacity = p ? String(Math.max(0, 1 - p / COPY_FADE)) : ""
  })

  return (
    // Pinned for the tour; the grow happens while the card rises to the navbar.
    <div
      ref={ref}
      data-scroll-scrub-hero={HOME_Y}
      className="relative"
      style={{ height: h + (tourStart - pinDistance) + tourLength, marginTop: -copyHeight }}
    >
      <motion.div className="pointer-events-none sticky overflow-hidden" style={{ top, height: h, y: stageLift }}>
        <motion.div
          className="pointer-events-auto absolute top-0 left-0 overflow-hidden"
          style={{ x, y, width, height, borderRadius: radius }}
        >
          <motion.div
            className="absolute top-0 left-0 origin-top-left"
            style={{ x: frameX, y: frameY, scale: frameScale, width: native.width, height: native.height }}
          >
            <motion.div className="absolute inset-0" style={{ visibility: videoVisibility }}>
              {video({ progress })}
            </motion.div>
            <PhoneTurn time={time} covered={turnCovered} waiting={turnWaiting} gestureTarget={gestureTarget} preview={preview} />
            <ChapterFrames time={time} target={targetTime} covered={chapterCovered} presented={painted} buffering={buffering} splashPace={splashPace} gestureTarget={gestureTarget} preview={preview} />
          </motion.div>
        </motion.div>
        <ChapterCaptions first={tourStart} scrollY={captionPosition} layout={captionLayout} />
      </motion.div>
    </div>
  )
}
