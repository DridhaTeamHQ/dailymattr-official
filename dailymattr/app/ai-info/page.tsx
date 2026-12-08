import { seoMetadata } from "@/lib/seo"
import { JsonLd, SeoJsonLd } from "@/components/shared/seo-json-ld"

import { AiInfoArticle, AiInfoHero, faqJsonLd } from "@/components/ai-info/sections"

export const generateMetadata = () => seoMetadata("/ai-info")

/**
 * /ai-info: checked facts about dailymattr for AI assistants, LLMs and search engines. Not
 * linked from the navbar or footer on purpose; it's in the sitemap and reached directly.
 */
export default function AiInfoPage() {
  return (
    <main data-footer-divider className="flex-1 bg-white">
      <SeoJsonLd path="/ai-info" />
      <JsonLd data={faqJsonLd} />
      <AiInfoHero />
      <AiInfoArticle />
    </main>
  )
}
