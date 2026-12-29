// Drag a horizontally scrolling row with the mouse. Touch and trackpads already scroll it
// natively, so those are left alone. Letting go carries on a little with the speed of the
// drag, then settles with a card at the left edge.

/** How far the mouse moves before it counts as a drag, in px. */
const DRAG_FROM = 4
/** How far a throw carries: the speed at release (px/ms) times this. */
const THROW_MS = 220
const SETTLE_MS = 480

export function dragScroll(el: HTMLElement) {
  let drag: { id: number; x: number; left: number; moved: boolean } | null = null
  let last = { x: 0, t: 0 }
  let speed = 0
  let frame = 0

  const release = () => {
    cancelAnimationFrame(frame)
    frame = 0
    el.style.scrollSnapType = ""
  }

  /** The nearest scroll position with a card at the left edge. */
  const nearest = (left: number) => {
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0
    const max = el.scrollWidth - el.clientWidth
    const stops = (Array.from(el.children) as HTMLElement[]).map((c) =>
      Math.min(max, Math.max(0, c.offsetLeft - el.offsetLeft - pad))
    )
    return stops.reduce((best, s) => (Math.abs(s - left) < Math.abs(best - left) ? s : best), 0)
  }

  const settle = () => {
    const from = el.scrollLeft
    // At most one page further, however hard the throw.
    const reach = el.clientWidth
    const to = nearest(from + Math.max(-reach, Math.min(reach, speed * THROW_MS)))
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.scrollLeft = to
      return release()
    }
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / SETTLE_MS))
      el.scrollLeft = from + (to - from) * (1 - (1 - t) ** 3)
      if (t < 1) frame = requestAnimationFrame(tick)
      else release()
    }
    frame = requestAnimationFrame(tick)
  }

  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return
    if (frame) release()
    // An arrow's page change is running: let it finish.
    if (el.style.scrollSnapType === "none") return
    drag = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, moved: false }
    last = { x: e.clientX, t: e.timeStamp }
    speed = 0
  }

  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x
    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_FROM) return
      drag.moved = true
      el.setPointerCapture(e.pointerId)
      el.style.scrollSnapType = "none"
    }
    el.scrollLeft = drag.left - dx
    const dt = e.timeStamp - last.t
    if (dt > 0) speed = speed * 0.6 + ((last.x - e.clientX) / dt) * 0.4
    last = { x: e.clientX, t: e.timeStamp }
  }

  const onUp = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const { moved } = drag
    drag = null
    if (!moved) return
    // Held still before letting go: no throw.
    if (e.timeStamp - last.t > 80) speed = 0
    settle()
  }

  /** Any other way of moving the row takes over from a settling one. */
  const stop = () => {
    if (frame) release()
  }

  el.addEventListener("pointerdown", onDown)
  el.addEventListener("pointermove", onMove)
  el.addEventListener("pointerup", onUp)
  el.addEventListener("pointercancel", onUp)
  el.addEventListener("wheel", stop, { passive: true })
  return {
    stop,
    destroy() {
      if (frame || drag?.moved) release()
      el.removeEventListener("pointerdown", onDown)
      el.removeEventListener("pointermove", onMove)
      el.removeEventListener("pointerup", onUp)
      el.removeEventListener("pointercancel", onUp)
      el.removeEventListener("wheel", stop)
    },
  }
}
