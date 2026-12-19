"use client"

import { useEffect, useState } from "react"
import { DotLottieReact, type DotLottie } from "@lottiefiles/dotlottie-react"

/**
 * The NIA stage's background: the "Gradient BG" Lottie (LottieFiles), recoloured to NIA's icon
 * (public/home/bento/nia-icon.svg). It loops on its own clock, whatever the scroll; the hero
 * plays it only while NIA's dark shows and pauses it otherwise (see `onReady`).
 */
// Copied from LottieFiles (lottie.host/7aed1a3d-eecf-49e8-bcc2-bb604d88040d/GmjtYDlD2x.json).
const SRC = "/lottie/nia-gradient.json"

/** NIA's colours: its blue (#3979ff), violet glow (#8239ba), highlight (#91b4ff) and a blue-violet between. */
const NIA = {
  blue: [0.224, 0.475, 1],
  violet: [0.51, 0.224, 0.729],
  light: [0.569, 0.706, 1],
  indigo: [0.36, 0.3, 0.86],
} as const

/** The NIA colour for one of the file's colours, by its hue; near-blacks and whites stay. */
function niaColour(r: number, g: number, b: number): readonly number[] {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max < 0.15 || max - min < 0.08) return [r, g, b]
  const d = max - min
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  h = (h * 60 + 360) % 360
  if (h >= 200 && h < 255) return NIA.blue
  if (h >= 255 && h < 330) return NIA.violet
  if (h >= 120 && h < 200) return NIA.light
  return NIA.indigo
}

/** Recolour a colour array in place: [r,g,b(,a)] or a gradient's [offset,r,g,b, …] stops. */
function recolour(values: number[], stops?: number) {
  if (stops === undefined) {
    const [r, g, b] = niaColour(values[0], values[1], values[2])
    values[0] = r
    values[1] = g
    values[2] = b
    return
  }
  for (let i = 0; i < stops; i++) {
    const at = i * 4 + 1
    const [r, g, b] = niaColour(values[at], values[at + 1], values[at + 2])
    values[at] = r
    values[at + 1] = g
    values[at + 2] = b
  }
}

/** Each colour property's values, animated (keyframes) or static. */
function eachValue(property: { a?: number; k?: unknown }, apply: (values: number[]) => void) {
  if (!property || !Array.isArray(property.k)) return
  if (property.a) for (const key of property.k as { s?: number[]; e?: number[] }[]) {
    if (key.s) apply(key.s)
    if (key.e) apply(key.e)
  }
  else apply(property.k as number[])
}

/**
 * The file's Gaussian blurs (sigma 160–207 px) make it a haze; this share of them keeps it soft
 * but with clearly visible shapes and colour, and costs far less to draw.
 */
const BLUR = 0.45

function walk(node: unknown) {
  if (Array.isArray(node)) return node.forEach(walk)
  if (!node || typeof node !== "object") return
  const item = node as Record<string, unknown>
  // A Gaussian blur effect (ty 29): scale its sigma.
  if (item.ty === 29 && Array.isArray(item.ef)) {
    for (const control of item.ef as { nm?: string; v?: { a?: number; k?: unknown } }[]) {
      if (control.nm !== "sigma" || !control.v) continue
      eachValue(control.v, (v) => {
        v[0] *= BLUR
      })
      if (!control.v.a && typeof control.v.k === "number") control.v.k *= BLUR
    }
  }
  if ((item.ty === "fl" || item.ty === "st") && item.c) eachValue(item.c as { k?: unknown }, (v) => recolour(v))
  if ((item.ty === "gf" || item.ty === "gs") && item.g) {
    const gradient = item.g as { p: number; k: { a?: number; k?: unknown } }
    eachValue(gradient.k, (v) => recolour(v, gradient.p))
  }
  for (const value of Object.values(item)) walk(value)
}

/** The file's top-level layers that draw the band along the bottom (see the fetch below). */
const HORIZON = ["Union", "Ellipse 39"]

/** Canvas pixels per CSS px (see renderConfig below). */
const RENDER_SCALE = 0.25

export function NiaLottie({ onReady, className }: { onReady: (player: DotLottie | null) => void; className?: string }) {
  const [data, setData] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(SRC)
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((json: { layers?: { nm?: string }[] }) => {
        // Without the horizon band (the "Union" and "Ellipse 39" layers): the bright blue wave
        // that rose along the bottom edge and spread to the bottom right. The user asked for it
        // to be removed (2026-12-14).
        json.layers = json.layers?.filter((layer) => !HORIZON.includes(layer.nm ?? ""))
        walk(json)
        if (!cancelled) setData(JSON.stringify(json))
      })
      .catch(() => {
        // Without it the stage keeps its own NIA gradient.
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!data) return null
  return (
    <DotLottieReact
      data={data}
      autoplay={false}
      loop
      layout={{ fit: "cover", align: [0.5, 0.5] }}
      // Drawn in software, at a cost set by the canvas's pixels (~100 ms a frame at full size:
      // about 9 fps; 6.6 ms at a quarter). Its shapes are still ~70–90 px soft after BLUR, so a
      // quarter-size canvas scaled up by the browser looks the same and keeps the full rate.
      renderConfig={{ autoResize: true, devicePixelRatio: RENDER_SCALE }}
      dotLottieRefCallback={onReady}
      className={className}
    />
  )
}
