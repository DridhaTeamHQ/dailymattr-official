import { FloatingActions } from "./floating-actions"
import { HeroCinema } from "./hero-cinema"

export function Hero() {
  return (
    // The download buttons ride along with the hero: they rise in at the bottom of the screen on
    // the first scroll, and when the hero's pinned stage lets go they scroll up and away with it.
    <div className="relative">
      {/* Headline, copy and the phone, choreographed on the scroll (see hero-cinema.tsx). */}
      <HeroCinema />
      <FloatingActions />
    </div>
  )
}
