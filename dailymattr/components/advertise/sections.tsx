import Image from "next/image"

import { DarkArrowLink } from "@/components/shared/dark-arrow-link"
import { FadeIn } from "@/components/shared/fade-in"
import { revealDelay } from "@/components/shared/reveal-delay"
import { softGlow } from "@/components/shared/soft-glow"
import { cn } from "@/lib/utils"
import { environment, enquiry, hero, partnerships, principles } from "./content"
import { EnquiryForm } from "./enquiry-form"

// Advertise page sections (Figma 8595:13231). 1200px content column, 160px section rhythm.

const column = "mx-auto w-full max-w-[75rem]"
const sectionPad = "px-4 max-sm:px-5 sm:px-6 lg:px-8"
const h2 =
  "text-4xl leading-[1.1] font-bold tracking-[-0.09375rem] text-[#1c1c1e] lg:text-5xl lg:leading-[3.25rem]"
const h3 = "text-3xl leading-[1.1] font-bold tracking-[-0.09375rem] lg:text-display lg:leading-11"
const body = "text-base leading-7 tracking-[-0.0125rem] lg:text-lg"

/** White icon tile used on the cards (Figma 8595:13354). */
function IconTile({ src, dark, className }: { src: string; dark?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-[0.75rem]",
        className,
        dark
          ? "bg-white/8"
          : "bg-white shadow-[0px_1px_1px_0px_rgba(16,24,40,0.06),0px_4px_6px_0px_rgba(16,24,40,0.04)]",
      )}
    >
      <Image src={src} alt="" width={24} height={24} className="size-6" />
    </span>
  )
}

/**
 * Copy and CTA on black, across the full column (Figma 8595:13301 had a media panel beside
 * it; dropped). The pill is blue here, as a black one would vanish on the background.
 */
export function AdvertiseHero() {
  return (
    <section className={cn(sectionPad, "bg-black pt-12 pb-16 sm:pt-16 lg:pt-[7rem] lg:pb-[7.5rem]")}>
      <div className={cn(column, "flex flex-col items-start gap-5 max-sm:gap-4 lg:gap-6")}>
        <FadeIn
          as="p"
          className="text-md leading-4 font-medium tracking-[0.0488rem] text-[#3979ff] uppercase"
        >
          {hero.eyebrow}
        </FadeIn>
        <FadeIn
          as="h1"
          className="text-[2.75rem] leading-[1.05] font-bold text-balance text-white sm:text-5xl lg:text-6xl lg:leading-16 lg:tracking-[-0.1875rem]"
        >
          {hero.title}
        </FadeIn>
        {hero.body.map((p) => (
          <FadeIn as="p" key={p} delay={0.2} className={cn(body, "max-w-[46rem] text-pretty text-white/65")}>
            {p}
          </FadeIn>
        ))}
        <FadeIn delay={0.2} className="max-sm:pt-2">
          <DarkArrowLink href={hero.button.href} className="bg-[#3979ff] hover:bg-[#2f6bf0]">
            {hero.button.label}
          </DarkArrowLink>
        </FadeIn>
      </div>
    </section>
  )
}

/** Grey band: heading beside the intro paragraph (Figma 8595:13330). */
export function AdvertiseEnvironment() {
  return (
    <section className={cn(sectionPad, "bg-[#f5f5f7] py-20 max-sm:py-16 lg:py-40")}>
      <div className={cn(column, "grid grid-cols-1 gap-6 max-sm:gap-4 lg:grid-cols-2 lg:gap-20")}>
        <FadeIn as="h2" className={cn(h2, "max-w-[35rem]")}>
          {environment.title}
        </FadeIn>
        <FadeIn
          as="p"
          delay={0.2}
          className="max-w-[35rem] text-lg leading-[1.875rem] tracking-[-0.01875rem] text-[#696969] max-sm:text-base max-sm:leading-6 lg:text-xl"
        >
          {environment.body}
        </FadeIn>
      </div>
    </section>
  )
}

