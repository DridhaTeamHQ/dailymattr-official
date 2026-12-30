"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { Play } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"
import { SiteVideo } from "@/components/shared/site-video"
import { fromSoundToggle, setVideosMuted, SoundToggle, useVideosMuted } from "@/components/shared/sound-toggle"
import { VideoProgress } from "@/components/shared/video-progress"
import type { VideoAsset } from "@/lib/videos"

export type GalleryItem = {
  id: string
  category: string
  title: string
  /** Local image path, e.g. "/explainers/money.jpg". Leave empty for the placeholder. */
  image?: string
  /** An entry from lib/videos.ts (or a URL). Plays, with sound when allowed, while the panel is active. */
  video?: VideoAsset | string
}

/** Clip that only plays (with sound, when allowed) while its panel is the active one. */
function GalleryVideo({
  src,
  active,
  playing,
  sound,
  onSoundBlocked,
  loop,
  onEnded,
}: {
  src: VideoAsset | string
  /** The open panel: shown in colour (others are greyscale), whether or not it is playing. */
  active: boolean
  playing: boolean
  sound: boolean
  onSoundBlocked: () => void
  loop: boolean
  onEnded: () => void
}) {
  return (
    <SiteVideo
      video={src}
      playing={playing}
      sound={playing && sound}
      onSoundBlocked={onSoundBlocked}
      loop={loop}
      onEnded={onEnded}
      className={cn(
        "absolute inset-0 size-full object-cover transition-[filter] duration-500",
        !active && "grayscale"
      )}
    />
  )
}

// power3.out - the easing React Bits' Accordion Gallery uses.
const EASE = [0.215, 0.61, 0.355, 1] as const
// Width ÷ height of the active panel: 1920 × 1080 (16:9).
const ACTIVE_RATIO = 1920 / 1080
// Width of an inactive panel as a fraction of the active one. Kept small so the open 16:9
// panel takes most of the row and the row stays tall; the closed panels are slim strips.
const INACTIVE_SCALE = 0.09
// Tallest the panels may get, as a fraction of the window height.
const MAX_HEIGHT_VH = 0.7
// How much of the panels must have scrolled into view before the first one starts playing, and
// how much must still show below the nav, on the way past, for it to keep playing.
const START_VISIBLE = 0.4
const STOP_VISIBLE = 0.6

/**
 * Accordion gallery adapted from React Bits (reactbits.dev/components/accordion-gallery):
 * the open panel grows while the others tilt away in 3D and dim. Scrolling to the gallery
 * opens the first panel and plays it; when its clip ends the next one opens and plays, and so
 * on round. Hovering, focusing or tapping a panel jumps to it, and the run carries on from there.
 * Below md it becomes a horizontal scroll strip.
 */
