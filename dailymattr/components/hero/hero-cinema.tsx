"use client"

import Image from "next/image"
import { useCallback, useEffect, useRef, useState, type CSSProperties, type Ref } from "react"
import { useLenis } from "lenis/react"

import { WordsReveal } from "@/components/shared/words-reveal"
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion"
import { CINEMA_CROP, CINEMA_FIRST_FRAME, CINEMA_MATTE_FROM, CINEMA_STILL_FRAME, cinemaUrl } from "@/lib/hero-cinema.mjs"
import { cn } from "@/lib/utils"

import { createFrameSource, type FrameSource, type ShownFrame } from "./cinema-frames"
import { drawMove, moveFrame, moveSources, type MovePoint } from "./cinema-moves"
import {
  CHAPTER_SPANS,
  ROW_CARDS,
  ROW_CARD_ASPECT,
  ROW_CARD_RADIUS,
  STAGE_SCROLL,
  filmP,
  rowCardAt,
  rowPose,
  rowLayout,
  PEEK,
  PHONE_HEIGHT,
  START_SCALE,
  atmosphereAt,
  TOUR_HEIGHT,
  TOUR_MAX_WIDTH,
  TOUR_SIDE_HEIGHT,
  backOut,
  captionAt,
  copyAt,
  cropRect,
  frameAt,
  layoutFor,
  moveAt,
  phoneCenterInCrop,
  pictureOf,
  phoneTopInCrop,
  poseAt,
  type Layout,
} from "./cinema-timeline"
import { CHAPTERS } from "./hero-chapters"
import { createGlow, type Glow } from "./glow"
import { createReeded, type Reeded } from "./nia-reeded"

const EYEBROW = "For curious minds. Busy lives."
const HEADLINE = "Understand the world\nwithin seconds."
const PHONE_LABEL = "The dailymattr app on a phone, touring Home, Pix, NIA, Qix and Trax"

/** NIA's brand gradient, as on its title in the bento, About and the app preview tabs. */
const NIA_GRADIENT = "bg-[linear-gradient(246.16deg,#af75ff_3.11%,#4d90fd_93.93%)] bg-clip-text text-transparent"
const niaGlow = (g: number) =>
  g > 0 ? `drop-shadow(0 0 ${6 + g * 10}px #4d90fd) drop-shadow(0 0 ${g * 20}px #af75ff)` : "none"

/**
 * The part of the stage on the first screen, before any scroll: the screen's height less the
 * announcement bar and nav (--chrome-height, published by the header). The headline is centred
 * in it, and the phone starts with its top PEEK px above its bottom edge.
 */
const FIRST_SCREEN = "(100svh - var(--chrome-height, 6.375rem))"

/** A length in source pixels of the phone, at the start pose's size (--hero-start-h). */
const atStart = (px: number) => `var(--hero-start-h) * ${+(px / PHONE_HEIGHT).toFixed(5)}`
const percent = (share: number) => +(share * 100).toFixed(3)

/**
 * The start pose as CSS, so the first paint, before any script runs, already shows the phone's
 * top peeking over the bottom of the first screen where the scroll timeline begins (layoutFor).
 * Its height is START_SCALE of the tour phone's: TOUR_SIDE_HEIGHT of the stage with the
 * captions beside it, or on narrow portrait screens the lesser of TOUR_HEIGHT of the stage and
 * TOUR_MAX_WIDTH of its width (the image's class picks which).
 */
const START_STYLE = {
  "--start-side": `${percent(START_SCALE * TOUR_SIDE_HEIGHT)}cqh`,
  "--start-narrow": `min(${percent(START_SCALE * TOUR_HEIGHT)}cqh, ${percent(START_SCALE * TOUR_MAX_WIDTH)}cqw)`,
  width: `calc(${atStart(CINEMA_CROP.width)})`,
  height: `calc(${atStart(CINEMA_CROP.height)})`,
  top: `calc(${FIRST_SCREEN} - ${PEEK}px - ${atStart(phoneTopInCrop(0))})`,
  left: `calc(50cqw - ${atStart(phoneCenterInCrop(0))})`,
  maxWidth: "none",
} as CSSProperties

