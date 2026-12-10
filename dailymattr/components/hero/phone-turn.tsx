"use client"

import { useEffect, useRef } from "react"
import type { MotionValue } from "motion/react"
import { TURN_FIRST_FRAME as FIRST_FRAME, TURN_LAST_FRAME as LAST_FRAME, tourMediaUrl } from "@/lib/hero-tour.mjs"
import { drawScrubPreview } from "./scrub-preview"

// The encoder packs six cropped, native-resolution RGB frames into each 3×2 sheet.
const WIDTH = 640
const HEIGHT = 928
const PER_SHEET = 6
const LAST_SHEET = (LAST_FRAME - FIRST_FRAME + 1) / PER_SHEET - 1
// Top of the nontransparent phone in each original frame, measured in source pixels.
const TOP = [
  586, 551, 520, 492, 466, 442, 420, 401, 382, 365, 349, 334, 320, 307, 295,
  284, 273, 264, 254, 246, 238, 231, 224, 218, 212, 206, 201, 197, 192, 188,
  184, 181, 178, 175, 173, 170, 168, 166, 164, 163, 162, 161, 160, 160, 159,
  159, 159, 159, 159, 159, 160, 160, 160, 160, 160, 160, 160, 160, 161, 161,
  161, 161, 161, 161, 161, 161, 161, 161, 161, 161, 162, 162, 162, 162, 162,
  162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 162, 163, 163,
]

export function phoneTopAt(seconds: number) {
  const position = Math.max(0, Math.min(TOP.length - 1, seconds * 60 - FIRST_FRAME))
  const lower = Math.floor(position)
  return (TOP[lower] + (TOP[Math.ceil(position)] - TOP[lower]) * (position - lower)) / 1080
}

export function PhoneTurn({ time, covered, waiting, gestureTarget, preview }: {
  time: MotionValue<number>
  covered: MotionValue<boolean>
  waiting: MotionValue<boolean>
  gestureTarget: MotionValue<number | null>
  preview: MotionValue<HTMLImageElement | null>
}) {
  const layer = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = layer.current
    const context = canvas.current?.getContext("2d", { alpha: false })
    if (!element || !context || typeof createImageBitmap !== "function") return

    const sheets = new Map<number, ImageBitmap>()
    const encoded = new Map<number, Promise<Blob>>()
    const decoding = new Set<number>()
    let batch = new AbortController()
    let center: number | null = null
    let painted = -1
    let active = true

    const draw = () => {
      const seconds = time.get()
      // Account for floating-point timestamps at exact frame boundaries.
      const frame = Math.ceil(seconds * 60 - FIRST_FRAME - 1e-7)
      const index = Math.floor(frame / PER_SHEET)
      const inTurn = frame >= 0 && frame <= LAST_FRAME - FIRST_FRAME
      const sheet = inTurn ? sheets.get(index) : undefined
      // Keep the displayed pose if the next sheet is still decoding. Exposing the parked
      // video here would briefly flash the upright phone in the middle of a turn.
      const loading = inTurn && !sheet && decoding.has(index)
      waiting.set(loading)
      const fallback = preview.get()
      if (inTurn && !sheet && fallback && gestureTarget.get() === null) {
        const shown = drawScrubPreview(context, fallback, FIRST_FRAME + frame, painted < 0 ? -1 : FIRST_FRAME + painted, FIRST_FRAME, LAST_FRAME + 1)
        painted = shown - FIRST_FRAME
        context.canvas.style.transform = ""
        element.hidden = false
        covered.set(true)
        return
      }
      if (loading && painted >= 0) return
      if (sheet && frame !== painted) {
        const cell = frame % PER_SHEET
        context.drawImage(sheet, (cell % 3) * WIDTH, Math.floor(cell / 3) * HEIGHT, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT)
      }
      if (sheet) {
        // The first two source poses are 35 px apart. Place the intact frame at the
        // interpolated position, including display updates between source frames.
        const shift = phoneTopAt(seconds) * 1080 - TOP[frame]
        context.canvas.style.transform = `translateY(${shift / HEIGHT * 100}%)`
      }
      painted = sheet ? frame : -1
      if (covered.get() !== !!sheet) {
        element.hidden = !sheet
        covered.set(!!sheet)
      }
    }

    function packet(index: number) {
      let blob = encoded.get(index)
      if (!blob) {
        blob = fetch(tourMediaUrl(`/videos/home-hero-turn/${index}.webp`), { signal: batch.signal, cache: "force-cache" }).then(response => {
          if (!response.ok) throw new Error("Phone turn frames unavailable")
          return response.blob()
        })
        // Some sheets are fetched before they are needed for drawing.
        void blob.catch(() => {})
        encoded.set(index, blob)
      }
      return blob
    }

    async function load(index: number) {
      if (sheets.has(index) || decoding.has(index)) return
      decoding.add(index)
      const { signal } = batch
      try {
        const bitmap = await createImageBitmap(await packet(index))
        if (!active || signal.aborted || center === null || Math.abs(index - center) > 2) {
          bitmap.close()
          return
        }
        sheets.set(index, bitmap)
      } catch {
        // The underlying video remains available when a sheet cannot be loaded.
      } finally {
        if (!signal.aborted) {
          decoding.delete(index)
          if (active) draw()
        }
      }
    }

    function update() {
      // Keep two neighboring sheets ready in each direction. Release decoded images
      // in the chapters, and warm the last sheets just before scrolling back into the turn.
      const next = time.get() > 6 ? null :
        Math.min(LAST_SHEET, Math.max(0, Math.floor((Math.round(time.get() * 60) - FIRST_FRAME) / PER_SHEET)))
      if (next !== center) {
        const direction = next === 0 || (center !== null && next !== null && next > center) ? 1 : -1
        center = next
        for (const [i, bitmap] of sheets) {
          if (center !== null && Math.abs(i - center) <= 2) continue
          bitmap.close()
          sheets.delete(i)
        }
        if (center !== null) {
          for (const offset of [0, 1, -1, 2, -2]) {
            const i = center + offset
            if (i >= 0 && i <= LAST_SHEET) void load(i)
          }
          // Fetch ahead in travel order. Only nearby sheets become large decoded bitmaps.
          for (let i = center + direction * 3; i >= 0 && i <= LAST_SHEET; i += direction) void packet(i)
        } else {
          batch.abort()
          batch = new AbortController()
          encoded.clear()
          decoding.clear()
        }
      }
      draw()
    }

    update()
    const unsubscribe = time.on("change", update)
    const offPreview = preview.on("change", draw)
    return () => {
      active = false
      unsubscribe()
      offPreview()
      batch.abort()
      waiting.set(false)
      for (const bitmap of sheets.values()) bitmap.close()
      element.hidden = true
      covered.set(false)
    }
  }, [time, covered, waiting, gestureTarget, preview])

  return (
    <div ref={layer} hidden aria-hidden="true" className="pointer-events-none absolute inset-0 bg-white">
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} className="absolute"
        style={{ left: `${676 / 1920 * 100}%`, top: `${152 / 1080 * 100}%`, width: `${WIDTH / 1920 * 100}%`, height: `${HEIGHT / 1080 * 100}%` }}
      />
    </div>
  )
}
