import { WatchListJsonLd } from "@/components/shared/watch-links"
import { interviews } from "@/lib/watch"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import { PANEL_WIDTH, SITE_GUTTER } from "@/components/shared/layout"
import { SectionHeading } from "@/components/shared/section-heading"
import { AccordionGallery } from "./accordion-gallery"
import { explainers } from "./content"
import { FadeIn } from "@/components/shared/fade-in"
import { LinkedinPosts } from "./linkedin-posts"
import { cn } from "@/lib/utils"

// Figma frame: max width 1540, vertical auto layout, gap 64, padding 16 × 100.
export function ExplainersSection() {
  return (
    <>
      <WatchListJsonLd title="Reader interviews" videos={interviews} />
      <section id="interviews" className="flex w-full flex-col items-center overflow-x-clip gap-8 px-4 sm:gap-16 py-16 sm:px-6 lg:px-16 lg:py-[6.25rem]">
        <SectionHeading
          eyebrow="Follow your curiosity"
          lead="Something worth watching."
          title="Something worth talking about."
          description="Find a fresh perspective on the subjects that keep coming up in your conversations."
        >
          <Button
            nativeButton={false}
            render={<Link href="/formats/qix" />}
            className="h-10 gap-2 rounded-lg pr-2 pl-4 text-base leading-6 font-medium tracking-[-0.01rem]"
          >
            Browse explainers
            <span className="flex size-5 items-center justify-center rounded-[0.3125rem] bg-primary-foreground/20">
              <ArrowUpRight className="size-3" />
            </span>
          </Button>
        </SectionHeading>

        {/* Gutter to gutter (64px from each edge at 1920); active panel 2× the others. On phones
            (Figma 10111:6750) the strip runs to the screen edges, starting in line with the gutter. */}
        <FadeIn className={PANEL_WIDTH}>
          <AccordionGallery
            items={explainers}
            activeGrow={2}
            className="max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:max-w-none max-sm:scroll-px-4 max-sm:px-4"
          />
        </FadeIn>
      </section>

      {/* LinkedIn posts on the site's grey band, gutter to gutter like the videos; arrows page
          through them four at a time */}
      <section className={cn("w-full overflow-x-clip bg-[#f5f5f7] py-12 lg:py-20", SITE_GUTTER)}>
        <FadeIn className={PANEL_WIDTH}>
          <LinkedinPosts />
        </FadeIn>
      </section>
    </>
  )
}