/**
 * The home hero, choreographed on the scroll like the product heroes on apple.com: the headline
 * centred in the first screen and the phone (the master's own frames, painted to a canvas at
 * screen resolution) rising from below it as the headline scrolls away, settling large in the
 * centre, then the app tour scrubbed frame by frame with each chapter's two lines rising in
 * beside it, one after the other. See cinema-timeline.ts for every range.
 */
export function HeroCinema() {
  return usePrefersReducedMotion() ? <StillHero /> : <ScrollHero />
}

function Copy() {
  return (
    <>
      {/* Figma 8585:10494 - eyebrow Medium 18/18 −0.16px #3979ff; title Medium 64/64 −3px */}
      <WordsReveal
        as="p"
        className="text-sm leading-none font-medium tracking-[-0.01rem] text-[#3979ff] uppercase lg:text-lg"
        text={EYEBROW}
        stagger={0.05}
      />
      <WordsReveal
        as="h1"
        className="mt-4 text-4xl leading-none font-bold tracking-[-0.0938rem] text-[#3f3f42] sm:text-5xl lg:text-6xl lg:tracking-[-0.1875rem]"
        text={HEADLINE}
        // First line lands whole; the second then builds word by word.
        per={["line", "word"]}
        delay={0.18}
        stagger={0.07}
      />
    </>
  )
}

type CaptionPart = "root" | "left" | "right" | "mark" | "star"
type Parts<K extends string> = Record<K, HTMLElement | null>
/** Hands a child's element to the render loop: `register(index, part)` is its ref callback. */
type Register<K extends string> = (index: number, part: K) => (el: HTMLElement | null) => void

/** Sets a style property only when it changes: the render loop runs on every scrolled frame. */
function setStyle(
  el: HTMLElement | null,
  property: "opacity" | "transform" | "visibility" | "filter" | "backgroundColor",
  value: string,
) {
  if (el && el.style[property] !== value) el.style[property] = value
}

/** Sets a custom property only when it changes. */
function setVar(el: HTMLElement | null, name: string, value: string) {
  if (el && el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value)
}

/** Between two RGB colours. */
const mixColour = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)
/** …as a CSS colour. */
const mixRgb = (a: readonly number[], b: readonly number[], t: number) =>
  `rgb(${mixColour(a, b, t).map(Math.round).join(" ")})`

/**
 * Caption ink on the light stages (#3f3f42, both lines: white and light blue) and on NIA's dark
 * one (white): the captions follow the stage, so they read at every point between.
 */
const INK = { light: [63, 63, 66], dark: [244, 244, 246] } as const
/**
 * A caption's picked-out word: dailymattr blue on white, its deep shade (brand-blue-deep) on the
 * light-blue stage, where dailymattr blue would read faintly.
 */
const MARK = { light: [57, 121, 255], blue: [31, 79, 209] } as const
/**
 * The stage's colours, as the shader paints them: white; NIA's near-black (#0f0f0f, as Gemini's); a soft
 * light blue (#bfd4ff) after NIA; and the light blue (#8fb3ff) the stage passes through on its
 * way to and from NIA's dark, rather than grey.
 */
const STAGE = { light: [255, 255, 255], dark: [15, 15, 15], blue: [191, 212, 255], mid: [143, 179, 255] } as const

