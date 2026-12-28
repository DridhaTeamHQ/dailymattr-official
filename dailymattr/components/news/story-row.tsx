import Image from "next/image"
import Link from "next/link"

import { isMediaImage, storyHref, type Story } from "./stories"

/** One story as a row: a small photo beside its headline. */
export function StoryRow({ story }: { story: Story }) {
  return (
    <Link href={storyHref(story)} className="group flex items-center gap-4 py-3">
      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-[#ececf0]">
        {story.image && (
          // Fixed size, so the page lists two widths per photo, not every one (a day has 100 rows).
          <Image
            src={story.image}
            alt=""
            width={56}
            height={56}
            unoptimized={!isMediaImage(story.image)}
            className="size-full object-cover object-top"
          />
        )}
      </span>
      <span className="line-clamp-2 text-[0.9375rem] leading-[1.35] font-semibold text-[#141417] underline-offset-2 group-hover:underline">
        {story.headline}
      </span>
    </Link>
  )
}
