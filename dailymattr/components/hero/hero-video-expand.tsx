"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react"

import { useNavHeight } from "@/components/navbar/nav-height"
import { ScrubVideo } from "@/components/shared/scrub-video"
import type { VideoAsset } from "@/lib/videos"

import { CHAPTERS, CLIP_END, ChapterCaptions, TOUR_LENGTH, tourTime } from "./hero-chapters"
import { HeroShowcase } from "./hero-showcase"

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
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const mixBox = (a: Box, b: Box, t: number): Box => ({
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
  width: mix(a.width, b.width, t),
  height: mix(a.height, b.height, t),
})

// The clip (v3, the phone tour) opens on 0.4 s of empty white, then the phone rises in fast;
// the scroll starts it at frame 31 (0.517 s), so the phone is already in frame on load. At that
// moment the phone's top edge sits at row 586 of 1080 (PHONE_TOP, a share of the frame's
// height); PEEK is how much of it shows above the bottom of the first screen on load.
// The grow scrubs it on to where the tour's first chapter starts (the phone at rest, upright in the
// hand); from there the tour scrubs it on to the end (see hero-chapters.tsx).
const START = 31 / 60
const PHONE_TOP = 586 / 1080
const PEEK = 10

/**
 * The phone's top edge in the opening, as a share of the frame's height, every 0.1 s from 0.5 s
 * (measured with ffmpeg: the first row from the top with dark pixels across the frame's middle).
 * The phone rises fast and has come to rest by 1.3 s.
 */
const PHONE_RISE = [0.5815, 0.4111, 0.3093, 0.2444, 0.2019, 0.1741, 0.1574, 0.1481, 0.1463, 0.1481, 0.15]
function phoneTopAt(time: number) {
  const i = Math.min(Math.max((time - 0.5) / 0.1, 0), PHONE_RISE.length - 1)
  const k = Math.min(Math.floor(i), PHONE_RISE.length - 2)
  return PHONE_RISE[k] + (PHONE_RISE[k + 1] - PHONE_RISE[k]) * (i - k)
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
  let bottom = 0
  for (const child of box?.children ?? []) bottom = Math.max(bottom, child.getBoundingClientRect().bottom)
  return bottom && bottom + window.scrollY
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
  const [layout, setLayout] = useState<{ pageTop: number; copyBottom: number } | null>(null)
  // How far (px) the copy is pushed up just now, so measuring it can undo that.
  const pushed = useRef(0)
  // Where the section starts on the page (measured before the first paint), and where the copy
  // above it ends, re-measured as the copy settles (fonts).
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const copy = document.querySelector("[data-hero-copy]")
    const measure = () => {
      // Measured where the copy sits unpushed (see `push` below).
      const next = {
        pageTop: el.getBoundingClientRect().top + window.scrollY,
        copyBottom: textBottom(copy) && textBottom(copy) + pushed.current,
      }
      setLayout((prev) => (prev && prev.pageTop === next.pageTop && prev.copyBottom === next.copyBottom ? prev : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    for (const line of copy?.children ?? []) observer.observe(line)
    return () => observer.disconnect()
  }, [])
  // From the page top (the card as it starts) to the section reaching the navbar (the pin).
  const growDistance = Math.max((layout?.pageTop ?? size.h) - top, 1)
  // The tour starts once the copy has gone under the navbar too. On a short landscape screen (a
  // laptop) the card fills the screen while the headline's last line is still on it, and the
  // headline would then sit over the phone for as long as Home plays. Till then the stage
  // stays pinned on the grow's last frame and the copy scrolls away over it, as it always did.
  const tourStart = Math.max(growDistance, (layout?.copyBottom ?? 0) - top)
  // The tour's scroll while pinned: more for the moments where the phone moves (see TOUR_LENGTH).
  const tourLength = TOUR_LENGTH

  // The grow follows the page scroll: 0 at the top of the page (the card as it starts, the
  // phone peeking up), 1 once the card reaches the navbar, full screen, and the stage pins.
  const { scrollY } = useScroll()
  const grow = useTransform(() => clamp01(scrollY.get() / growDistance))

  // The clip's time at each scroll position: the opening while the card grows, the first
  // chapter's first frame while the copy scrolls away over the pinned stage, then the tour.
  const time = useTransform(() => {
    const y = scrollY.get()
    if (y < tourStart) return START + grow.get() * (CHAPTERS[0].start - START)
    return tourTime(y - tourStart)
  })
  const progress = useTransform(() => (time.get() - START) / (CLIP_END - START))

  // No shrink: once full screen it stays full screen and, when the pin releases, scrolls up
  // with the page. Scrolling back to the top reverses the grow, back down to the card.
  // Snapped once here, so the one-to-one zoom below is worked out from the very box it fills.
  const full = snapBox(fullBox(stage), size.d)
  const boxAt = (g: number): Box =>
    g >= 1 ? full : snapBox(mixBox(cardBox(stage, "top"), fullBox(stage), ease(g)), size.d)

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
    return { x: snap((box.width - width) / 2, size.d), y: snap((box.height - height) / 2, size.d), width, height }
  }

  const x = useTransform(() => boxAt(grow.get()).x)
  const y = useTransform(() => boxAt(grow.get()).y)
  const width = useTransform(() => boxAt(grow.get()).width)
  const height = useTransform(() => boxAt(grow.get()).height)
  const radius = useTransform(() => 12 * size.r * (1 - grow.get())) // a card's corners, square full screen
  const frameX = useTransform(() => frameAt(grow.get()).x)
  const frameY = useTransform(() => frameAt(grow.get()).y)
  const frameWidth = useTransform(() => frameAt(grow.get()).width)
  const frameHeight = useTransform(() => frameAt(grow.get()).height)

  // The phone's top within the card on load, and the pull-up that puts it PEEK px above the
  // bottom of the first screen (the copy above fills that screen exactly).
  const first = frameAt(0)
  const pullUp = -(first.y + PHONE_TOP * first.height + PEEK)

  // On a short screen (a laptop with the bookmarks bar showing) the phone rises faster than the
  // headline scrolls away and would run into it: the headline is pushed up ahead of the phone's
  // top edge instead, fading as it goes. On taller screens the headline is gone first and this
  // stays 0.
  const push = useTransform(() => {
    if (!layout?.copyBottom) return 0
    const y = scrollY.get()
    if (y >= tourStart) return 0
    const g = grow.get()
    const stageTop = Math.max(top, layout.pageTop - y)
    const frame = frameAt(g)
    const phoneTop = stageTop + boxAt(g).y + frame.y + phoneTopAt(time.get()) * frame.height
    return Math.max(0, layout.copyBottom - y + COPY_GAP - phoneTop)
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
      className="relative"
      style={{ height: h + (tourStart - growDistance) + tourLength, marginTop: pullUp }}
    >
      <div className="pointer-events-none sticky overflow-hidden" style={{ top, height: h }}>
        <motion.div
          className="pointer-events-auto absolute top-0 left-0 overflow-hidden"
          style={{ x, y, width, height, borderRadius: radius }}
        >
          <motion.div
            className="absolute top-0 left-0"
            style={{ x: frameX, y: frameY, width: frameWidth, height: frameHeight }}
          >
            {video({ progress })}
          </motion.div>
        </motion.div>
        <ChapterCaptions first={tourStart} scrollY={scrollY} />
      </div>
    </div>
  )
}
