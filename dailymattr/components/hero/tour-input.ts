"use client"

import { useEffect, type RefObject } from "react"
import type Lenis from "lenis"
import type { MotionValue } from "motion/react"
import { CHAPTERS, LAST_CUE_Y, OPENING_STOP, START, TOUR_STOPS, yAtTime } from "./hero-chapters"

const STOPS = [START, OPENING_STOP, ...TOUR_STOPS.slice(1)]
const OFFSETS = STOPS.map(yAtTime)
const FIRST_PIX = STOPS.findIndex(stop => stop >= CHAPTERS[1].start)
const LAST_PIX = STOPS.findIndex(stop => stop >= CHAPTERS[2].start) - 1
const LAST = STOPS.length - 1
const TOUCH_DISTANCE = 120
const MAX_AHEAD = 2
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
function cueAtY(y: number) {
  const upper = OFFSETS.findIndex(end => y <= end)
  if (upper < 0) return LAST
  if (upper === 0) return 0
  const start = OFFSETS[upper - 1]
  return upper - 1 + (y - start) / (OFFSETS[upper] - start)
}

// A decoded timestamp can be a fraction of one frame off the authored cue.
function cueAtTime(seconds: number) {
  const frame = Math.round(seconds * 60)
  const exact = STOPS.findIndex(stop => Math.round(stop * 60) === frame)
  return exact >= 0 ? exact : cueAtY(yAtTime(seconds))
}

type Drag = {
  x: number; y: number; since: number; pix: boolean
  axis?: "x" | "y"; direction: number; origin: number; pending: number
  anchor: number; peak: number; travel: number; homeStep: number | null
}

