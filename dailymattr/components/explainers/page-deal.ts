// The LinkedIn posts' page change on the arrows: the cards on show fade back together, then
// the new page's cards come in one after another from the side you are heading to. Only
// opacity and transform move, so it runs on the GPU. Swipes keep the plain native scroll.

const OUT_MS = 180
const IN_MS = 480
const IN_STAGGER = 60
/** How far the cards drift as they leave and arrive, in px. */
const OUT_SHIFT = 24
const IN_SHIFT = 56
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)"

const running = new WeakMap<HTMLElement, () => void>()

function onShow(el: HTMLElement) {
  const view = el.getBoundingClientRect()
  return (Array.from(el.children) as HTMLElement[]).filter((c) => {
    const r = c.getBoundingClientRect()
    return r.right > view.left + 2 && r.left < view.right - 2
  })
}

/** Change the row `el` to the page whose scroll position is `left`. Resolves when settled. */
export async function deal(el: HTMLElement, left: number) {
  // A press mid-change drops the running one and starts from what is on screen.
  running.get(el)?.()
  const distance = left - el.scrollLeft
  if (Math.abs(distance) < 1) return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.scrollLeft = left
    return
  }

  const dir = distance > 0 ? 1 : -1
  let anims: Animation[] = []
  let stopped = false
  const stop = () => {
    stopped = true
    anims.forEach((a) => a.cancel())
    el.style.scrollSnapType = ""
    running.delete(el)
    // Settle the pager: arriving cards widen the row a little until they are in place.
    el.dispatchEvent(new Event("scroll"))
  }
  running.set(el, stop)
  // Snapping follows transformed cards, so it would drag the row about mid-change.
  el.style.scrollSnapType = "none"

  // Start fetching the arriving cards' images while the old page leaves.
  for (const card of Array.from(el.children) as HTMLElement[]) {
    const x = card.offsetLeft - el.offsetLeft
    const img = card.querySelector("img")
    if (img && x + card.offsetWidth > left && x < left + el.clientWidth) img.loading = "eager"
  }

  anims = onShow(el).map((c) =>
    c.animate(
      { opacity: [1, 0], transform: ["none", `translate3d(${-dir * OUT_SHIFT}px,0,0) scale(0.96)`] },
      { duration: OUT_MS, easing: "ease-in", fill: "forwards" }
    )
  )
  await Promise.allSettled(anims.map((a) => a.finished))
  if (stopped) return

  el.scrollLeft = left
  const leaving = anims
  const cards = onShow(el)
  if (dir < 0) cards.reverse()
  anims = cards.map((c, i) =>
    c.animate(
      { opacity: [0, 1], transform: [`translate3d(${dir * IN_SHIFT}px,0,0) scale(0.94)`, "none"] },
      { duration: IN_MS, delay: i * IN_STAGGER, easing: EASE_OUT, fill: "backwards" }
    )
  )
  leaving.forEach((a) => a.cancel())
  await Promise.allSettled(anims.map((a) => a.finished))
  if (!stopped) stop()
}
