import { watchList } from "@/lib/watch"
import { WatchListJsonLd } from "@/components/shared/watch-links"
import { SectionHeading } from "@/components/shared/section-heading"
import { StoryCarousel } from "./story-carousel"
import { FadeIn } from "@/components/shared/fade-in"
import { getQixContent } from "@/lib/formats"

export async function StoriesSection() {
  // The stories switched on for the home page in the CMS (cached; refreshed when it saves)
  const qix = await getQixContent()
  const { homeCovers } = qix
  if (!homeCovers.length) return null
  return (
    <section className="w-full overflow-hidden pt-12 pb-16 sm:py-20 lg:pt-20 lg:pb-10">
      <SectionHeading
        className="mx-auto px-4 sm:px-6"
        lead="A whole world of stories."
        title="One place to catch up."
        // Figma 9108:5367: 24/32, 24px below the title.
        description="Your daily catch-up. With a clear place to stop."
        descriptionClassName="mt-6 text-lg font-medium tracking-[-0.025rem] text-[#1c1b17] lg:text-2xl lg:leading-8"
      />

      <FadeIn className="mt-8 sm:mt-12 lg:mt-24">
        <StoryCarousel covers={homeCovers} />
      </FadeIn>
      <WatchListJsonLd title="Watch Qix videos" videos={watchList(qix).filter(v => homeCovers.some(cover => cover.id === v.id))} />
    </section>
  )
}
