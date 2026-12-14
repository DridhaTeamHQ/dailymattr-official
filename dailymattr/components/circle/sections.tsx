import Image from "next/image"
import {
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  Cpu,
  Crown,
  Landmark,
  Lightbulb,
  Megaphone,
  MessageSquareQuote,
  Newspaper,
  Repeat2,
  Rocket,
  Sparkles,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react"

import { AnchorLink } from "@/components/shared/anchor-link"
import { PillContent, darkPill } from "@/components/shared/dark-arrow-link"
import { FadeIn } from "@/components/shared/fade-in"
import { softGlow } from "@/components/shared/soft-glow"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { cn } from "@/lib/utils"
import heroPhoto from "@/public/circle/hero-speaker.webp"
import {
  benefits,
  builtFor,
  faq,
  finalCta,
  hero,
  industries,
  industryFocus,
  intro,
  inviteId,
  membership,
  picks,
  process,
  type Industry,
} from "./content"
import { InviteForm } from "./invite-form"

// dailymattr Circle page sections. The section order follows the community-page reference
// (hero, split intro, industry cards, a dark "built for" band, picks, benefits, member
// process, access, FAQ); the look is the site's own: the 1200px column, type scale, soft
// blue/violet glow panels and black arrow pills of the Newsletter, Support and About pages.

const column = "mx-auto w-full max-w-[75rem]"
const sectionPad = "px-4 sm:px-6 lg:px-8"
const sectionY = "py-16 sm:py-20 lg:py-[7.5rem]"
const eyebrow = "text-md leading-4 font-medium tracking-[0.0488rem] text-[#3979ff] uppercase"
const h2 =
  "text-4xl leading-[1.1] font-bold tracking-[-0.09375rem] text-[#1c1c1e] lg:text-5xl lg:leading-[3.25rem]"
const lead = "text-base leading-7 tracking-[-0.0125rem] text-[#696969] lg:text-lg"
const cardShadow = "shadow-[0px_1px_1px_0px_rgba(16,24,40,0.04),0px_12px_32px_0px_rgba(16,24,40,0.06)]"

const industryIcon: Record<Industry["key"], LucideIcon> = {
  tech: Cpu,
  finance: Landmark,
  business: Rocket,
  marketing: Megaphone,
}

/** Black pill that glides down to the invite form. */
function InviteButton({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <AnchorLink href={`#${inviteId}`} className={cn(darkPill, className)}>
      <PillContent>{children}</PillContent>
    </AnchorLink>
  )
}

/** Heading on the left, supporting line on the right, as each reference section opens. */
function SplitHeader({
  kicker,
  title,
  aside,
  dark,
}: {
  kicker: string
  title: React.ReactNode
  aside?: string
  dark?: boolean
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-end lg:gap-16">
      <div className="flex flex-col gap-4">
        <FadeIn as="p" className={cn(eyebrow, dark && "text-[#8fb3ff]")}>
          {kicker}
        </FadeIn>
        <FadeIn as="h2" className={cn(h2, "max-w-[40rem]", dark && "text-white")}>
          {title}
        </FadeIn>
      </div>
      {aside && (
        <FadeIn as="p" delay={0.2} className={cn(lead, dark && "text-white/70")}>
          {aside}
        </FadeIn>
      )}
    </div>
  )
}

/**
 * Speaker-and-audience photo across the full width, like the reference's dark photo hero. The
 * speaker stands on the left, so the copy sits over the darker crowd on the right. No overlay
 * on desktop: the photo shows as shot; on phones the photo sits on top and the copy below it.
 */
export function CircleHero() {
  return (
    // Full-bleed: the photo runs edge to edge; only the copy keeps to the 1200px column.
    <section className="relative isolate overflow-hidden bg-[#0b0b0d]">
      <div>
        {/* Phones: the photo is its own block on top, fading into the copy below.
            Desktop: it fills the panel behind the copy. */}
        <div className="relative aspect-[16/10] w-full lg:absolute lg:inset-0 lg:-z-10 lg:aspect-auto">
          <Image
            src={heroPhoto}
            alt=""
            fill
            priority
            placeholder="blur"
            sizes="100vw"
            className="object-cover object-[30%_35%]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(to_top,#0b0b0d_0%,rgba(11,11,13,0)_45%)] lg:hidden"
          />
        </div>

        <div className={cn(column, sectionPad, "flex pt-2 pb-12 sm:pb-16 lg:min-h-[44rem] lg:items-center lg:justify-end lg:py-24")}>
          <div className="flex max-w-[34rem] flex-col items-start gap-5 lg:gap-6 lg:[text-shadow:0_1px_16px_rgba(0,0,0,0.5)]">
            <FadeIn as="p" className={cn(eyebrow, "text-[#8fb3ff]")}>
              {hero.eyebrow}
            </FadeIn>
            <FadeIn
              as="h1"
              className="text-[2.25rem] leading-[1.05] font-bold text-white sm:text-5xl lg:text-6xl lg:leading-16 lg:tracking-[-0.1875rem]"
            >
              {hero.title.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <span className="block text-[#6f9bff]">{hero.titleAccent}</span>
            </FadeIn>
            <FadeIn as="p" delay={0.2} className={cn(lead, "text-white/75")}>
              {hero.body}
            </FadeIn>
            <FadeIn as="p" delay={0.2} className="text-base leading-6 font-medium tracking-[-0.0125rem] text-white">
              {hero.line}
            </FadeIn>
            <FadeIn delay={0.3} className="mt-2 flex flex-col items-start gap-3">
              {/* White pill: the site's black pill would vanish on the dark photo */}
              <AnchorLink
                href={`#${inviteId}`}
                className="flex h-10 w-fit items-center gap-2.5 rounded-[0.8125rem] bg-white py-2 pr-2 pl-4 transition-[translate,background-color] hover:-translate-y-px hover:bg-white/90"
              >
                <span className="text-base leading-4 font-medium tracking-[-0.0125rem] whitespace-nowrap text-[#1c1c1e]">
                  {hero.cta}
                </span>
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[#1c1c1e]/10 text-[#1c1c1e]">
                  <ArrowUpRight className="size-3" strokeWidth={2.25} aria-hidden />
                </span>
              </AnchorLink>
              <p className="text-sm leading-5 text-white/60">{hero.note}</p>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  )
}

export function CircleIntro() {
  return (
    <section className={cn(sectionPad, sectionY, "bg-white")}>
      <div className={cn(column, "flex flex-col gap-12 lg:gap-16")}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-16">
          <div className="flex flex-col gap-4">
            <FadeIn as="p" className={eyebrow}>
              {intro.eyebrow}
            </FadeIn>
            <FadeIn as="h2" className={h2}>
              <span className="block text-[#9a9aa0]">{intro.titleMuted}</span>
              <span className="block">{intro.title}</span>
            </FadeIn>
          </div>
          <FadeIn delay={0.2} className="flex flex-col gap-4 lg:pt-10">
            {intro.body.map((p) => (
              <p key={p} className={lead}>
                {p}
              </p>
            ))}
          </FadeIn>
        </div>

        <FadeIn delay={0.3}>
          <figure
            className="relative overflow-hidden rounded-[1.5rem] px-6 py-14 text-white sm:px-12 sm:py-20 lg:px-20 lg:py-24"
            style={{
              backgroundImage: softGlow("linear-gradient(135deg, #0d1530, #101a3d)", {
                blue: { at: "20% 30%", size: "60% 70%", alpha: 0.55 },
                violet: { at: "85% 80%", size: "55% 65%", alpha: 0.45 },
              }),
            }}
          >
            <MessageSquareQuote aria-hidden className="mb-6 size-10 text-[#8fb3ff]" strokeWidth={1.5} />
            <blockquote className="max-w-[48rem] text-[1.75rem] leading-[1.2] font-bold tracking-[-0.05rem] sm:text-4xl lg:text-5xl lg:leading-[3.5rem] lg:tracking-[-0.09375rem]">
              {intro.quote}
            </blockquote>
          </figure>
        </FadeIn>
      </div>
    </section>
  )
}

export function CircleIndustries() {
  return (
    <section className={cn(sectionPad, sectionY, "bg-[#f7f7f7]")}>
      <div className={cn(column, "flex flex-col gap-12 lg:gap-16")}>
        <SplitHeader kicker={industryFocus.eyebrow} title={industryFocus.title} aside={industryFocus.body} />

        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {industries.map((ind, i) => {
            const Icon = industryIcon[ind.key]
            return (
              <FadeIn
                as="li"
                key={ind.key}
                delay={0.1 * i}
                className={cn("flex flex-col gap-5 rounded-[1.25rem] border border-[#ececf0] bg-white p-6", cardShadow)}
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-[0.75rem] bg-brand-blue-soft text-[#3979ff]">
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="text-sm leading-5 font-semibold tracking-[0.05rem] text-[#9a9aa0]">{ind.number}</span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-xl leading-7 font-bold tracking-[-0.03rem] text-[#1c1c1e]">{ind.name}</h3>
                  <p className="text-[0.9375rem] leading-6 text-[#696969]">{ind.description}</p>
                </div>
                <div className="mt-auto flex flex-col gap-3 border-t border-[#ececf0] pt-5">
                  <p className="text-xs leading-4 font-bold tracking-[0.12rem] text-[#3979ff] uppercase">
                    {industryFocus.builtFor}
                  </p>
                  <ul className="flex flex-col gap-2">
                    {ind.roles.map((r) => (
                      <li key={r} className="flex items-start gap-2 text-sm leading-5 text-[#1c1c1e]">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-[#3979ff]" strokeWidth={2.5} aria-hidden />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </FadeIn>
            )
          })}
        </ul>

        <FadeIn as="p" className="text-center text-base leading-6 text-[#696969]">
          {industryFocus.footnote}
        </FadeIn>
      </div>
    </section>
  )
}

const audienceIcon: Record<(typeof builtFor.items)[number]["key"], LucideIcon> = {
  pros: BriefcaseBusiness,
  managers: Users,
  founders: Lightbulb,
  research: BarChart3,
  leaders: Crown,
}

/** Dark band, the page's one change of pace (the reference's coloured "Specially Built For"). */
export function CircleBuiltFor() {
  return (
    <section
      className={cn(sectionPad, sectionY)}
      style={{
        backgroundImage: softGlow("linear-gradient(#0b1124, #0b1124)", {
          blue: { at: "12% 18%", size: "50% 60%", alpha: 0.35 },
          violet: { at: "92% 90%", size: "45% 55%", alpha: 0.3 },
        }),
      }}
    >
      <div className={cn(column, "flex flex-col gap-10 lg:gap-14")}>
        <SplitHeader kicker={builtFor.eyebrow} title={builtFor.title} dark />
        <div className="h-px bg-white/15" />
        <ul className="grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {builtFor.items.map((item, i) => {
            const Icon = audienceIcon[item.key]
            return (
              <FadeIn as="li" key={item.key} delay={0.08 * i} className="flex flex-col gap-3">
                <span className="grid size-10 place-items-center rounded-[0.625rem] bg-white/10 text-[#8fb3ff]">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="text-2xl leading-8 font-bold tracking-[-0.04rem] text-[#8fb3ff]">{item.title}</h3>
                <p className="max-w-[20rem] text-base leading-6 text-white/75">{item.body}</p>
              </FadeIn>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

const benefitIcon: Record<(typeof benefits.items)[number]["key"], LucideIcon> = {
  share: MessageSquareQuote,
  featured: Sparkles,
  connect: UserRound,
  exchange: Repeat2,
  informed: Newspaper,
}

export function CircleBenefits() {
  return (
    <section className={cn(sectionPad, sectionY, "bg-white")}>
      <div className={cn(column, "flex flex-col gap-12 lg:gap-16")}>
        <SplitHeader kicker={benefits.eyebrow} title={benefits.title} />
        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-[1.25rem] border border-[#ececf0] bg-[#ececf0] sm:grid-cols-2 lg:grid-cols-6">
          {benefits.items.map((b, i) => {
            const Icon = benefitIcon[b.key]
            return (
              <FadeIn
                as="li"
                key={b.key}
                delay={0.08 * i}
                // Three across, then two wider ones, on desktop
                className={cn("flex flex-col gap-4 bg-white p-7 lg:p-8", i < 3 ? "lg:col-span-2" : "lg:col-span-3")}
              >
                <span className="grid size-11 place-items-center rounded-[0.75rem] bg-brand-blue-soft text-[#3979ff]">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="text-xl leading-7 font-bold tracking-[-0.03rem] text-[#1c1c1e]">{b.title}</h3>
                <p className="text-[0.9375rem] leading-6 text-[#696969]">{b.body}</p>
              </FadeIn>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export function CirclePicks() {
  const nameOf = (key: Industry["key"]) => industries.find((i) => i.key === key)?.name
  return (
    <section className={cn(sectionPad, sectionY, "bg-[#f7f7f7]")}>
      <div className={cn(column, "flex flex-col gap-12 lg:gap-16")}>
        <SplitHeader kicker={picks.eyebrow} title={picks.title} aside={picks.body} />
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {picks.items.map((p, i) => {
            const Icon = industryIcon[p.industry]
            return (
              <FadeIn
                as="li"
                key={p.title}
                delay={0.08 * i}
                className={cn(
                  "group flex min-h-[14rem] flex-col justify-between gap-8 overflow-hidden rounded-[1.25rem] border border-[rgba(57,121,255,0.12)] p-7 lg:p-9",
                )}
                style={{
                  backgroundImage: softGlow("linear-gradient(#ffffff, #ffffff)", {
                    blue: { at: i % 2 ? "85% 15%" : "15% 15%", size: "55% 60%", alpha: 0.14 },
                    violet: { at: i % 2 ? "15% 95%" : "90% 95%", size: "50% 55%", alpha: 0.1 },
                  }),
                }}
              >
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ececf0] bg-white py-1 pr-3 pl-1">
                  <span className="grid size-6 place-items-center rounded-full bg-brand-blue-soft text-[#3979ff]">
                    <Icon className="size-3" strokeWidth={2} aria-hidden />
                  </span>
                  <span className="text-xs leading-4 font-medium text-[#696969]">{nameOf(p.industry)}</span>
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm leading-5 font-bold tracking-[0.12rem] text-[#3979ff] uppercase">{p.title}</h3>
                  <p className="text-2xl leading-8 font-bold tracking-[-0.04rem] text-[#1c1c1e] lg:text-[1.75rem] lg:leading-9">
                    {p.question}
                  </p>
                </div>
              </FadeIn>
            )
          })}
        </ul>
        <FadeIn className="flex flex-col items-center gap-4 text-center">
          <p className="text-lg leading-7 font-medium text-[#1c1c1e]">{picks.closing}</p>
          <InviteButton>{hero.cta}</InviteButton>
        </FadeIn>
      </div>
    </section>
  )
}

export function CircleProcess() {
  return (
    <section className={cn(sectionPad, sectionY, "bg-white")}>
      <div className={cn(column, "flex flex-col gap-12 lg:gap-16")}>
        <SplitHeader kicker={process.eyebrow} title={process.title} />
        <ol className="relative grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          {/* The line the five steps sit on, desktop only */}
          <span aria-hidden className="absolute top-6 right-[10%] left-[10%] hidden h-px bg-[linear-gradient(90deg,rgba(57,121,255,0.1),rgba(57,121,255,0.45),rgba(124,92,240,0.1))] lg:block" />
          {process.steps.map((s, i) => (
            <FadeIn as="li" key={s.number} delay={0.1 * i} className="relative flex flex-col gap-4 lg:items-center lg:text-center">
              <span className="grid size-12 place-items-center rounded-full border border-[rgba(57,121,255,0.25)] bg-white text-base leading-none font-bold text-[#3979ff] shadow-[0_0_0_6px_#fff]">
                {s.number}
              </span>
              <h3 className="text-lg leading-6 font-bold tracking-[-0.02rem] text-[#1c1c1e]">{s.title}</h3>
              <p className="text-[0.9375rem] leading-6 text-[#696969] lg:max-w-[13rem]">{s.body}</p>
            </FadeIn>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function CircleMembership() {
  return (
    <section className={cn(sectionPad, "bg-white pb-16 sm:pb-20 lg:pb-[7.5rem]")}>
      <div
        className={cn(column, "rounded-[1.5rem] border border-[rgba(57,121,255,0.12)] px-6 py-12 sm:px-10 sm:py-14 lg:px-16 lg:py-16")}
        style={{ backgroundImage: softGlow("linear-gradient(#f6f8fd, #f6f8fd)") }}
      >
        <div>
          <div className="mx-auto flex max-w-[44rem] flex-col items-center gap-5 text-center">
            <FadeIn as="p" className={eyebrow}>
              {membership.eyebrow}
            </FadeIn>
            <FadeIn as="h2" className={h2}>
              {membership.title}
            </FadeIn>
            <FadeIn delay={0.2} className="flex flex-col gap-2">
              {membership.body.map((p) => (
                <p key={p} className={lead}>
                  {p}
                </p>
              ))}
            </FadeIn>
            <FadeIn as="p" delay={0.2} className="text-base leading-6 font-medium text-[#1c1c1e]">
              {membership.closing}
            </FadeIn>
            <FadeIn delay={0.3} className="mt-2 flex flex-col items-center gap-3">
              <InviteButton>{membership.cta}</InviteButton>
              <p className="text-sm leading-5 text-[#696969]">{membership.note}</p>
            </FadeIn>
          </div>

        </div>
      </div>
    </section>
  )
}

export function CircleFaq() {
  return (
    <section className={cn(sectionPad, sectionY, "bg-[#f7f7f7]")}>
      <div className={cn(column, "grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-20")}>
        <div className="flex flex-col gap-4">
          <FadeIn as="p" className={eyebrow}>
            {faq.eyebrow}
          </FadeIn>
          <FadeIn as="h2" className={h2}>
            {faq.title}
          </FadeIn>
        </div>
        <FadeIn delay={0.2}>
          <Accordion className={cn("rounded-[1.25rem] border border-[#ececf0] bg-white px-6 sm:px-8", cardShadow)}>
            {faq.items.map((item, i) => (
              <AccordionItem key={item.q} value={i} className="border-[#ececf0]">
                <AccordionTrigger className="py-5 text-base leading-6 font-semibold text-[#1c1c1e] hover:no-underline sm:text-lg">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-base leading-7 text-[#696969]">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </FadeIn>
      </div>
    </section>
  )
}

/** Closing copy beside the invite form; every "Request an invite" on the page lands here. */
export function CircleFinalCta() {
  return (
    <section id={inviteId} className={cn(sectionPad, sectionY, "scroll-mt-24 bg-white")}>
      <div
        className={cn(column, "rounded-[1.5rem] border border-[rgba(57,121,255,0.12)] p-3 sm:p-6 lg:p-10")}
        style={{ backgroundImage: softGlow("linear-gradient(#f6f8fd, #f6f8fd)") }}
      >
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:gap-14">
          <div className="flex flex-col gap-5 px-3 pt-6 sm:px-2 lg:px-4 lg:pt-0">
            <FadeIn as="h2" className={h2}>
              {finalCta.title}
            </FadeIn>
            <FadeIn as="p" delay={0.2} className={lead}>
              {finalCta.body}
            </FadeIn>
            <FadeIn delay={0.2} className="flex flex-col gap-1">
              <p className="text-xl leading-7 font-bold text-[#3979ff]">{finalCta.join}</p>
              <p className="text-base leading-6 text-[#696969]">{finalCta.note}</p>
            </FadeIn>
          </div>
          <FadeIn delay={0.3}>
            <InviteForm />
          </FadeIn>
        </div>
      </div>
    </section>
  )
}
