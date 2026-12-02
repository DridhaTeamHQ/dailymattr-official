import Link from "next/link"
import { ArrowUpRight, ChevronRight } from "lucide-react"

import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Button } from "@/components/ui/button"
import { SectionHeading } from "@/components/shared/section-heading"
import { FadeIn } from "@/components/shared/fade-in"
import { SiteVideo } from "@/components/shared/site-video"
import { videos } from "@/lib/videos"

// Figma frame: max width 1540, vertical auto layout, gap 64, padding 16 × 100.
export function DailyRoutineSection() {
  return (
    <section className="flex w-full flex-col items-center gap-6 px-4 pt-4 pb-16 sm:gap-16 sm:py-16 sm:px-6 lg:px-16 lg:py-[6.25rem] lg:gap-36">
      <SectionHeading
        eyebrow="A little curiosity, every day"
        lead="Make staying informed"
        title="part of your routine."
      >
        {/* Phones (Figma 10111:6797): the two buttons stacked, 12px apart. */}
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
          <Button
            nativeButton={false}
            render={<Link href="/download" />}
            className="h-10 gap-2 rounded-lg pr-2 pl-4 text-base leading-6 font-medium tracking-[-0.01rem]"
          >
            Get dailymattr
            <span className="flex size-5 items-center justify-center rounded-[0.3125rem] bg-primary-foreground/20">
              <ArrowUpRight className="size-3" />
            </span>
          </Button>
          <Button
            variant="secondary"
            nativeButton={false}
            render={<Link href="/news/" />}
            className="h-10 gap-1.5 rounded-lg pr-3 pl-4 text-base leading-6 font-medium tracking-[-0.01rem]"
          >
            Read today&rsquo;s stories
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </SectionHeading>

      {/* Day-by-day video (1920×1080). Gutter to gutter like the other panels (64px from each edge
          at 1920), at 16:9 of that width, but from lg never taller than the screen below the sticky
          header (4rem) with 2rem to spare above and below; on shorter screens the width stays and
          the video crops a little top and bottom (object-cover), like the app preview panel. */}
      <FadeIn className="@container mx-auto w-full">
        {/* No fill on the frame: a background bleeds through the anti-aliased rounded edge as a pale
            outline. clip-path rounds the corners without that halo, so only the video is visible. */}
        <AspectRatio
          // Phones: radius 16 as in Figma (10111:6815), but the whole 16:9 video stays in view:
          // Figma's 350 × 280 box would crop the clip's own moving words.
          ratio={16 / 9}
          className="max-sm:[clip-path:inset(0_round_1rem)] [clip-path:inset(0_round_0.75rem)] lg:aspect-auto lg:h-[min(56.25cqw,100svh_-_8rem)]"
        >
          <SiteVideo
            video={videos.dayByDay}
            // Plays from the start each time the section scrolls into view.
            restartOnEnter
            // Slight zoom crops the faint encoding seam along the video's bottom edge
            className="block size-full scale-[1.01] object-cover"
          />
        </AspectRatio>
      </FadeIn>
    </section>
  )
}
