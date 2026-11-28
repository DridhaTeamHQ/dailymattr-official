"use client"

import { useEffect, useRef, type ComponentProps } from "react"
import { motionValue, useMotionValueEvent, type MotionValue } from "motion/react"

import type { VideoAsset } from "@/lib/videos"

type ScrubVideoProps = Omit<
  ComponentProps<"video">,
  "src" | "poster" | "preload" | "autoPlay" | "muted" | "loop" | "ref" | "children"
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
}

// useMotionValueEvent needs a motion value even when there is no progress to follow.
const fallback = motionValue(0)

/**
 * Half a frame of a 60 fps clip. A scroll step that moves the clip by less than this lands on
 * the frame already showing, so it isn't worth a seek.
 */
const HALF_FRAME = 1 / 120

/**
 * A video that never plays on its own: its frame is locked to `progress`, so it moves exactly
 * as far as the page scrolls, stops the moment scrolling stops, and runs backwards when
 * scrolling back up. The frame is not eased on top of the scroll: the page's smooth scrolling
 * (Lenis) already glides, and a second glide here made the video trail the page and keep
 * playing after it had stopped. Encode the file with `scrub: true` in
 * scripts/encode-videos.mjs (dense keyframes) so every seek is quick.
 */
export function ScrubVideo({ video, progress, whole = false, onLoadedMetadata, ...props }: ScrubVideoProps) {
  const ref = useRef<HTMLVideoElement>(null)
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
    if (Math.abs(asked.current - target.current) >= HALF_FRAME) seek(el)
  }

  const seekTo = (p: number) => {
    const el = ref.current
    if (!el || !el.duration) return
    // Stop just short of the end: some browsers show a blank frame at exactly `duration`.
    target.current = Math.min(Math.max(p, 0), 1) * (el.duration - 0.05)
    show()
  }

  useMotionValueEvent(progress ?? fallback, "change", seekTo)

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
      preload={progress ? "auto" : "metadata"}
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
        target.current = Math.min(Math.max(progress.get(), 0), 1) * (el.duration - 0.05)
        seek(el)
        // Phones (iOS Safari above all) may not draw a seeked frame of a video that has never
        // played, leaving the poster up while the page scrolls. A muted play-and-pause wakes
        // the decoder; if it's refused (e.g. Low Power Mode), the downloaded copy (`whole`)
        // still shows each seeked frame.
        if (window.matchMedia("(pointer: coarse)").matches) {
          el.play()
            .then(() => {
              el.pause()
              seek(el)
            })
            .catch(() => {})
        }
      }}
    >
      {!whole && video.sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
    </video>
  )
}
