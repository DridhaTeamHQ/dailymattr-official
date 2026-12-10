"use client"

import "lenis/dist/lenis.css"
import type Lenis from "lenis"
import { ReactLenis, useLenis } from "lenis/react"
import { useReducedMotion } from "motion/react"
import { useEffect } from "react"

/** Seconds each wheel step takes to get up to speed (see easeIn). */
const EASE_IN = 0.08
/**
 * How far (px) a glide from rest has to go to be eased in: a mouse-wheel notch (65 px here). A
 * trackpad starts with a stream of steps of a few px, smooth already: easing those would only lag.
 */
const NOTCH = 30

/**
 * Eased, inertia-style page scrolling. Wheel and trackpad input glides to a stop instead of
 * jumping, and each wheel step travels a little less, so scroll-linked animations (like the
 * hero video) play out more slowly. Each step also eases in rather than setting off at full
 * speed (see easeIn). The page still scrolls natively underneath, so `useScroll`, sticky
 * elements and anchors keep working. Off for reduced-motion users.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion()

  if (reduceMotion) return <>{children}</>

  return (
    <ReactLenis
      root
      options={{
        lerp: 0.055, // lower = smoother, longer glide
        wheelMultiplier: 0.65, // each wheel step moves 65% of the usual distance
        touchMultiplier: 1,
        smoothWheel: true,
      }}
    >
      <EaseIn />
      {children}
    </ReactLenis>
  )
}

/** Applies easeIn to the page's Lenis. */
function EaseIn() {
  const lenis = useLenis()
  useEffect(() => (lenis ? easeIn(lenis) : undefined), [lenis])
  return null
}

/** Lenis's internal glide (lenis 1.3): the parts easeIn uses. */
type Glide = {
  isRunning: boolean
  value: number
  to: number
  lerp?: number
  duration?: number
  onUpdate?: (value: number, completed: boolean) => void
  advance(deltaTime: number): void
  fromTo(from: number, to: number, options: object): void
  stop(): void
}

/** Moves `from` towards `to` as if following it at `rate` (1/s) for `dt` seconds. */
const follow = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)

/**
 * Lenis glides the page towards where the wheel sent it by a share of the distance left on each
 * frame: fastest on the very first frame, so every wheel step sets off with a jolt, felt most when
 * scrolling slowly. This puts a short ease-in in front of that: a lead point heads for the target
 * first (over about EASE_IN), and the page follows the lead. The follow is made quicker by as
 * much, so a step takes as long as before to settle and scroll-linked animations keep their pace.
 * The page never overshoots, and a quick run of steps stays one movement. Only glides that set off
 * with a notch-sized jump are eased (see NOTCH): trackpad scrolling is left as Lenis glides it.
 *
 * Lenis has no option for this, so it wraps Lenis's glide object; if that is missing or has
 * changed shape, Lenis is left as it is. Glides with a fixed duration, or quick enough that
 * there is no jolt to ease, are left to Lenis. Returns a function that undoes it.
 */
function easeIn(lenis: Lenis) {
  const glide = (lenis as unknown as { animate?: Glide }).animate
  if (!glide || typeof glide.advance !== "function" || typeof glide.fromTo !== "function" || typeof glide.value !== "number")
    return
  const { advance, fromTo } = glide
  let lead: number | null = null // where the lead point is; null when not easing in
  let notched = false // whether this glide set off with a notch-sized jump

  glide.fromTo = function (this: Glide, from, to, options) {
    // Mid-glide the lead carries on, so the page keeps its speed; from rest it starts again.
    if (!this.isRunning) {
      lead = null
      notched = Math.abs(to - from) >= NOTCH
    }
    fromTo.call(this, from, to, options)
  }
  glide.advance = function (this: Glide, deltaTime) {
    const pace = this.lerp ? 1 / (this.lerp * 60) : 0 // Lenis's own follow time, in seconds
    if (!this.isRunning || !notched || this.duration || pace <= 2 * EASE_IN) {
      lead = null
      return advance.call(this, deltaTime)
    }
    lead = follow(lead ?? this.value, this.to, 1 / EASE_IN, deltaTime)
    this.value = follow(this.value, lead, 1 / (pace - EASE_IN), deltaTime)
    const completed = Math.abs(this.to - lead) < 0.5 && Math.abs(this.to - this.value) < 0.5
    if (completed) {
      this.value = this.to
      this.stop()
    }
    this.onUpdate?.(this.value, completed)
  }
  return () => {
    glide.advance = advance
    glide.fromTo = fromTo
  }
}
