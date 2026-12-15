import { seoMetadata } from "@/lib/seo"
import { SeoJsonLd } from "@/components/shared/seo-json-ld"

import {
  CircleAudiencePhoto,
  CircleBuiltFor,
  CircleFaq,
  CircleFinalCta,
  CircleHero,
  CircleIndustries,
  CircleIntro,
  CircleProcess,
} from "@/components/circle/sections"

export const generateMetadata = () => seoMetadata("/circle")

/** /circle: dailymattr Circle, the invite-only professional community (navbar's blue Circle link). */
export default function CirclePage() {
  return (
    <main className="flex-1 bg-white">
      <SeoJsonLd path="/circle" />
      <CircleHero />
      <CircleIndustries />
      <CircleIntro />
      <CircleProcess />
      <CircleBuiltFor />
      <CircleAudiencePhoto />
      <CircleFaq />
      <CircleFinalCta />
    </main>
  )
}