function ScrollHero() {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sky = useRef<HTMLCanvasElement>(null)
  // NIA's reeded-glass background (nia-reeded.ts): shown, and playing, only on NIA's dark.
  const niaBox = useRef<HTMLDivElement>(null)
  const niaCanvas = useRef<HTMLCanvasElement>(null)
  const niaPlayer = useRef<Reeded | null>(null)
  const still = useRef<HTMLImageElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const captions = useRef<Parts<CaptionPart>[]>(
    CHAPTERS.map(() => ({ root: null, left: null, right: null, mark: null, star: null })),
  )
  const registerCaption = useCallback<Register<CaptionPart>>(
    (index, part) => (el) => {
      captions.current[index][part] = el
    },
    [],
  )
  const rowCards = useRef<Parts<RowPart>[]>(ROW_CARDS.map(() => ({ card: null, label: null })))
  const registerRow = useCallback<Register<RowPart>>(
    (index, part) => (el) => {
      rowCards.current[index][part] = el
    },
    [],
  )
  const [layout, setLayout] = useState<Layout | null>(null)
  const render = useRef<(force?: boolean) => void>(() => {})

  // Smooth scrolling moves the page inside its own animation frame: paint in that same frame.
  useLenis(() => render.current())
  useEffect(() => {
    const el = niaCanvas.current
    const player = el ? createReeded(el) : null
    niaPlayer.current = player
    // Start or hold it for where the scroll is.
    render.current(true)
    return () => {
      niaPlayer.current = null
      player?.destroy()
    }
  }, [])
  // The captions mount once the stage is measured: bring them to the scroll's state.
  useEffect(() => render.current(true), [layout])

  useEffect(() => {
    const trackEl = track.current
    const stageEl = stage.current
    const canvasEl = canvas.current
    const copyEl = copy.current
    const skyEl = sky.current
    const context = canvasEl?.getContext("2d")
    if (!trackEl || !stageEl || !canvasEl || !copyEl || !context) return

    let current: Layout | null = null
    let source: FrameSource | null = null
    let disposed = false
    let pinStart = 0
    let copyBottom = 0
    let dpr = 1
    let raf = 0
    let lastP = Number.NaN
    let warmed = false
    let painted: { key: string; image: CanvasImageSource | null } = { key: "", image: null }
    // The light behind the phone: white, NIA's dark, then blue (none without WebGL: plain white).
    const glow: Glow | null = skyEl ? createGlow(skyEl) : null
    // Cuts the white from around the hand once the phone rests in it (see make-hero-matte.mjs).
    const matte = new window.Image()
    let matteReady = false
    matte.decoding = "async"
    matte.src = cinemaUrl("matte.png")
    void matte
      .decode()
      .then(() => {
        matteReady = true
        painted = { key: "", image: null }
        schedule()
      })
      .catch(() => {})

    /** The stage's scroll position (the row plays on it while the film holds). */
    let stageAt = 0
    /** The phone's pose: the film's, moved aside for the row on narrow screens (rowPose). */
    const poseNow = (p: number) => rowPose(stageAt, current!, poseAt(p, current!))

    /** The phone's box as last painted (CSS px), and whether the matte was on it. */
    let shownBox: { x: number; y: number; width: number; height: number } | null = null
    let shownMatted = false

    /**
     * The frames a screen change is drawn from, as plain pictures: a decoded frame is converted
     * for drawing each time it is drawn, and a change draws the same two frames several times a
     * paint, many paints running. The last few are kept, each converted once.
     */
    const pictures = new Map<number, { from: CanvasImageSource; canvas: HTMLCanvasElement }>()
    function pictureFor(index: number): CanvasImageSource | null {
      const decoded = source?.peek(pictureOf(index))
      if (!decoded) return null
      // Copies already (the <video> fallback's): drawn as they are.
      if (typeof VideoFrame === "undefined" || !(decoded instanceof VideoFrame)) return decoded
      let picture = pictures.get(index)
      if (picture?.from !== decoded) {
        if (!picture) {
          const oldest = pictures.size >= 4 ? pictures.keys().next().value : undefined
          const reuse = oldest === undefined ? null : pictures.get(oldest)!.canvas
          if (oldest !== undefined) pictures.delete(oldest)
          let canvas = reuse
          if (!canvas) {
            canvas = document.createElement("canvas")
            canvas.width = CINEMA_CROP.width
            canvas.height = CINEMA_CROP.height
          }
          picture = { from: decoded, canvas }
        }
        const drawing = picture.canvas.getContext("2d")
        if (!drawing) return null
        drawing.clearRect(0, 0, CINEMA_CROP.width, CINEMA_CROP.height)
        drawing.drawImage(decoded, 0, 0, CINEMA_CROP.width, CINEMA_CROP.height)
        picture.from = decoded
      }
      // Most recently used last.
      pictures.delete(index)
      pictures.set(index, picture)
      return picture.canvas
    }

    /**
     * A screen change in between two of its frames: its pieces cut from them and slid to where
     * they are at this point (see cinema-moves.ts). False if those frames aren't decoded yet.
     */
    function paintMove(p: number, point: MovePoint) {
      if (!current || !source || point.lambda <= 0 || point.lambda >= 1) return false
      const at = (v: number) => Math.round(v * dpr * 8) / 8
      const base = point.move.keys[point.k][0]
      const rect = cropRect(poseNow(p), base)
      const x = at(rect.x)
      const y = at(rect.y)
      const w = at(rect.width)
      const h = at(rect.height)
      const key = `${point.move.name} ${point.k} ${point.lambda.toFixed(5)} ${x} ${y} ${w} ${h} ${matteReady}`
      if (painted.key === key) return true
      const images = new Map<number, CanvasImageSource>()
      for (const index of moveSources(point)) {
        const image = pictureFor(index)
        if (!image) return false
        images.set(index, image)
      }
      if (process.env.NODE_ENV !== "production") canvasEl!.dataset.move = point.move.name
      context!.clearRect(0, 0, canvasEl!.width, canvasEl!.height)
      context!.globalAlpha = 1
      context!.imageSmoothingEnabled = true
      context!.imageSmoothingQuality = "high"
      drawMove(context!, point, (index) => images.get(index) ?? null, { x, y, scale: w / CINEMA_CROP.width })
      const matted = matteReady && base >= CINEMA_MATTE_FROM
      if (matted) {
        context!.globalCompositeOperation = "destination-in"
        context!.drawImage(matte, x, y, w, h)
        context!.globalCompositeOperation = "source-over"
      }
      if (process.env.NODE_ENV !== "production") canvasEl!.dataset.frame = String(moveFrame(point))
      shownBox = rect
      shownMatted = matted
      painted = { key, image: null }
      setStyle(still.current, "visibility", "hidden")
      return true
    }

    function paint(p: number) {
      if (!current) return
      const point = moveAt(p)
      if (point && paintMove(p, point)) return
      if (process.env.NODE_ENV !== "production") delete canvasEl!.dataset.move
      let shown: ShownFrame | null = source?.frame() ?? null
      const image = still.current
      if (!shown && image?.complete && image.naturalWidth) shown = { image, index: 0 }
      if (!shown) return
      // Placed by the drawn frame's own measurements, so the phone holds its place even when the
      // picture is a frame or two behind the one asked for (see cropRect). To an eighth of a
      // device pixel: whole-pixel steps make the phone wobble as it grows.
      const at = (v: number) => Math.round(v * dpr * 8) / 8
      const rect = cropRect(poseNow(p), shown.index)
      const x = at(rect.x)
      const y = at(rect.y)
      const w = at(rect.width)
      const h = at(rect.height)
      // For checking scroll sync in development: the frame on screen (and, in update, the one asked for).
      if (process.env.NODE_ENV !== "production") canvasEl!.dataset.frame = String(shown.index)
      const matted = matteReady && shown.index >= CINEMA_MATTE_FROM
      shownBox = rect
      shownMatted = matted
      const key = `${shown.index} ${x} ${y} ${w} ${h} ${matted}`
      if (painted.key === key && painted.image === shown.image) return
      // Exactly one frame, fully opaque, replacing the last one whole: nothing of it stays behind.
      context!.clearRect(0, 0, canvasEl!.width, canvasEl!.height)
      context!.globalAlpha = 1
      context!.imageSmoothingEnabled = true
      context!.imageSmoothingQuality = "high"
      context!.drawImage(shown.image, x, y, w, h)
      if (matted) {
        // Keep only the hand and phone: the stage and its light show around them.
        context!.globalCompositeOperation = "destination-in"
        context!.drawImage(matte, x, y, w, h)
        context!.globalCompositeOperation = "source-over"
      }
      painted = { key, image: shown.image }
      // The canvas now shows the phone: the first-paint still underneath can go.
      setStyle(image, "visibility", "hidden")
    }

    function overlays(p: number) {
      if (!current) return
      const air = atmosphereAt(p)
      // White, a light blue once NIA has passed, and NIA's dark between, reached both ways through
      // a light blue (STAGE.mid) rather than the grey a straight blend would pass through.
      const base = mixColour(STAGE.light, STAGE.blue, air.tint)
      const stage =
        air.dark < 0.5 ? mixRgb(base, STAGE.mid, air.dark * 2) : mixRgb(STAGE.mid, STAGE.dark, air.dark * 2 - 1)
      setStyle(stageEl, "backgroundColor", air.dark > 0 || air.tint > 0 ? stage : "")
      // NIA's reeded glass: as visible as the dark. It plays on its own clock (not the scroll), and only
      // while NIA's dark shows.
      // It fades in once the bloom has filled the stage, and out before it draws back.
      const niaShow = Math.min(1, Math.max(0, (air.dark - 0.7) / 0.3))
      setStyle(niaBox.current, "opacity", niaShow > 0 ? String(niaShow) : "")
      const player = niaPlayer.current
      if (niaShow > 0) player?.play()
      else player?.pause()
      // Dark ink on the light stages (up to the light-blue middle on the way to and from NIA),
      // white only once the stage is nearly NIA's dark: never grey text on a light stage.
      // (The bloom reaches the captions' sides at about half way.)
      const inkWhite = Math.min(1, Math.max(0, (air.dark - 0.45) / 0.2))
      setVar(stageEl, "--hero-ink", mixRgb(INK.light, INK.dark, inkWhite))
      setVar(stageEl, "--hero-mark", mixRgb(MARK.light, MARK.blue, air.tint))
      // The headline scrolls away as the phone rises, fading out as the phone closes in.
      const headline = copyAt(p, current.height, copyBottom, poseNow(p).top)
      setStyle(copyEl, "transform", headline.y ? `translate3d(0,${headline.y}px,0)` : "")
      setStyle(copyEl, "opacity", headline.opacity < 1 ? String(headline.opacity) : "")
      setStyle(copyEl, "visibility", headline.opacity > 0 ? "" : "hidden")

      CHAPTER_SPANS.forEach((span, k) => {
        const refs = captions.current[k]
        const state = captionAt(p, span)
        setStyle(refs.root, "visibility", state.visible ? "" : "hidden")
        if (!state.visible) return
        setStyle(refs.left, "opacity", String(state.left.opacity))
        setStyle(refs.left, "transform", `translate3d(0,${state.left.y}px,0)`)
        setStyle(refs.right, "opacity", String(state.right.opacity))
        setStyle(refs.right, "transform", `translate3d(0,${state.right.y}px,0)`)
        if (refs.mark) {
          // "Meet NIA." pops in past full size and settles; then its star flares and settles.
          const pop = state.pop
          setStyle(refs.mark, "opacity", String(Math.min(1, pop * 4)))
          setStyle(refs.mark, "transform", `scale(${pop > 0 ? backOut(pop, 2.2) : 0})`)
        }
        if (refs.star) {
          const t = state.star
          const rise = Math.min(1, t / 0.55)
          const settle = Math.max(0, (t - 0.55) / 0.45)
          setStyle(refs.star, "transform", `scale(${t < 0.55 ? 1.5 * rise : 1.5 - 0.5 * settle})`)
          setStyle(refs.star, "filter", niaGlow(t <= 0 ? 0 : t < 0.55 ? rise : 1 - 0.6 * settle))
        }
      })
    }

    /** The app row either side of the phone (stage scroll, not the film's: it plays in the hold). */
    let boxes: ReturnType<typeof rowLayout> | null = null
    function row(stageP: number) {
      if (!current) return
      boxes ??= rowLayout(current)
      ROW_CARDS.forEach((card, k) => {
        const refs = rowCards.current[k]
        const box = boxes?.[card.key]
        const state = rowCardAt(stageP, card.slot, box?.from ?? Math.sign(card.slot), box?.leads ?? false, current!.height, current!.width)
        setStyle(refs.card, "visibility", state.visible ? "" : "hidden")
        if (!state.visible) return
        setStyle(refs.card, "opacity", String(state.opacity))
        setStyle(refs.card, "transform", `translate3d(${state.x}px,${state.y}px,0)`)
        setStyle(refs.label, "opacity", String(state.label.opacity))
        setStyle(refs.label, "transform", `translate3d(0,${state.label.y}px,0)`)
      })
    }

    /**
     * The light behind the phone, after it is painted: until the matte is on the frame actually
     * shown, they keep clear of its box (its white would cut them off in a hard edge).
     */
    function drawSky(p: number) {
      if (!current || !glow) return
      const air = atmosphereAt(p)
      const box = shownBox ?? cropRect(poseNow(p), frameAt(p))
      glow.draw({
        phase: air.phase,
        dark: air.dark,
        amount: air.glow,
        side: current.side,
        tint: air.tint,
        lift: air.lift,
        clear: shownMatted ? air.clear : 1,
        box: [
          box.x / current.width,
          box.y / current.height,
          (box.x + box.width) / current.width,
          (box.y + box.height) / current.height,
        ],
      })
    }

    function update(force = false) {
      raf = 0
      if (disposed || !current) return
      if (force) lastP = Number.NaN
      const raw = (window.scrollY - pinStart) / current.height
      // Well past the hero: let the decoded frames go (they come back in a few frames' time).
      if (raw > STAGE_SCROLL + 1.5) {
        source?.sleep()
        return
      }
      const stageP = Math.min(STAGE_SCROLL, Math.max(0, raw))
      // The film's own position: held while the app row plays (see ROW in cinema-timeline.ts).
      const p = filmP(stageP)
      stageAt = stageP
      if (!warmed && window.scrollY > 0) {
        warmed = true
        source?.warm()
      }
      if (stageP !== lastP) {
        lastP = stageP
        overlays(p)
        row(stageP)
        const target = frameAt(p)
        // During a screen change, both frames it is drawn between (and any fixed one) are kept.
        const point = moveAt(p)
        source?.seek(target, point ? moveSources(point).map(pictureOf) : undefined)
        if (process.env.NODE_ENV !== "production") {
          canvasEl!.dataset.target = String(point && point.lambda > 0 && point.lambda < 1 ? moveFrame(point) : target)
        }
      }
      paint(p)
      drawSky(p)
    }
    render.current = update
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(() => update())
    }

    function measure() {
      const width = stageEl!.clientWidth
      const height = stageEl!.clientHeight
      if (!width || !height) return
      const pinnedAt = parseFloat(getComputedStyle(stageEl!).top) || 0
      pinStart = trackEl!.getBoundingClientRect().top + window.scrollY - pinnedAt
      // The headline is centred in the first screen, so its CSS top is half of that (offsetTop
      // leaves out its transforms, so this holds mid-scroll too).
      const firstScreen = copyEl!.offsetTop * 2
      copyBottom = copyEl!.offsetTop + copyEl!.offsetHeight / 2
      dpr = Math.min(window.devicePixelRatio || 1, 3)
      glow?.resize(width, height)
      const cw = Math.round(width * dpr)
      const ch = Math.round(height * dpr)
      if (canvasEl!.width !== cw || canvasEl!.height !== ch) {
        canvasEl!.width = cw
        canvasEl!.height = ch
      }
      const next = layoutFor(width, height, firstScreen)
      const changed =
        !current || current.width !== next.width || current.height !== next.height || current.side !== next.side
      current = next
      boxes = null
      if (changed) setLayout(next)
      lastP = Number.NaN
      painted = { key: "", image: null }
      update()
    }

    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(stageEl)
    resize.observe(copyEl)
    resize.observe(document.body)
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", schedule, { passive: true })
    const image = still.current
    image?.addEventListener("load", schedule)

    void createFrameSource(schedule).then((created) => {
      if (disposed) return created.destroy()
      source = created
      if (warmed) source.warm()
      lastP = Number.NaN
      schedule()
    })

    return () => {
      disposed = true
      render.current = () => {}
      cancelAnimationFrame(raf)
      resize.disconnect()
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", schedule)
      image?.removeEventListener("load", schedule)
      source?.destroy()
      glow?.destroy()
    }
  }, [])

  return (
    <div
      ref={track}
      className="relative"
      // The stage's own height, plus the scroll it stays pinned for.
      style={{ height: `calc((100lvh - var(--nav-height, 4rem)) * ${1 + STAGE_SCROLL})` }}
    >
      <div
        ref={stage}
        className="sticky top-[var(--nav-height,4rem)] h-[calc(100lvh-var(--nav-height,4rem))] overflow-hidden bg-white [container-type:size]"
      >
        <canvas ref={sky} aria-hidden className="absolute inset-0 size-full" />
        <div ref={niaBox} aria-hidden className="pointer-events-none absolute inset-0 opacity-0">
          <canvas ref={niaCanvas} className="size-full" />
        </div>
        <Image
          ref={still}
          src={cinemaUrl("start.webp")}
          width={CINEMA_CROP.width}
          height={CINEMA_CROP.height}
          alt=""
          unoptimized
          loading="eager"
          fetchPriority="high"
          className="pointer-events-none absolute select-none [--hero-start-h:var(--start-side)] max-lg:portrait:[--hero-start-h:var(--start-narrow)]"
          style={START_STYLE}
        />
        {/* Behind the phone and hand, so they always stay in front of the cards. */}
        {layout && <AppRow register={registerRow} layout={layout} />}
        <canvas ref={canvas} role="img" aria-label={PHONE_LABEL} className="absolute inset-0 size-full" />

        {/* Centred in the first screen, as the page has always opened; the scroll carries it away. */}
        <div
          ref={copy}
          className="absolute inset-x-0 z-10 mx-auto w-full max-w-6xl -translate-y-1/2 px-4 text-center sm:px-6 lg:px-8"
          style={{ top: `calc(${FIRST_SCREEN} / 2)` }}
        >
          <Copy />
        </div>

        {layout && <Captions register={registerCaption} layout={layout} />}
      </div>
    </div>
  )
}

