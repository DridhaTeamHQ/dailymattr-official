import { WatchListJsonLd } from "@/components/shared/watch-links"
import Link from "next/link"
import { watchList } from "@/lib/watch"
import { getQixContent } from "@/lib/formats"
import { seoMetadata } from "@/lib/seo"
import { SeoJsonLd } from "@/components/shared/seo-json-ld"

import { QixExperience, QixGetStarted, QixHero, QixShowcase } from "@/components/qix"

export const generateMetadata = () => seoMetadata("/formats/qix")

export default async function QixPage() {
  // Videos from the CMS (cached; refreshed when it saves)
  const qix = await getQixContent()
  const videos = watchList(qix)
  return (
    <main className="flex-1 bg-white">
      <SeoJsonLd path="/formats/qix" />
      <WatchListJsonLd title="Watch Qix videos" videos={videos} />
      {qix.showcaseCovers.length > 0 && <QixShowcase covers={qix.showcaseCovers} />}
      <QixHero covers={qix.heroCovers} />
      {videos.length > 0 && (
        <section id="watch" className="mx-auto max-w-6xl scroll-mt-24 px-6 py-12">
          <h2 className="mb-6 text-3xl font-bold tracking-tight">Watch Qix videos</h2>
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {videos.map((v) => (
              <li key={v.id} className="border-b border-slate-200">
                <Link href={v.path} className="flex justify-between gap-3 py-4 font-semibold hover:text-brand-blue-deep">
                  {v.name}<span aria-hidden="true" className="text-brand-blue-deep">▶</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <QixExperience frames={qix.frames} />
      <QixGetStarted />
    </main>
  )
}
