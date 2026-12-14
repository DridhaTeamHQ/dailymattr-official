import { seoMetadata } from "@/lib/seo"
import { SeoJsonLd } from "@/components/shared/seo-json-ld"

import {
  CircleBenefits,
  CircleBuiltFor,
  CircleFaq,
  CircleFinalCta,
  CircleHero,
  CircleIndustries,
  CircleIntro,
  CircleMembership,
  CirclePicks,
  CircleProcess,
} from "@/components/circle/sections"

export const generateMetadata = () => seoMetadata("/circle")

/** /circle: dailymattr Circle, the invite-only professional community (navbar's blue Circle link). */
export default function CirclePage() {
  return (
    <main className="flex-1 bg-white">
      <SeoJsonLd path="/circle" />
      <CircleHero />
      <CircleIntro />
      <CircleIndustries />
      <CircleBuiltFor />
      <CircleBenefits />
      <CirclePicks />
      <CircleProcess />
      <CircleMembership />
      <CircleFaq />
      <CircleFinalCta />
    </main>
  )
}
