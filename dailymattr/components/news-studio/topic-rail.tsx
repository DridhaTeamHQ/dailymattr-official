import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import type { StudioTopic } from "@/lib/news-studio"
import { shortDate } from "./format"
import { StudioImage } from "./studio-image"

/**
 * Trending topics: a row of poster cards that scrolls sideways, one per story the agent is
 * tracking across outlets. Each opens the topic's timeline.
 */
export function TopicRail({ topics }: { topics: StudioTopic[] }) {
  if (!topics.length) return null
  return (
    <section aria-labelledby="studio-trending">
      <div className="mb-4 flex items-center gap-4">
        <h2 id="studio-trending" className="flex items-center gap-2 text-lg leading-6 font-bold tracking-[-0.01em] text-[#141417]">
          <span className="h-4 w-[3px] rounded-full bg-[#e33b3b]" aria-hidden />
          Trending now
        </h2>
        <span className="h-px flex-1 bg-[#ececf0]" aria-hidden />
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-[64px] lg:scroll-px-[64px] lg:px-[64px] [&::-webkit-scrollbar]:hidden">
        {topics.map((topic) => {
          const count = topic.memberIds.length
          return (
            <li key={topic.id} className="shrink-0 snap-start">
              <Link
                href={topic.href}
                title={topic.sourceCount > 1 ? `${count} stories across ${topic.sourceCount} outlets` : undefined}
                className="group relative flex h-60 w-64 flex-col justify-between overflow-hidden rounded-2xl bg-[#141417] p-4 transition-transform duration-300 hover:-translate-y-0.5 sm:h-64 sm:w-72"
              >
                {topic.image && <StudioImage src={topic.image} sizes="18rem" className="absolute inset-0" />}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" aria-hidden />
                <span className="relative flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-bold tracking-[0.1em] text-white uppercase">
                    <span className="h-3.5 w-[3px] rounded-full bg-[#ff3b30]" aria-hidden />
                    Trending
                  </span>
                  <ArrowUpRight className="size-4 text-white/70 transition-transform group-hover:translate-x-0.5 group-hover:text-white" aria-hidden />
                </span>
                <span className="relative flex flex-col gap-2">
                  <span className="line-clamp-3 text-xl leading-[1.25] font-bold tracking-[-0.01em] text-white">{topic.title}</span>
                  <span className="text-xs font-semibold text-white/75">
                    {count} stories · {shortDate(topic.latestAt)}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
