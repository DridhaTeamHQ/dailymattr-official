import Image from "next/image"

import { FadeIn } from "@/components/shared/fade-in"
import { revealDelay } from "@/components/shared/reveal-delay"
import { capabilities } from "./content"

/** Three-up value cards. Figma node 8856:9255. */
export function NiaCapabilities() {
  return (
    <section className="border-y border-white/5 bg-[#121214] px-4 py-16 max-sm:px-5 sm:px-6 lg:px-8 lg:py-[160px]">
      <div className="mx-auto grid max-w-[1200px] gap-4 max-sm:gap-3 md:grid-cols-3 lg:gap-6">
        {capabilities.map((card, i) => (
          <FadeIn key={card.id} delay={revealDelay(i, 3)}>
            <div className="flex h-full flex-col gap-4 rounded-[16px] border border-white/8 bg-linear-to-b/srgb from-[#17171a] to-[#131315] p-6 lg:p-10 drop-shadow-[0px_30px_30px_rgba(0,0,0,0.1)]">
              <span className="grid size-12 shrink-0 place-items-center rounded-[12px] border border-white/14 bg-white/8 shadow-[0px_0px_16px_0px_rgba(255,255,255,0.06)]">
                <Image src={card.icon} alt="" width={24} height={24} className="block" />
              </span>
              <p className="text-lg leading-7 font-medium tracking-[-0.4px] text-white lg:text-xl">
                {card.title}
              </p>
              <p className="max-w-[302px] text-md leading-6 tracking-[-0.2px] text-white/55 lg:text-base">
                {card.description}
              </p>
            </div>
          </FadeIn>
        ))}
      </div>
    </section>
  )
}
