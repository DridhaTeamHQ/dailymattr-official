import Image, { type StaticImageData } from "next/image"

import { FadeIn } from "@/components/shared/fade-in"
import { cn } from "@/lib/utils"

/**
 * Closing CTA over a full-bleed 1920×747 photo (Trax Figma 9344:7320, Qix 9344:7440).
 *
 * From md up the copy sits on the photo, left-aligned with the page's content column (the
 * 75rem container plus the old card's padding), a little below centre as in the frames. The
 * box keeps the photo's shape (747/1920 of the width) but never drops under 25rem, so on
 * tablets the photo is cropped on the right instead and its subject moves clear of the copy.
 * Below md there is no room beside the subject, so the copy stacks above the photo (640px
 * up) or below it (phones); give the heading dark text there and white from md
 * (`text-[#1c1c1e] md:text-white`).
 *
 * Phones (under 640px, Figma 10102:7971 / 10100:7953): the photo comes first in a 390×480 box
 * whose bottom third fades into the page, then the copy with 20px gutters and 64px below.
 * Without a photo (Pix, Figma 10088:7840) the copy and the placeholder sit together in a
 * rounded grey panel inset 20px, the placeholder as a 240px card under the button.
 *
 * Only the copy fades up; the photo stays put behind it.
 *
 * No `image` yet: a soft grey panel fills the photo's place, so the layout reads as it will
 * with art.
 * Pass the image to replace it.
 */
export function PhotoCta({
  image,
  phoneFocus,
  tallFocus,
  wideFocus = "md:object-[25%_50%]",
  overlay,
  className,
  children,
}: {
  /** A static import, so replacing the file changes its URL and busts the image cache. Leave
   *  it out until the banner exists: a placeholder shows instead. */
  image?: StaticImageData
  /**
   * Object-position class for the phone crop (4:3), e.g. "object-[72%_50%]", chosen to keep
   * the photo's subject in frame. From md up the crop is fixed at 25% across.
   */
  phoneFocus: string
  /**
   * Object-position for the tall phone box (390×480, under 640px), with its `max-sm:` prefix,
   * e.g. "max-sm:object-[56%_50%]". Defaults to `phoneFocus`.
   */
  tallFocus?: string
  /** Object-position from md up, with its `md:` prefix. Defaults to 25% across, centred. */
  wideFocus?: string
  /** Optional CSS background drawn over the photo from md up, e.g. a gradient behind the copy. */
  overlay?: string
  className?: string
  /** The heading and button. */
  children: React.ReactNode
}) {
  const panel = !image
  return (
    <section className={cn("@container bg-white pb-10 max-sm:pb-16 lg:pb-16", panel && "max-sm:px-5")}>
      {/* Height, not aspect-ratio + min-height: through the ratio, a min-height also forces
          a min-width, which pushed the box wider than the screen on tablets. */}
      <div
        className={cn(
          "relative flex flex-col md:h-[max(25rem,38.90625cqw)] md:justify-center",
          panel && "max-sm:gap-4 max-sm:overflow-hidden max-sm:rounded-3xl max-sm:bg-[#f7f7f7] max-sm:px-6 max-sm:pt-8 max-sm:pb-6"
        )}
      >
        <div
          className={cn(
            "relative order-last aspect-[4/3] w-full md:absolute md:inset-0 md:aspect-auto",
            panel
              ? "max-sm:aspect-auto max-sm:h-60 max-sm:overflow-hidden max-sm:rounded-2xl"
              : "max-sm:order-first max-sm:aspect-[390/480]"
          )}
        >
          {image ? (
            <Image
              src={image}
              alt=""
              fill
              sizes="100vw"
              className={cn("object-cover", phoneFocus, tallFocus, wideFocus)}
            />
          ) : (
            <div aria-hidden className="absolute inset-0 overflow-hidden bg-[#eceef2]">
              <div className="absolute inset-0 bg-linear-to-r from-[#f5f6f8] via-[#eceef2] to-[#e1e4ea] motion-safe:animate-pulse" />
            </div>
          )}
          {image && (
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-b from-white/0 to-white sm:hidden" />
          )}
          {overlay && (
            <div aria-hidden className="absolute inset-0 hidden md:block" style={{ backgroundImage: overlay }} />
          )}
        </div>

        <div className={cn("relative px-5 pb-10 max-sm:pb-0 sm:px-6 md:pt-12 md:pb-0 lg:px-8", panel && "max-sm:px-0")}>
          <FadeIn
            className={cn(
              "mx-auto flex max-w-[75rem] flex-col items-start gap-6 md:px-12 lg:px-20",
              // The panel's copy sits 16px apart, with 8px more around the button.
              panel && "max-sm:gap-4 max-sm:[&>:last-child]:my-2",
              className
            )}
          >
            {children}
          </FadeIn>
        </div>
      </div>
    </section>
  )
}
