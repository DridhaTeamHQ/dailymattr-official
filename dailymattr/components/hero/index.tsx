import { FloatingActions } from "./floating-actions"
import { HeroVideoExpand } from "./hero-video-expand"
import { WordsReveal } from "@/components/shared/words-reveal"
import { videos } from "@/lib/videos"

export function Hero() {
  return (
    <>
    {/* Fills the first screen under the announcement bar and nav, with the copy in its centre;
        the video below is pulled up so the phone's top just peeks over the bottom edge
        (HeroVideoExpand), and scrolling lifts the copy away as the phone rises. The phone tour
        waits for the copy to be gone (data-hero-copy) before it starts. */}
    <section data-hero-copy className="pointer-events-none relative z-10 mx-auto flex min-h-[calc(100svh-var(--chrome-height,6.375rem))] w-full max-w-6xl flex-col items-center justify-center overflow-x-clip px-4 text-center sm:px-6 lg:px-8 [&>*]:pointer-events-auto">
      {/* Figma 8585:10494 - eyebrow Medium 18/18 −0.16px #3979ff; title Medium 64/64 −3px #1c1c1e */}
      <WordsReveal
        as="p"
        className="text-sm leading-none font-medium tracking-[-0.01rem] text-[#3979ff] uppercase lg:text-lg"
        text="For curious minds. Busy lives."
        stagger={0.05}
      />
      <WordsReveal
        as="h1"
        className="mt-4 text-4xl leading-none font-bold tracking-[-0.0938rem] text-[#3f3f42] sm:text-5xl lg:text-6xl lg:tracking-[-0.1875rem]"
        text={"Understand the world\nwithin seconds."}
        // First line lands whole; the second then builds word by word.
        per={["line", "word"]}
        delay={0.18}
        stagger={0.07}
      />
    </section>

    {/* The download buttons ride along with the video: they rise in at the bottom of the screen
        on the first scroll, and when the video ends they scroll up and away with it. */}
    <div className="relative">
      {/* Full-bleed, outside the max-w container, so the video can open out to the screen edges. */}
      <HeroVideoExpand video={videos.homeHero} />
      <FloatingActions />
    </div>
    </>
  )
}