type RowPart = "card" | "label"

/**
 * The app row (Figma 10807:8689…8869): NIA and Pix left of the phone, Qix and Trax right of it,
 * each card its exported picture with its label above it, as on the design board. Hidden until
 * the scroll brings it in (see rowCardAt).
 */
function AppRow({ register, layout }: { register: Register<RowPart>; layout: Layout }) {
  const boxes = rowLayout(layout)
  return (
    <div className="pointer-events-none absolute inset-0">
      {ROW_CARDS.map((card, k) => {
        const box = boxes[card.key]
        return (
          <div
            key={card.key}
            ref={register(k, "card")}
            className="absolute will-change-transform"
            style={{ left: box.left, top: box.top, width: box.width, height: box.height, visibility: "hidden", opacity: 0 }}
          >
            <p
              ref={register(k, "label")}
              className="absolute -top-7 left-0 text-xs font-medium tracking-[0.02em] text-[#8a8a8e] uppercase lg:text-sm"
              style={{ opacity: 0 }}
            >
              {card.label}
            </p>
            <Image
              src={card.src}
              alt={card.alt}
              width={1308}
              height={Math.round(1308 / ROW_CARD_ASPECT)}
              sizes={`${Math.ceil(box.width)}px`}
              className="size-full object-cover shadow-[0_18px_40px_-18px_rgb(0_0_0/0.28)]"
              style={{ borderRadius: box.width * ROW_CARD_RADIUS }}
            />
          </div>
        )
      })}
    </div>
  )
}

