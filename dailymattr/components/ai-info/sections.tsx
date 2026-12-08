import { FadeIn } from "@/components/shared/fade-in"
import { ContentsNav } from "@/components/privacy/contents-nav"
import { cn } from "@/lib/utils"

import { faqs, hero, sections } from "./content"

/*
 * The AI Info page (/ai-info), laid out like the Privacy Policy page: a dark hero, then the
 * numbered sections beside a sticky contents rail (a card above them on phones).
 */

export function AiInfoHero() {
  return (
    <section className="bg-[#1c1c1e] px-4 pt-20 pb-16 max-sm:px-5 max-sm:pt-16 sm:px-6 sm:pt-28 lg:px-[6.5625vw] lg:pt-[15rem] lg:pb-[7.5rem]">
      <FadeIn className="mx-auto flex max-w-[104.25rem] flex-col gap-5 max-sm:gap-4 lg:gap-[1.6875rem]">
        <p className="text-md leading-4 font-medium tracking-[0.0488rem] text-[#3979ff] uppercase">{hero.eyebrow}</p>

        <div className="flex flex-col gap-8 max-sm:gap-4 lg:flex-row lg:items-start lg:justify-between">
          <h1 className="text-[2.375rem] leading-[1.15] font-bold text-white sm:text-5xl sm:leading-[1.2] lg:text-[3.5rem] lg:leading-[4.25rem] lg:whitespace-nowrap">
            {hero.title.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>

          <p className="max-w-[37.875rem] text-base leading-7 tracking-[-0.0125rem] text-white/60 max-sm:leading-6 lg:text-lg">
            {hero.body}
          </p>
        </div>
      </FadeIn>
    </section>
  )
}

export function AiInfoArticle() {
  const items = sections.map((s) => ({ id: s.id, label: s.nav }))
  return (
    <section className="bg-white px-4 pb-20 max-sm:px-5 max-sm:pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-[40rem] grid-cols-[minmax(0,1fr)] pt-10 max-sm:pt-8 lg:max-w-[75rem] lg:grid-cols-[17.5rem_minmax(0,46.5rem)] lg:gap-24 lg:px-10 lg:pt-[6.25rem]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain">
            <ContentsNav items={items} />
          </div>
        </aside>

        {/* Phones and tablets: the contents as a card above the article. */}
        <div className="mb-10 rounded-2xl bg-[#f6f8fd] p-5 lg:hidden">
          <ContentsNav variant="card" items={items} />
        </div>

        <article>
          {sections.map((s, i) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-title`}
              className={cn("scroll-mt-24 py-[2.125rem] max-sm:py-5", i === 0 ? "pt-0 max-sm:pt-0" : "border-t border-[#ececf0]")}
            >
              <FadeIn>
                <p className="text-xs leading-[1.3125rem] font-bold tracking-[0.1875rem] text-[#3979ff] max-sm:leading-4">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h2
                  id={`${s.id}-title`}
                  className="pt-2.5 text-2xl leading-tight font-bold tracking-[-0.03125rem] text-[#141417] max-sm:pt-3 max-sm:leading-8 lg:text-[1.6875rem] lg:leading-[2.1094rem]"
                >
                  {s.title}
                </h2>
                {s.body}
              </FadeIn>
            </section>
          ))}
        </article>
      </div>
    </section>
  )
}

/** The FAQ as FAQPage structured data, the same questions and answers the page shows. */
export const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.q,
    acceptedAnswer: { "@type": "Answer", text: faq.a },
  })),
}