/** Gestures express a destination. The playback clock owns every displayed frame. */
export function useTourInput(root: RefObject<HTMLDivElement | null>, lenis: Lenis | undefined, shown: MotionValue<number>, gestureTarget: MotionValue<number | null>) {
  useEffect(() => {
    let accumulated = 0
    let lastWheel = 0
    let lastStep = -Infinity
    let wheelDirection = 0
    let lastDelta = 0
    let inTail = false
    let wheelAxis: "x" | "y" = "y"
    let homeWheel: { step: number; y: number; discrete: boolean; travel: number; peak: number } | null = null
    let wheelEnd = 0
    let touch: Drag | null = null
    let verifyScroll = 0
    let nativeReturnUntil = 0

    function clearHomeWheel() {
      window.clearTimeout(wheelEnd)
      homeWheel = null
    }

    function trackNativeReturn() {
      nativeReturnUntil = performance.now() + 200
    }

    function pointerDown(event: PointerEvent) {
      const page = document.documentElement
      if (event.button === 0 && (event.clientX >= page.clientWidth + page.clientLeft || event.clientX < page.clientLeft)) {
        clearHomeWheel()
        nativeReturnUntil = 0
        gestureTarget.set(null)
      }
    }

    // Some native scrollbars keep their pointer events in browser chrome.
    // Confirm an external movement against the actual window on the next paint.
    // A coalesced notification from an earlier touch target cannot start a seek.
    function scroll() {
      // A wheel/touch gesture can begin below the tour and coast back inside
      // before the browser delivers another cancelable input event. Its motion
      // inside the pin still belongs to the playback clock.
      if (performance.now() < nativeReturnUntil) {
        trackNativeReturn()
        if (window.scrollY <= LAST_CUE_Y) gestureTarget.set(window.scrollY)
        return
      }
      const expected = gestureTarget.get()
      if (expected === null || touch?.axis || Math.abs(window.scrollY - expected) <= 1 || verifyScroll) return
      verifyScroll = requestAnimationFrame(() => {
        verifyScroll = 0
        if (!touch?.axis && expected === gestureTarget.get() && Math.abs(window.scrollY - expected) > 1) gestureTarget.set(null)
      })
    }

    function inTour(target: EventTarget | null, allowActionSwipe: boolean) {
      if (!root.current || window.scrollY > LAST_CUE_Y + 1 || document.querySelector('[aria-modal="true"]')) return false
      if (!(target instanceof Element)) return true
      if (target.closest("input,textarea,select,[contenteditable=true],[data-lenis-prevent],nav,dialog")) return false
      const action = target.closest("a,button")
      return !action || (allowActionSwipe && root.current.parentElement?.contains(action))
    }

    function overPix(target: EventTarget | null) {
      const cue = cueAtTime(shown.get())
      return cue >= FIRST_PIX && cue <= LAST_PIX && target instanceof Node && root.current?.contains(target) === true
    }

    function inputCue() {
      // The thumb can lie between stops even when the nearest complete card
      // is already painted. The first gesture finishes that partial interval.
      return gestureTarget.get() === null ? cueAtY(window.scrollY) : cueAtTime(shown.get())
    }

    function nativeExit(direction: number) {
      return direction < 0 ? window.scrollY <= 0 :
        window.scrollY >= LAST_CUE_Y - 1 && cueAtTime(shown.get()) === LAST
    }

    function request(cue: number, horizontal: boolean) {
      const at = inputCue()
      nativeReturnUntil = 0
      // Initial turn and queued chapters share one target. Rapid gestures can
      // ask for two stops ahead; reversing discards the old forward request.
      const lower = Math.max(horizontal ? FIRST_PIX : 0, Math.ceil(at) - MAX_AHEAD)
      const upper = Math.min(horizontal ? LAST_PIX : LAST, Math.floor(at) + MAX_AHEAD)
      const dest = clamp(cue, lower, upper)
      const index = Math.floor(dest)
      const y = Math.round(OFFSETS[index] + (OFFSETS[Math.ceil(dest)] - OFFSETS[index]) * (dest - index))
      if (gestureTarget.get() === y && window.scrollY === y) return
      gestureTarget.set(y)
      if (lenis) lenis.scrollTo(y, { immediate: true })
      else window.scrollTo({ top: y, behavior: "instant" })
    }

    function advance(direction: number, horizontal = false) {
      if (!horizontal && nativeExit(direction)) return false
      const at = inputCue()
      const current = gestureTarget.get()
      const ahead = current === null ? at : cueAtY(current)
      const from = direction > 0 ? Math.floor(at) : Math.ceil(at)
      const next = (direction * (ahead - at) > 0.01 ? Math.round(ahead) : from) + direction
      request(next, horizontal)
      return true
    }

    function homeStep(direction: number, from = cueAtY(gestureTarget.get() ?? window.scrollY)) {
      const step = direction > 0 ? Math.floor(from) : Math.ceil(from) - 1
      // Include the calendar-to-cover interval so a single swipe stops on the Pix cover.
      return step >= 0 && step < FIRST_PIX ? step : null
    }

    function wheel(event: WheelEvent) {
      if (window.scrollY > LAST_CUE_Y + 1 && event.deltaY < 0 && !event.ctrlKey && !event.metaKey) trackNativeReturn()
      if (!event.cancelable || event.ctrlKey || event.metaKey || !inTour(event.target, true)) return
      const axis = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? "x" : "y"
      if (axis === "x" && !overPix(event.target)) return
      const movement = axis === "x" ? event.deltaX : event.deltaY
      if (!movement) return
      const direction = Math.sign(movement)
      if (axis === "y" && nativeExit(direction)) return
      const now = performance.now()
      const gap = now - lastWheel
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1
      const delta = Math.abs(movement * scale)
      const discrete = event.deltaMode !== 0 || (Number.isInteger(delta) && delta >= 48)
      // A trackpad sends distance and momentum in many events. Keep its whole
      // gesture inside its two poses, including the inertial tail.
      const newTick = homeWheel?.discrete && discrete && delta === lastDelta && gap > 65
      const nextFlick = homeWheel !== null && inTail && direction === wheelDirection && axis === wheelAxis && delta >= 6 && delta > lastDelta * 2
      if (nextFlick && homeWheel) request(homeWheel.step + (direction > 0 ? 1 : 0), false)
      if (newTick || nextFlick || direction !== wheelDirection || axis !== wheelAxis) {
        clearHomeWheel()
        lastStep = -Infinity
        inTail = false
      }
      const step = homeWheel?.step ?? homeStep(direction)
      if (axis === "y" && step !== null) {
        event.preventDefault()
        event.stopPropagation()
        const startY = OFFSETS[step]
        const endY = OFFSETS[step + 1]
        if (!homeWheel) {
          inTail = false
          homeWheel = { step, y: clamp(yAtTime(shown.get()), startY, endY), discrete, travel: 0, peak: 0 }
        }
        const gesture = homeWheel
        gesture.travel += delta
        gesture.peak = Math.max(gesture.peak, delta)
        gesture.y = clamp(gesture.y + direction * delta, startY, endY)
        const end = direction > 0 ? step + 1 : step
        if (gesture.discrete) request(end, false)
        else request(cueAtY(gesture.y), false)
        wheelAxis = axis
        wheelDirection = direction
        if (gesture.peak >= 12 && gesture.travel >= 52 && lastDelta <= 4 && delta <= 3) inTail = true
        lastDelta = delta
        lastWheel = lastStep = now
        accumulated = 0
        window.clearTimeout(wheelEnd)
        wheelEnd = window.setTimeout(() => {
          if (gesture.travel >= 6 && gestureTarget.get() !== null) request(end, false)
          else if (gestureTarget.get() !== null) request(Math.round(cueAtY(gesture.y)), false)
          clearHomeWheel()
          lastStep = -Infinity
        }, 180)
        return
      }
      const wheelTick = delta >= 40 && delta === lastDelta && direction === wheelDirection
      const freshFlick = inTail && delta >= 5 && delta > lastDelta * 1.25 && now - lastStep > 120
      if (gap > 130 || direction !== wheelDirection || axis !== wheelAxis || freshFlick) {
        if (gap > 480 || direction !== wheelDirection || axis !== wheelAxis || Number.isFinite(lastStep)) accumulated = 0
        lastStep = -Infinity
        inTail = false
      }
      if (Number.isFinite(lastStep) && delta <= 3 && now - lastStep > 60) inTail = true
      wheelDirection = direction
      wheelAxis = axis
      lastDelta = delta
      lastWheel = now
      event.preventDefault()
      event.stopPropagation()
      accumulated += delta
      const notch = event.deltaMode !== 0 || wheelTick || (delta >= 48 && gap > 75)
      const continuous = !inTail && accumulated >= 150 && now - lastStep > 160
      if ((accumulated >= 26 || event.deltaMode !== 0) && (lastStep === -Infinity || continuous || (notch && now - lastStep >= 95))) {
        advance(direction, axis === "x")
        accumulated = 0
        lastStep = now
      }
    }

    function key(event: KeyboardEvent) {
      if (["Home", "End", "ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(event.key)) clearHomeWheel()
      if (!event.defaultPrevented && (event.key === "Home" || event.key === "End")) {
        nativeReturnUntil = 0
        if (event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable=true]")) return
        const inControlledTour = gestureTarget.get() !== null && inTour(event.target, false)
        gestureTarget.set(null)
        if (inControlledTour && !event.shiftKey && !event.altKey && !event.metaKey) {
          // Finish an absolute navigation immediately, including when it
          // interrupts a previously queued wheel or keyboard transition.
          event.preventDefault()
          const y = event.key === "Home" ? 0 : document.documentElement.scrollHeight
          if (lenis) lenis.scrollTo(y, { immediate: true })
          else window.scrollTo({ top: y, behavior: "instant" })
        }
        return
      }
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
      const forward = event.key === "ArrowDown" || event.key === "PageDown" || (event.key === " " && !event.shiftKey)
      const back = event.key === "ArrowUp" || event.key === "PageUp" || (event.key === " " && event.shiftKey)
      if (back && window.scrollY > LAST_CUE_Y + 1) trackNativeReturn()
      if (!inTour(event.target, false)) return
      if ((forward || back) && advance(forward ? 1 : -1)) event.preventDefault()
    }

    function touchStart(event: TouchEvent) {
      clearHomeWheel()
      const point = event.touches[0]
      const cue = inputCue()
      touch = event.touches.length === 1 && inTour(event.target, true)
        ? { x: point.clientX, y: point.clientY, since: event.timeStamp, pix: overPix(event.target), direction: 0,
            origin: cue, pending: cueAtY(gestureTarget.get() ?? window.scrollY), anchor: 0, peak: 0, travel: 0, homeStep: null }
        : null
    }

    function touchMove(event: TouchEvent) {
      if (!touch && event.touches.length === 1 && window.scrollY > LAST_CUE_Y + 1) trackNativeReturn()
      if (!touch || !event.cancelable || event.touches.length !== 1) return
      const dx = touch.x - event.touches[0].clientX
      const dy = touch.y - event.touches[0].clientY
      const axis = touch.axis ?? (Math.abs(dx) > Math.abs(dy) ? "x" : "y")
      const movement = axis === "x" ? dx : dy
      if (!touch.axis) {
        if (Math.abs(movement) < 6) return
        if ((axis === "x" && !touch.pix) || (axis === "y" && nativeExit(Math.sign(movement)))) {
          touch = null
          return
        }
        touch.axis = axis
        touch.direction = Math.sign(movement)
        touch.origin = inputCue()
        touch.homeStep = axis === "y" ? homeStep(touch.direction) : null
        if (touch.homeStep !== null) touch.origin = clamp(touch.origin, touch.homeStep, touch.homeStep + 1)
      }
      event.preventDefault()
      event.stopPropagation()
      // A new direction starts at the displayed scene even if the old destination
      // was far ahead. Ignore subpixel jitters near the finger's turning point.
      if ((movement - touch.peak) * touch.direction < -6) {
        touch.direction *= -1
        touch.origin = cueAtTime(shown.get())
        touch.pending = touch.origin
        touch.anchor = touch.peak
        touch.peak = movement
        touch.since = event.timeStamp
        if (axis === "y") touch.homeStep ??= homeStep(touch.direction, touch.origin)
      }
      if ((movement - touch.peak) * touch.direction > 0) touch.peak = movement
      touch.travel = touch.peak - touch.anchor
      if (touch.homeStep !== null) {
        request(clamp(touch.origin + touch.travel / TOUCH_DISTANCE, touch.homeStep, touch.homeStep + 1), false)
        return
      }
      const target = touch.origin + touch.travel / TOUCH_DISTANCE
      const requested = touch.direction > 0 ? Math.max(touch.pending, target) : Math.min(touch.pending, target)
      request(requested, axis === "x")
    }

    function touchEnd(event: TouchEvent) {
      const drag = touch
      touch = null
      if (!drag?.axis) return
      if (event.type === "touchcancel") {
        request(Math.round(cueAtTime(shown.get())), drag.axis === "x")
        return
      }
      const direction = drag.direction
      if (drag.homeStep !== null) {
        request(drag.homeStep + (direction > 0 ? 1 : 0), false)
        return
      }
      const speed = drag.travel / Math.max(1, event.timeStamp - drag.since)
      const coast = Math.abs(drag.travel) > 96 ? clamp(speed * 130, -85, 85) : 0
      const adjacent = direction > 0 ? Math.floor(drag.origin) + 1 : Math.ceil(drag.origin) - 1
      const visible = cueAtTime(shown.get())
      // The bounds in request() follow the displayed frame. A long slow drag
      // may already have crossed several screens before the finger lifts.
      let target = Math.round(drag.origin + (drag.travel + coast) / TOUCH_DISTANCE)
      target = direction > 0 ? Math.max(target, adjacent, Math.ceil(visible)) : Math.min(target, adjacent, Math.floor(visible))
      if ((drag.pending - drag.origin) * direction > 0.05) {
        const queued = Math.round(drag.pending) + direction
        target = direction > 0 ? Math.max(queued, target) : Math.min(queued, target)
      }
      request(target, drag.axis === "x")
    }

    const capture = { capture: true, passive: false }
    window.addEventListener("pointerdown", pointerDown, true)
    window.addEventListener("scroll", scroll, { capture: true, passive: true })
    window.addEventListener("wheel", wheel, capture)
    window.addEventListener("keydown", key)
    window.addEventListener("touchstart", touchStart, { capture: true, passive: true })
    window.addEventListener("touchmove", touchMove, capture)
    window.addEventListener("touchend", touchEnd, true)
    window.addEventListener("touchcancel", touchEnd, true)
    return () => {
      clearHomeWheel()
      cancelAnimationFrame(verifyScroll)
      window.removeEventListener("pointerdown", pointerDown, true)
      window.removeEventListener("scroll", scroll, true)
      window.removeEventListener("wheel", wheel, true)
      window.removeEventListener("keydown", key)
      window.removeEventListener("touchstart", touchStart, true)
      window.removeEventListener("touchmove", touchMove, true)
      window.removeEventListener("touchend", touchEnd, true)
      window.removeEventListener("touchcancel", touchEnd, true)
    }
  }, [root, lenis, shown, gestureTarget])
}
