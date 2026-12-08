"use client"

import { useEffect, useRef, type ComponentProps } from "react"
import { motionValue, useMotionValueEvent, type MotionValue } from "motion/react"

import type { VideoAsset } from "@/lib/videos"

type ScrubVideoProps = Omit<
  ComponentProps<"video">,
  "src" | "poster" | "autoPlay" | "muted" | "loop" | "ref" | "children"
> & {
  video: VideoAsset
  /** 0 → first frame, 1 → last frame. Leave unset to hold the first frame (reduced motion). */
  progress?: MotionValue<number>
  /**
   * Fetch the whole file and scrub it from memory, instead of letting the browser stream it.
   * For phones and tablets: iOS never downloads a paused video's frames on its own (and Low
   * Power Mode refuses the play-and-pause that would make it), so a streamed scrub video stays
   * blank there however far the page scrolls. Only on a client-only render: the server can't
   * know the device, and the markup differs (no <source> children).
   */
  whole?: boolean
  /** Frame rate of the file being scrubbed: a scroll step under half a frame skips the seek. */
  fps?: number
  /** Seconds into the clip that progress 0 shows (skips an opening the scroll shouldn't). */
  start?: number
  /** Seconds into the clip that progress 1 shows. Unset: the end of the clip. */
  end?: number
}

// useMotionValueEvent needs a motion value even when there is no progress to follow.
const fallback = motionValue(0)

/** Page events that count as a user gesture, which lets iOS play a video in Low Power Mode. */
const GESTURES = ["touchstart", "touchend", "pointerdown", "click", "keydown"] as const

/** The last moment worth showing: some browsers show a blank frame at exactly `duration`. */
const lastMoment = (el: HTMLVideoElement) => el.duration - 0.05

/**
 * A video that never plays on its own: its frame is locked to `progress`, so it moves exactly
 * as far as the page scrolls, stops the moment scrolling stops, and runs backwards when
 * scrolling back up. The frame is not eased on top of the scroll: the page's smooth scrolling
 * (Lenis) already glides, and a second glide here made the video trail the page and keep
 * playing after it had stopped. Encode the file with `scrub: true` in
 * scripts/encode-videos.mjs (dense keyframes) so every seek is quick.
 */
export function ScrubVideo({
  video,
  progress,
  whole = false,
  fps = 60,
  start = 0,
  end,
  onLoadedMetadata,
  preload = progress ? "auto" : "metadata",
  ...props
}: ScrubVideoProps) {
  const ref = useRef<HTMLVideoElement>(null)
  // A scroll step that moves the clip by less than half a frame lands on the frame already
  // showing, so it isn't worth a seek.
  const halfFrame = 1 / (2 * fps)
  // Removes the gesture listeners `wake` left waiting, if any.
  const unwake = useRef<() => void>(() => {})
  const target = useRef(0) // seconds the scroll position asks for
  // Seconds last handed to the element. Compared instead of el.currentTime, which Safari may
  // report a hair off what was asked: that would re-seek to the same spot after every seek.
  const asked = useRef(-1)

  const seek = (el: HTMLVideoElement) => {
    asked.current = target.current
    el.currentTime = target.current
  }

  /**
   * Shows the frame the scroll asks for. While the decoder is still busy with the last seek it
   * waits rather than queueing; `onSeeked` calls this again when that seek lands, so the frame
   * always catches up with the latest scroll position, including the one scrolling stopped on.
   */
  const show = () => {
    const el = ref.current
    if (!el || !el.duration || el.seeking) return
    if (Math.abs(asked.current - target.current) >= halfFrame) seek(el)
  }

  /** The clip's time for a scroll progress. */
  const timeAt = (el: HTMLVideoElement, p: number) =>
    start + Math.min(Math.max(p, 0), 1) * (Math.min(end ?? Infinity, lastMoment(el)) - start)

  const seekTo = (p: number) => {
    const el = ref.current
    if (!el || !el.duration) return
    target.current = timeAt(el, p)
    show()
  }

  useMotionValueEvent(progress ?? fallback, "change", seekTo)

  /**
   * iOS Safari only draws a seeked frame once the video has played, so a scrubbed video that
   * never plays stays on its poster (the hero's is all but blank white) however far the page
   * scrolls. A muted play-and-pause wakes the decoder. iOS refuses it without a user gesture in
   * Low Power Mode (and with some autoplay settings), so if it is refused, it is tried again on
   * the visitor's first touch, which scrolling the page always starts with.
   */
  const wake = (el: HTMLVideoElement) => {
    const attempt = () =>
      el.play().then(() => {
        // Back to the frame the scroll asks for.
        el.pause()
        seek(el)
        unwake.current()
      })
    attempt().catch(() => {
      const onGesture = () => void attempt().catch(() => {})
      for (const type of GESTURES)
        window.addEventListener(type, onGesture, {
          capture: true,
          passive: true,
        })
      unwake.current = () => {
        for (const type of GESTURES) window.removeEventListener(type, onGesture, { capture: true })
        unwake.current = () => {}
      }
    })
  }
  useEffect(() => () => unwake.current(), [])

  // React sets `muted` only as a property, never as the attribute, and iOS looks at the
  // attribute before it lets a video play without a gesture.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.defaultMuted = true
    el.muted = true
    el.setAttribute("muted", "")
  }, [])

  // `whole`: download the first source this browser plays and hand the video the downloaded
  // copy. Falls back to streaming that source if the download fails.
  const sourceKey = video.sources.map((s) => s.src).join("|")
  useEffect(() => {
    const el = ref.current
    if (!whole || !el) return
    const playable = video.sources.filter((s) => el.canPlayType(s.type) !== "")
    if (!playable.length) return
    const abort = new AbortController()
    let url = ""
    ;(async () => {
      for (const s of playable) {
        try {
          const res = await fetch(s.src, { signal: abort.signal })
          if (!res.ok) continue
          const blob = await res.blob()
          url = URL.createObjectURL(blob)
          el.src = url
          return
        } catch {
          if (abort.signal.aborted) return
        }
      }
      el.src = playable[0].src
    })()
    return () => {
      abort.abort()
      if (url) URL.revokeObjectURL(url)
    }
    // sourceKey stands in for video.sources, a new array on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [whole, sourceKey])

  return (
    <video
      ref={ref}
      poster={video.poster}
      muted
      playsInline
      // Without progress (reduced motion, or the server render the scrubbed video replaces),
      // only the first frame is ever shown, and the poster is that frame: don't fetch the clip.
      preload={preload}
      disablePictureInPicture
      {...props}
      onSeeked={(e) => {
        props.onSeeked?.(e)
        show()
      }}
      // Once the length is known, jump straight to wherever the page already is (e.g. reload
      // halfway down).
      onLoadedMetadata={(e) => {
        onLoadedMetadata?.(e)
        if (!progress) return
        const el = e.currentTarget
        target.current = timeAt(el, progress.get())
        seek(el)
        if (window.matchMedia("(pointer: coarse)").matches) wake(el)
      }}
    >
      {!whole && video.sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
    </video>
  )
}
