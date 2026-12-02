import { FadeIn } from "@/components/shared/fade-in"
import { revealDelay } from "@/components/shared/reveal-delay"
import { howItWorks, type PixStep } from "./content"
import { PixSectionIntro } from "./primitives"

function StepCard({ step }: { step: PixStep }) {
  return (
    // Phones (Figma 10088:7701): number tile on the left, title and text beside it.
    <div className="flex h-full flex-col gap-4 rounded-[1rem] border border-[#ebebeb] bg-white p-6 max-sm:flex-row max-sm:items-start max-sm:p-5 lg:min-h-[14.125rem] lg:p-7">
      <span className="grid size-10 shrink-0 place-items-center rounded-[0.625rem] bg-[#eaf1ff] text-md leading-none font-medium tracking-[0.0187rem] text-[#3979ff]">
        {step.number}
      </span>
      <div className="contents max-sm:flex max-sm:min-w-0 max-sm:flex-1 max-sm:flex-col max-sm:gap-1">
        <h3 className="text-lg leading-6 font-bold tracking-[-0.0125rem] text-black lg:max-w-[14rem]">
          {step.title}
        </h3>
        <p className="text-base leading-6 tracking-[-0.0125rem] text-[#696969] lg:max-w-[14rem]">
          {step.description}
        </p>
      </div>
    </div>
  )
}

/** Four numbered steps. Figma 8632:2163. */
export function PixHowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 bg-white px-4 pt-16 pb-20 max-sm:px-5 max-sm:pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-[10rem]"
    >
      <div className="mx-auto max-w-[75rem]">
        <PixSectionIntro
          eyebrow={howItWorks.eyebrow}
          title={howItWorks.title}
          titleClassName="max-sm:max-w-[16rem] max-sm:leading-[1.2]"
        />

        <div className="mt-10 grid gap-4 max-sm:mt-8 max-sm:gap-3 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-6">
          {howItWorks.steps.map((step, i) => (
            <FadeIn key={step.number} delay={revealDelay(i, 4)} className="h-full">
              <StepCard step={step} />
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  )
}