/** Four format cards (Figma 8595:13340). */
export function AdvertisePartnerships() {
  return (
    <section className={cn(sectionPad, "bg-white py-20 max-sm:pt-16 max-sm:pb-12 lg:py-40")}>
      <div className={column}>
        <FadeIn>
          <h2 className={h2}>{partnerships.title}</h2>
        </FadeIn>
        {/* Phones: a sideways swipe row of 240px cards, bleeding to the screen edges (Figma 10106:7925). */}
        <ul className="grid grid-cols-1 gap-6 pt-10 max-sm:-mx-5 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-5 max-sm:gap-3 max-sm:overflow-x-auto max-sm:px-5 max-sm:pt-8 max-sm:[scrollbar-width:none] sm:grid-cols-2 lg:grid-cols-4 lg:pt-12 [&::-webkit-scrollbar]:hidden">
          {partnerships.items.map((item, i) => (
            <li key={item.label} className="max-sm:w-60 max-sm:shrink-0 max-sm:snap-start">
              <FadeIn delay={revealDelay(i, 4)} className="flex h-full flex-col gap-5 rounded-[1rem] bg-[#f7f7f7] p-8 max-sm:gap-4 max-sm:p-4 max-sm:pb-5">
                {/* Card art: an empty placeholder in Figma, hidden until art is supplied (an empty
                    grey box looks unfinished). Put the art in it and remove `hidden` to show it. */}
                <div className="hidden h-[9.375rem] w-full rounded-[0.75rem] bg-[#e6e7ea]" />
                <IconTile src={item.icon} className="max-sm:size-10" />
                <p className="text-lg leading-6 font-medium tracking-[-0.0125rem] text-black">{item.label}</p>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Light objectives card beside the dark independence card (Figma 8595:13407). */
export function AdvertisePrinciples() {
  const { objectives, independence } = principles
  return (
    <section className={cn(sectionPad, "bg-white pb-20 max-sm:pt-4 max-sm:pb-16 lg:pb-40")}>
      <div className={cn(column, "grid grid-cols-1 gap-6 max-sm:gap-3 lg:grid-cols-2")}>
        <FadeIn className="flex flex-col overflow-hidden rounded-[1.5rem]">
          <div
            className="flex flex-1 flex-col gap-5 p-8 max-sm:px-6 sm:p-12 lg:min-h-[24.25rem] lg:p-16"
            // Glow geometry from Figma 8595:13408.
            style={{
              backgroundImage: softGlow("linear-gradient(#f7f7f7, #f7f7f7)", {
                blue: { at: "20% 20%", size: "45% 60%", alpha: 0.12 },
                violet: { at: "85% 80%", size: "40% 60%", alpha: 0.1 },
              }),
            }}
          >
            <IconTile src={objectives.icon} />
            <h3 className={cn(h3, "max-w-[28.75rem] text-[#1c1b17]")}>{objectives.title}</h3>
            <p className={cn(body, "max-w-[28.75rem] text-[#696969]")}>{objectives.body}</p>
          </div>
        </FadeIn>

        <FadeIn delay={revealDelay(1, 2)} className="flex flex-col overflow-hidden rounded-[1.5rem]">
          <div
            className="flex flex-1 flex-col gap-5 p-8 max-sm:px-6 sm:p-12 lg:min-h-[24.25rem] lg:p-16"
            // Glow geometry from Figma 8595:13419: one blue glow, top right, over near-black.
            style={{
              backgroundImage: softGlow("linear-gradient(#0b0d12, #0b0d12)", {
                blue: { at: "85% 15%", size: "60% 70%", alpha: 0.28 },
                violet: { at: "0% 0%", size: "1% 1%", alpha: 0 },
              }),
            }}
          >
            <IconTile src={independence.icon} dark />
            <h3 className={cn(h3, "text-white")}>{independence.title}</h3>
            <p className={cn(body, "max-w-[28.75rem] text-white/70")}>{independence.body}</p>
          </div>
        </FadeIn>
      </div>
    </section>
  )
}

/** Grey band: heading beside the enquiry form (Figma 8595:13429). */
export function AdvertiseEnquiry() {
  return (
    <section id={enquiry.id} className={cn(sectionPad, "scroll-mt-24 bg-[#f5f5f7] py-20 max-sm:py-16 lg:py-40")}>
      <div className={cn(column, "grid grid-cols-1 gap-10 max-sm:gap-8 lg:grid-cols-[minmax(0,26.25rem)_minmax(0,43.75rem)] lg:justify-between lg:gap-20")}>
        <FadeIn>
          <h2 className={cn(h2, "max-w-[26.25rem]")}>{enquiry.title}</h2>
        </FadeIn>
        <FadeIn delay={0.4}>
          <EnquiryForm />
        </FadeIn>
      </div>
    </section>
  )
}