/**
 * The chapter captions during the tour, one line at a time: the left line rises in, holds and
 * rises out, then the right line does the same (see captionAt). Beside the phone on wide
 * screens; above it on narrow ones.
 */
function Captions({ register, layout }: { register: Register<CaptionPart>; layout: Layout }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
      {CHAPTERS.map((chapter, k) => {
        const nia = "nia" in chapter && chapter.nia
        const twoLine = "twoLine" in chapter && chapter.twoLine
        const leftLine = (
          <Marked
            text={chapter.left}
            mark={chapter.mark}
            nia={!!nia}
            twoLine={!!twoLine}
            markRef={register(k, "mark")}
            starRef={register(k, "star")}
          />
        )
        const rootRef = register(k, "root")
        const leftRef = register(k, "left")
        const rightRef = register(k, "right")
        if (layout.side) {
          return (
            <div key={chapter.label} ref={rootRef} className="absolute inset-0" style={{ visibility: "hidden" }}>
              <div className="absolute top-1/2 left-[6%] w-[28%] -translate-y-1/2 text-left">
                <p
                  ref={leftRef}
                  className="text-2xl leading-tight font-bold tracking-[-0.04em] text-balance text-(--hero-ink,#3f3f42) lg:text-5xl"
                  style={{ opacity: 0 }}
                >
                  {leftLine}
                </p>
              </div>
              <div className="absolute top-1/2 right-[6%] w-[22%] -translate-y-1/2 text-left">
                <p
                  ref={rightRef}
                  className="text-2xl leading-tight font-semibold tracking-[-0.04em] text-balance text-(--hero-ink,#3f3f42) lg:text-5xl"
                  style={{ opacity: 0 }}
                >
                  {chapter.right}
                </p>
              </div>
            </div>
          )
        }
        // The two lines never show at once, so here they take turns in the one place.
        return (
          <div
            key={chapter.label}
            ref={rootRef}
            className="absolute inset-x-5 top-0 grid place-items-center text-center"
            style={{ height: layout.tour.top, visibility: "hidden" }}
          >
            <p
              ref={leftRef}
              className="[grid-area:1/1] text-2xl leading-tight font-bold tracking-[-0.04em] text-balance text-(--hero-ink,#3f3f42) sm:text-3xl"
              style={{ opacity: 0 }}
            >
              {leftLine}
            </p>
            <p
              ref={rightRef}
              // The same size and ink as the left line; a lighter weight, as the second line.
              className="[grid-area:1/1] text-2xl leading-tight font-semibold tracking-[-0.04em] text-balance text-(--hero-ink,#3f3f42) sm:text-3xl"
              style={{ opacity: 0 }}
            >
              {chapter.right}
            </p>
          </div>
        )
      })}
    </div>
  )
}

