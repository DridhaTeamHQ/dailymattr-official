import Link from "next/link"
import { ShieldCheck } from "lucide-react"

import type { StudioStory } from "@/lib/news-studio"
import { cn } from "@/lib/utils"
import { factBand, factSources, timeLabel } from "./format"
import { StudioImage } from "./studio-image"

// News Studio story cards, in the new site's look (Inter Tight, the news pages' greys, 16px
// photo corners). They render on the server and inside the feed's client list alike.

/** The AI fact check's score as a small tinted pill; nothing for stories without one. */
export function FactChip({ story }: { story: StudioStory }) {
  if (story.factScore == null) return null
  const score = Math.round(story.factScore)
  const band = factBand(score)
  const sources = factSources(story)
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] leading-4 font-semibold"
      style={{ color: band.text, background: band.bg }}
      title={`${band.label}${sources > 1 ? `, checked across ${sources} sources` : ""}`}
    >
      <ShieldCheck className="size-3" aria-hidden />
      Fact {score}
      {sources > 1 && <span className="font-medium opacity-80">· {sources} sources</span>}
    </span>
  )
}

/** "9:30 am · National", then the fact chip. */
export function StoryMeta({ story, withSource }: { story: StudioStory; withSource?: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs leading-4 text-[#6b6b73]">
      <time dateTime={story.publishedAt}>{timeLabel(story.publishedAt)}</time>
      {story.section && (
        <>
          <span aria-hidden>·</span>
          <span className="font-semibold text-brand-blue-deep">{story.section}</span>
        </>
      )}
      {withSource && story.source && (
        <>
          <span aria-hidden>·</span>
          <span>{story.source}</span>
        </>
      )}
      <FactChip story={story} />
    </p>
  )
}

const headline = "font-semibold tracking-[-0.01em] text-[#141417] underline-offset-[3px] group-hover:underline"

/** The top story: a wide photo, a large headline, the summary. */
export function LeadStory({ story }: { story: StudioStory }) {
  return (
    <Link href={story.href} className="group flex flex-col gap-4">
      {story.image && (
        <StudioImage src={story.image} priority sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-video w-full rounded-2xl" />
      )}
      <h2 className={cn(headline, "text-[1.625rem] leading-[1.15] font-bold tracking-[-0.02em] sm:text-[2.125rem]")}>{story.headline}</h2>
      <p className="line-clamp-3 text-[0.9375rem] leading-[1.5] text-[#4a4a52]">{story.summary}</p>
      <StoryMeta story={story} />
    </Link>
  )
}

/** A story beside the lead: photo on top (`prominent`), or a thumbnail row. */
export function SideStory({ story, prominent }: { story: StudioStory; prominent?: boolean }) {
  if (!prominent) {
    return (
      <Link href={story.href} className="group flex gap-3">
        {story.image && <StudioImage src={story.image} sizes="120px" className="h-[4.75rem] w-[7.25rem] shrink-0 rounded-xl" />}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h3 className={cn(headline, "line-clamp-3 text-[0.96875rem] leading-[1.3]")}>{story.headline}</h3>
          <StoryMeta story={story} />
        </div>
      </Link>
    )
  }
  return (
    <Link href={story.href} className="group flex gap-3 sm:flex-col sm:gap-3">
      {story.image && (
        <StudioImage
          src={story.image}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 100vw, 120px"
          className="h-[4.75rem] w-[7.25rem] shrink-0 rounded-xl sm:aspect-video sm:h-auto sm:w-full sm:rounded-2xl"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h3 className={cn(headline, "text-[1.0625rem] leading-[1.25] sm:text-[1.3125rem]")}>{story.headline}</h3>
        <p className="hidden text-[0.8125rem] leading-[1.5] text-[#6b6b73] sm:line-clamp-2">{story.summary}</p>
        <StoryMeta story={story} />
      </div>
    </Link>
  )
}

/** A headline in the right-hand list of the top band (text only). */
export function RailStory({ story }: { story: StudioStory }) {
  return (
    <Link href={story.href} className="group flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0">
      <h3 className={cn(headline, "line-clamp-3 text-[0.96875rem] leading-[1.3]")}>{story.headline}</h3>
      <p className="line-clamp-2 text-[0.8125rem] leading-[1.5] text-[#6b6b73]">{story.summary}</p>
      <StoryMeta story={story} />
    </Link>
  )
}

/**
 * A story in the day lists: a thumbnail row on phones; from tablets up, the photo on top,
 * then the headline, the whole summary and the outlet.
 */
export function StudioCard({ story }: { story: StudioStory }) {
  return (
    <article className="group relative flex flex-col gap-3 border-b border-[#ececf0] pb-5">
      <div className="flex gap-3 sm:flex-col sm:gap-3">
        {story.image && (
          <StudioImage
            src={story.image}
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 120px"
            className="h-[4.75rem] w-[7.25rem] shrink-0 rounded-xl sm:aspect-video sm:h-auto sm:w-full sm:rounded-2xl"
          />
        )}
        <h3 className={cn(headline, "min-w-0 flex-1 text-[1rem] leading-[1.3] sm:text-[1.125rem]")}>
          {/* The whole card is the link (the ::after covers it). */}
          <Link href={story.href} className="after:absolute after:inset-0">
            {story.headline}
          </Link>
        </h3>
      </div>
      <p className="hidden text-sm leading-[1.55] text-[#4a4a52] sm:block">{story.summary}</p>
      <StoryMeta story={story} withSource />
    </article>
  )
}
