"use client"

import { useEffect, useRef } from "react"
import { Pause, Play } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * The playback bar under a run of videos: a dot for each one, the current one stretched into a
 * bar that fills as it plays, and a pause button beside them. Clicking a dot jumps to its video.
 */
export function VideoProgress({
  labels,
  active,
  getVideo,
  paused,
  onPausedChange,
  onSelect,
  className,
}: {
  /** One name per video, for screen readers. */
  labels: string[]
  active: number
  /** The current video's element; read every frame, so it may change or be missing. */
  getVideo: () => HTMLVideoElement | null | undefined
  paused: boolean
  onPausedChange: (paused: boolean) => void
  onSelect: (index: number) => void
  className?: string
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const getVideoRef = useRef(getVideo)
  useEffect(() => {
    getVideoRef.current = getVideo
  })

  // The fill follows the video frame by frame, straight to the DOM, only while on screen.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let frame = 0
    const tick = () => {
      const video = getVideoRef.current()
      const done = video && video.duration > 0 ? Math.min(1, video.currentTime / video.duration) : 0
      if (fillRef.current) fillRef.current.style.transform = `translateX(${(done - 1) * 100}%)`
      frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(tick)
    })
    observer.observe(root)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div ref={rootRef} className={cn("flex w-full items-center justify-center gap-3 sm:gap-4", className)}>
      <div className="flex h-12 items-center rounded-full bg-[#e8e8ed] px-4 sm:h-14">
        {labels.map((label, i) => {
          const current = i === active
          return (
            // The button is wider and taller than its dot, so it is easy to hit.
            <button
              key={label}
              type="button"
              aria-label={`Play ${label}`}
              aria-current={current || undefined}
              onClick={() => onSelect(i)}
              className="group/dot flex h-full cursor-pointer items-center rounded-full px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                className={cn(
                  "relative block h-2 overflow-hidden rounded-full bg-[#86868b] transition-[width,background-color] duration-500 ease-out motion-reduce:transition-none",
                  current ? "w-12" : "w-2 group-hover/dot:bg-[#1d1d1f]"
                )}
              >
                {current && (
                  <span
                    ref={fillRef}
                    className="absolute inset-0 rounded-full bg-[#1d1d1f]"
                    style={{ transform: "translateX(-100%)" }}
                  />
                )}
              </span>
            </button>
          )
        })}
      </div>
      {/* With reduced motion the videos never play, so there is nothing to pause. */}
      <button
        type="button"
        aria-label={paused ? "Play videos" : "Pause videos"}
        onClick={() => onPausedChange(!paused)}
        className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#e8e8ed] text-[#1d1d1f] outline-none transition-colors hover:bg-[#dedee3] focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:hidden sm:size-14"
      >
        {paused ? (
          <Play className="size-5 translate-x-px fill-current" aria-hidden />
        ) : (
          <Pause className="size-5 fill-current" strokeWidth={1} aria-hidden />
        )}
      </button>
    </div>
  )
}
