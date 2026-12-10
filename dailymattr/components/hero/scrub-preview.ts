"use client"

import { useEffect } from "react"
import { useMotionValue } from "motion/react"
import { SCRUB_COLUMNS, SCRUB_FRAMES, SCRUB_IMAGE, tourMediaUrl } from "@/lib/hero-tour.mjs"

function drawCell(ctx: CanvasRenderingContext2D, image: HTMLImageElement, cell: number) {
  const { width, height } = ctx.canvas
  ctx.drawImage(image, cell % SCRUB_COLUMNS * width, Math.floor(cell / SCRUB_COLUMNS) * height, width, height, 0, 0, width, height)
}

export function useScrubPreview() {
  const preview = useMotionValue<HTMLImageElement | null>(null)
  useEffect(() => {
    let active = true
    const sheet = new Image()
    sheet.src = tourMediaUrl(SCRUB_IMAGE)
    void sheet.decode().then(() => { if (active) preview.set(sheet) }).catch(() => {})
    return () => { active = false; preview.set(null) }
  }, [preview])
  return preview
}

// During a fast drag, a complete native-resolution screen can be painted while
// the exact frame decodes. Never replace a closer frame with a farther preview.
export function drawScrubPreview(ctx: CanvasRenderingContext2D, image: HTMLImageElement, target: number, painted: number, first: number, end: number) {
  let nearest = painted >= first && painted < end ? Math.abs(target - painted) : Infinity
  let cell = -1
  for (let i = 0; i < SCRUB_FRAMES.length; i++) {
    const frame = SCRUB_FRAMES[i]
    const distance = Math.abs(frame - target)
    if (frame >= first && frame < end && distance < nearest) {
      nearest = distance
      cell = i
    }
  }
  if (cell < 0) return painted
  drawCell(ctx, image, cell)
  return SCRUB_FRAMES[cell]
}
