// The Qix showcase's page change (components/qix/showcase.tsx), shared so other card rows
// (the home page's LinkedIn posts) move exactly the same way. `el` is a horizontally
// scrolling row whose children are the cards.

/** Cards that fit wholly on screen at once, and the distance from one card to the next. */
export function layout(el: HTMLElement) {
  const [a, b] = Array.from(el.children) as HTMLElement[]
  const step = a && b ? b.offsetLeft - a.offsetLeft : el.clientWidth
  const width = a?.offsetWidth ?? el.clientWidth
  return { perPage: Math.max(1, Math.floor((el.clientWidth - width) / step + 1.01)), step }
}

/**
 * The page change. The cards travel as one row, one after another: going forward the
 * leftmost card sets off first and each card to its right follows a beat later, so they never
 * overlap or stack. Going back is the mirror image. A swipe keeps the
 * plain native scroll.
 *
 * How: the row's scroll jumps straight to the new page (snapping paused), then each card is
 * drawn back to where it was with a transform and eased to its new place on the GPU with the
 * Web Animations API. Every card follows the same path shape, only later, so the gaps between
 * them can only widen. When it ends the transforms are dropped, leaving the cards in place.
 * Each card eases straight into its place: no overshoot, so nothing wobbles as they settle.
 */
/** Gap between one card setting off and the next. */
const CARD_STAGGER = 80
const CARD_MS = 820
/** Gentle start, long soft landing. */
const EASE_TRAVEL = "cubic-bezier(0.45, 0, 0.15, 1)"

type Slide = { anims: Animation[]; done: () => void }
const slides = new WeakMap<HTMLElement, Slide>()

export function glide(el: HTMLElement, left: number) {
  // A press mid-change: jump the running one to its end first, then start from there.
  const running = slides.get(el)
  if (running) {
    running.anims.forEach((a) => a.finish())
    running.done()
  }

  const cards = Array.from(el.children) as HTMLElement[]
  const from = el.scrollLeft
  const distance = left - from
  if (Math.abs(distance) < 1) return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.scrollLeft = left
    return
  }

  const forward = distance > 0
  const view = el.getBoundingClientRect()
  const before = cards.map((c) => c.getBoundingClientRect().left)
  // The leading card goes first: leftmost going forward, rightmost going back. Cards already
  // past the leading edge (off screen that side) just go with the first.
  const order = cards.map((_, i) => i).sort((p, q) => (before[p] - before[q]) * (forward ? 1 : -1))
  const firstShown = order.findIndex((i) => before[i] + cards[i].offsetWidth > view.left + 2 && before[i] < view.right - 2)

  el.style.scrollSnapType = "none"
  el.scrollLeft = left
  const shift = (x: number, offset?: number, easing?: string): Keyframe => ({
    transform: `translate3d(${x}px,0,0)`,
    ...(offset !== undefined ? { offset } : {}),
    ...(easing ? { easing } : {}),
  })

  const anims = order.map((i, rank) =>
    cards[i].animate(
      [
        shift(distance, 0, EASE_TRAVEL),
        shift(0, 1),
      ],
      { duration: CARD_MS, delay: Math.max(0, rank - firstShown) * CARD_STAGGER, fill: "both" }
    )
  )

  let finished = false
  const done = () => {
    if (finished) return
    finished = true
    anims.forEach((a) => a.cancel())
    el.style.scrollSnapType = ""
    slides.delete(el)
    // Settle the pager on where the change ended.
    el.dispatchEvent(new Event("scroll"))
  }
  slides.set(el, { anims, done })
  Promise.all(anims.map((a) => a.finished)).then(done, () => {})
}
