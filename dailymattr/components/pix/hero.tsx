import { FadeIn } from "@/components/shared/fade-in"
import { SiteVideo } from "@/components/shared/site-video"
import { videos } from "@/lib/videos"
import { hero } from "./content"
import { PixButton, PixTag } from "./primitives"

/**
 * Hero over the Pix entry video (1920×1080). The section takes the video's
 * 16:9 ratio on large screens so the whole frame shows uncropped. On smaller
 * screens the video fills a full-height hero behind the copy, cropped to keep
 * the phone in view, with a shade at the top so the text stays readable.
 */
export function PixHero() {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-var(--chrome-height,5.5rem))] flex-col overflow-hidden bg-[#0d1a2b] max-sm:min-h-0 lg:block lg:min-h-0 lg:aspect-video">
      {/* lg+: the 16:9 section can run past the fold, so centre the copy in the part that's
          on screen (section height capped at the viewport under the header), not the whole box */}
      <div className="relative z-10 mx-auto flex w-full max-w-[75rem] items-center px-4 pt-12 pb-16 max-sm:px-5 max-sm:pb-10 sm:px-6 sm:pt-16 lg:absolute lg:inset-x-0 lg:top-0 lg:h-[min(100%,calc(100svh-var(--chrome-height,5.5rem)))] lg:py-0 lg:px-8">
        <FadeIn className="flex max-w-[33.75rem] flex-col items-start gap-5 max-sm:gap-4 lg:gap-6">
          <PixTag>{hero.tag}</PixTag>

          {/* Phones: 40px, shrinking under 400px wide so "More understanding." still fits one line */}
          <h1 className="text-[min(2.5rem,10vw)] leading-none font-bold tracking-[-0.0938rem] text-white max-sm:leading-[1.1] sm:text-5xl sm:leading-none lg:text-6xl lg:leading-16 lg:tracking-[-0.1875rem]">
            {hero.titleLines.map((line) => (
              // One line per phrase: "More understanding." never splits (it can run a little past
              // the copy column on desktop, into the empty space left of the phone).
              <span key={line} className="block whitespace-nowrap">
                {line}
              </span>
            ))}
          </h1>

          <p className="max-w-[31.25rem] text-base leading-6 tracking-[-0.0125rem] text-white lg:text-lg lg:leading-7">
            {hero.description}
          </p>

          <div className="max-sm:pt-2">
            <PixButton href={hero.cta.href}>{hero.cta.label}</PixButton>
          </div>
        </FadeIn>
      </div>

      {/* Large screens: the box matches the video's ratio, so object-cover never crops it.
          Smaller screens: it covers the tall hero, anchored right of centre on the phone.
          Phones (<640px): a 480px box under the copy (Figma 10088:7693). */}
      <SiteVideo
        video={videos.pixEntry}
        priority
        aria-hidden
        className="absolute inset-0 size-full object-cover object-[68%_50%] max-sm:relative max-sm:h-[30rem] max-sm:object-[82%_50%] lg:object-center"
      />

      {/* Below lg the copy sits over the video: darken the top so it reads cleanly.
          Phones: the copy sits above a 480px video box instead, and this is its 120px top fade. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70%] bg-gradient-to-b from-[#0d1a2b] via-[#0d1a2b]/80 to-transparent max-sm:top-auto max-sm:bottom-[22.5rem] max-sm:h-[7.5rem] max-sm:via-[#0d1a2b]/50 lg:hidden"
      />
    </section>
  )
}