export function AccordionGallery({
  items,
  defaultIndex = null,
  activeGrow = 3,
  tilt = 8,
  className,
}: {
  items: GalleryItem[]
  /** Panel open on load; null (the default) keeps every panel closed until the gallery is scrolled to. */
  defaultIndex?: number | null
  /** flex-grow of the active panel (others are 1) below md; from md the 16:9 sizing applies. */
  activeGrow?: number
  /** Degrees inactive panels rotate away from the active one. */
  tilt?: number
  className?: string
}) {
  // Which panel is open; null = all closed (before the gallery is first scrolled to).
  const [active, setActive] = React.useState<number | null>(defaultIndex)
  // The active video plays with sound, unless the visitor muted it with the corner button
  // (SoundToggle). Browsers refuse unmuted autoplay until the visitor has clicked, tapped or
  // pressed a key on the page, so until then it plays muted (`blocked`) and the first such
  // interaction anywhere turns the sound on.
  const [blocked, setBlocked] = React.useState(false)
  const userMuted = useVideosMuted()
  const soundOn = !blocked && !userMuted
  const onSoundBlocked = React.useCallback(() => setBlocked(true), [])
  const toggleSound = () => {
    setBlocked(false)
    setVideosMuted(soundOn)
  }
  React.useEffect(() => {
    if (!blocked) return
    const unblock = (e: Event) => {
      if (!fromSoundToggle(e)) setBlocked(false)
    }
    const events = ["pointerdown", "keydown", "touchstart"] as const
    events.forEach((e) => window.addEventListener(e, unblock, { capture: true }))
    return () => events.forEach((e) => window.removeEventListener(e, unblock, { capture: true }))
  }, [blocked])

  const reduceMotion = useReducedMotion()

  // Touch screens emulate mouse events on tap; there only the tap itself opens a panel.
  const [canHover, setCanHover] = React.useState(true)
  React.useEffect(() => {
    const mq = window.matchMedia("(hover: hover)")
    const update = () => setCanHover(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  // Where the mouse last was. Panels also slide under a resting mouse (while scrolling, or as
  // the run moves on), which fires mouseenter too; only a mouse that really moved opens one.
  // mousemove comes after mouseenter, so in the handler this is still the previous position.
  const mouse = React.useRef<{ x: number; y: number } | null>(null)
  React.useEffect(() => {
    const track = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener("mousemove", track, { passive: true })
    return () => window.removeEventListener("mousemove", track)
  }, [])
  const onPanelEnter = (i: number, e: React.MouseEvent) => {
    const last = mouse.current
    if (canHover && last && (last.x !== e.clientX || last.y !== e.clientY)) setActive(i)
  }

  // From md up, every panel shares one height H. The active panel is 16:9 (H × ACTIVE_RATIO
  // wide) and each inactive one INACTIVE_SCALE of that, so the row fills the available width.
  // If that makes H taller than MAX_HEIGHT_VH of the window, H is capped; the row still runs
  // gutter to gutter, so the panels widen a little past their shape and the clips crop to fill.
  // Widths go through flex-grow (active INACTIVE_SCALE⁻¹, others 1) so open/close animates.
  const listRef = React.useRef<HTMLDivElement>(null)

  // Play once a good part of the panels is on screen, and stop when the page has moved on to
  // what follows (they are sliding away under the nav). The first time, the first panel opens.
  const [inView, setInView] = React.useState(false)
  React.useEffect(() => {
    const check = () => {
      const panel = listRef.current?.firstElementChild?.firstElementChild
      if (!panel) return
      const { top, bottom, height } = panel.getBoundingClientRect()
      const nav = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0
      const shown = height ? (Math.min(bottom, window.innerHeight) - Math.max(top, nav)) / height : 0
      const leaving = top < nav
      if (shown >= (leaving ? STOP_VISIBLE : START_VISIBLE)) {
        setInView(true)
        if (!reduceMotion) setActive((current) => current ?? 0)
      } else if (leaving || shown <= 0) setInView(false)
    }
    check()
    window.addEventListener("scroll", check, { passive: true })
    window.addEventListener("resize", check)
    return () => {
      window.removeEventListener("scroll", check)
      window.removeEventListener("resize", check)
    }
  }, [reduceMotion])

  // Held by the pause button under the row; choosing a panel or dot plays again.
  const [paused, setPaused] = React.useState(false)
  const running = inView && !paused
  const videoAt = (i: number) => listRef.current?.children[i]?.querySelector("video")

  /** Panel `i`'s clip has finished: open the next one (after the last, the first), from its start. */
  const playNext = (i: number) => {
    if (i !== active) return
    const next = (i + 1) % items.length
    // The finished clip rewinds too, so its closed panel shows the opening shot, not the end card.
    for (const n of [i, next]) {
      const video = videoAt(n)
      if (video) video.currentTime = 0
    }
    setActive(next)
  }

  /** A dot was chosen: open its panel and play the clip from the start. */
  const jumpTo = (i: number) => {
    const video = videoAt(i)
    if (video) video.currentTime = 0
    setPaused(false)
    setActive(i)
  }

  const [layout, setLayout] = React.useState<{ height: number } | null>(null)
  React.useLayoutEffect(() => {
    const list = listRef.current
    const parent = list?.parentElement
    if (!list || !parent) return
    const measure = () => {
      if (window.innerWidth < 768) return setLayout(null)
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0
      const gaps = gap * (items.length - 1)
      // The parent's width, not the list's: the list's own width is what we constrain.
      const free = parent.clientWidth - gaps
      const units = 1 + (items.length - 1) * INACTIVE_SCALE // row width in active-panel widths
      const height = Math.min(free / (ACTIVE_RATIO * units), window.innerHeight * MAX_HEIGHT_VH)
      setLayout({ height })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(parent)
    window.addEventListener("resize", measure)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [items.length])
  const grow = layout ? 1 / INACTIVE_SCALE : activeGrow

  // On the mobile strip, bring the panel that was just opened into view once it has widened.
  React.useEffect(() => {
    if (active === null || window.innerWidth >= 768) return
    const list = listRef.current
    const panel = list?.children[active] as HTMLElement | undefined
    // Scroll only the strip (not the page): scrollIntoView would also move the page.
    const t = window.setTimeout(() => {
      if (!list || !panel) return
      const left = list.scrollLeft + panel.getBoundingClientRect().left - list.getBoundingClientRect().left
      list.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" })
    }, 350)
    return () => window.clearTimeout(t)
  }, [active, reduceMotion])
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.6, ease: EASE }

  const onKeyDown = (i: number, e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + items.length) % items.length
    setActive(next)
    ;(e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus()
  }

  return (
    <>
      <div
        ref={listRef}
        role="list"
        aria-label="Explainer gallery"
        style={
          layout
            ? ({ "--panel-h": `${layout.height}px` } as React.CSSProperties)
            : undefined
        }
        className={cn(
          "@container mx-auto flex w-full gap-3 sm:gap-2 lg:gap-3 perspective-[87.5rem] max-md:snap-x max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          className
        )}
      >
        {items.map((item, i) => {
          const isActive = i === active
          const rotateY = active === null || isActive ? 0 : i < active ? tilt : -tilt

          return (
            <motion.div
              key={item.id}
              role="listitem"
              tabIndex={0}
              aria-current={isActive || undefined}
              initial={false}
              animate={{ flexGrow: isActive ? grow : 1 }}
              transition={transition}
              onMouseEnter={(e) => onPanelEnter(i, e)}
              onFocus={() => setActive(i)}
              onClick={() => {
                setPaused(false)
                setActive(i)
              }}
              onKeyDown={(e) => onKeyDown(i, e)}
              // Below md (a horizontal scroll strip) the open panel widens to the full strip at
              // 16:9; closed panels are narrow portrait tiles. Phones (Figma 10111:6751): every
              // tile, open or not, is a 200 × 296 portrait card, the clip cropped to fill it.
              className={cn(
                "group flex min-w-0 basis-0 flex-col gap-3 outline-none max-md:flex-none max-md:grow-0! max-md:snap-start max-md:transition-[width] max-md:duration-500 max-md:ease-out",
                isActive ? "max-md:w-[100cqw]" : "max-md:w-28",
                "max-sm:w-50!"
              )}
            >
              <motion.div
                initial={false}
                animate={{ rotateY }}
                transition={transition}
                className="relative h-[var(--panel-h,max(18rem,33cqw))] overflow-hidden rounded-xl bg-placeholder transform-3d group-focus-visible:ring-3 group-focus-visible:ring-ring/50 max-md:h-[calc(100cqw*9/16)] max-md:transform-none! max-sm:h-74! max-sm:rounded-2xl"
              >
                {item.video ? (
                  <GalleryVideo
                    src={item.video}
                    active={isActive}
                    playing={isActive && running}
                    sound={soundOn}
                    onSoundBlocked={onSoundBlocked}
                    loop={items.length === 1}
                    onEnded={() => playNext(i)}
                  />
                ) : item.image && (
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 30vw, 176px"
                    className={cn(
                      "object-cover transition-[filter] duration-500",
                      !isActive && "grayscale"
                    )}
                  />
                )}
                {/* Dim inactive panels */}
                <div
                  className={cn(
                    "absolute inset-0 bg-foreground transition-opacity duration-500",
                    isActive ? "opacity-0" : "opacity-15"
                  )}
                />
                <span
                  className={cn(
                    "absolute top-1/2 left-1/2 flex size-12 -translate-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm lg:size-14 transition-[transform,opacity] duration-300 group-hover:scale-110",
                    item.video && isActive && running && "opacity-0"
                  )}
                >
                  <Play className="size-4 fill-current" />
                </span>
                {/* Mute / unmute in the corner while the open panel plays */}
                {item.video && isActive && running && <SoundToggle muted={!soundOn} onToggle={toggleSound} />}
              </motion.div>

              {/* Figma shows the category only; the title stays for screen readers */}
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm leading-5 font-semibold text-black sm:text-md lg:truncate">
                  <Link href={`/watch/${item.id}`} prefetch={false} aria-label={`${item.category} — ${item.title}`}
                    onClick={(event) => event.stopPropagation()}>
                    {item.category}
                  </Link>
                </p>
                <p className="sr-only">{item.title}</p>
              </div>
            </motion.div>
          )
        })}
      </div>
      {items.length > 1 && (
        <VideoProgress
          className="mt-6 sm:mt-8"
          labels={items.map((item) => item.category)}
          active={active ?? 0}
          getVideo={() => videoAt(active ?? 0)}
          paused={paused}
          onPausedChange={setPaused}
          onSelect={jumpTo}
        />
      )}
    </>
  )
}
