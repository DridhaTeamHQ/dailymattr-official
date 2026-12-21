import Image from "next/image"

import { appStoreLinks } from "@/components/footer/footer-links"
import { cn } from "@/lib/utils"
import logoMark from "@/public/Figma_logos/LOGO with blue background (2).svg"

/** Dark "get the app" strip with the store badges, as on the old story page (/news and News Studio stories). */
export function AppBanner({ stacked }: { /** Text above the badges at every width (narrow columns). */ stacked?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl bg-[#141417] p-4",
        !stacked && "sm:flex-row sm:items-center sm:justify-between md:flex-col md:items-stretch xl:flex-row xl:items-center",
      )}
    >
      <div className="flex items-center gap-3">
        <Image src={logoMark} alt="" className="size-10 shrink-0 rounded-xl" />
        <div className="flex flex-col gap-0.5">
          <p className="text-sm leading-5 font-semibold text-white">Get 100 stories a day on the app</p>
          <p className="text-xs leading-4 text-white/60">Read, watch &amp; listen · Free on iOS &amp; Android</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <a
          href={appStoreLinks.google}
          target="_blank"
          rel="noopener noreferrer"
          className="block transition-opacity hover:opacity-85"
        >
          <Image src="/downlods/Text.png" alt="Get it on Google Play" width={134} height={40} className="block h-9 w-auto" />
        </a>
        <a
          href={appStoreLinks.apple}
          target="_blank"
          rel="noopener noreferrer"
          className="block transition-opacity hover:opacity-85"
        >
          <Image src="/downlods/apple.png" alt="Download on the App Store" width={126} height={40} className="block h-9 w-auto" />
        </a>
      </div>
    </div>
  )
}