/** NIA's four-pointed star (as in the format tabs), inlined so it can take the gradient. */
function NiaStar() {
  return (
    <svg aria-hidden className="size-full" viewBox="0 0 7.023 7.023" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hero-nia-star" x1="0" y1="0" x2="7" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="3.11%" stopColor="#4d90fd" />
          <stop offset="93.93%" stopColor="#af75ff" />
        </linearGradient>
      </defs>
      <path
        d="M3.405.089a.112.112 0 01.213 0l.502 2.727a.112.112 0 00.087.087l2.727.502a.112.112 0 010 .213l-2.727.502a.112.112 0 00-.087.087l-.502 2.727a.112.112 0 01-.213 0l-.502-2.727a.112.112 0 00-.087-.087L.089 3.618a.112.112 0 010-.213l2.727-.502a.112.112 0 00.087-.087L3.405.089z"
        fill="url(#hero-nia-star)"
      />
    </svg>
  )
}

/** A caption line with its `mark` picked out: dailymattr blue, or NIA's gradient and star. */
function Marked({
  text,
  mark,
  nia,
  twoLine,
  markRef,
  starRef,
}: {
  text: string
  mark: string
  nia: boolean
  twoLine: boolean
  markRef: Ref<HTMLSpanElement>
  starRef: Ref<HTMLSpanElement>
}) {
  const at = text.indexOf(mark)
  if (at < 0) return text
  const before = text.slice(0, at)
  // NIA's line breaks after the mark, so the space there goes; elsewhere it stays ("100 daily…").
  const rest = text.slice(at + mark.length)
  const after = nia ? rest.trimStart() : rest
  // Two-line chapters break after the first sentence ("No wait." / "Just watch.").
  const split = twoLine && !nia ? before.lastIndexOf(". ") : -1
  return (
    <>
      {split >= 0 ? (
        <>
          {before.slice(0, split + 1)}
          <br />
          {before.slice(split + 2)}
        </>
      ) : (
        before
      )}
      {nia ? (
        <span ref={markRef} className={cn("relative inline-block origin-center", NIA_GRADIENT)} style={{ opacity: 0, transform: "scale(0)" }}>
          {mark}
          <span
            ref={starRef}
            className="absolute -top-[0.15em] -right-[0.6em] block size-[0.5em] origin-center"
            style={{ transform: "scale(0)" }}
          >
            <NiaStar />
          </span>
        </span>
      ) : (
        <span className="text-(--hero-mark,#3979ff)">{mark}</span>
      )}
      {nia && <br />}
      {after}
    </>
  )
}

/**
 * With reduced motion: the headline and the phone on the Home screen, still,
 * with nothing pinned or scrubbed.
 */
function StillHero() {
  // The phone's centre and how far down the hand to show, in source pixels.
  const centre = phoneCenterInCrop(CINEMA_STILL_FRAME - CINEMA_FIRST_FRAME) / CINEMA_CROP.width
  const shown = 824
  return (
    <section className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-[7svh] text-center sm:px-6 lg:px-8">
      <Copy />
      <div className="relative mt-10 h-[min(70svh,120vw)] w-full overflow-hidden">
        <Image
          src={cinemaUrl("still.webp")}
          width={CINEMA_CROP.width}
          height={CINEMA_CROP.height}
          alt={PHONE_LABEL}
          unoptimized
          loading="eager"
          className="absolute top-0 left-1/2 w-auto max-w-none"
          style={{ height: `${(CINEMA_CROP.height / shown) * 100}%`, transform: `translateX(${-centre * 100}%)` }}
        />
      </div>
    </section>
  )
}
