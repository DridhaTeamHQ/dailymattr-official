import Link from "next/link"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/shared/seo-json-ld"
import { absoluteUrl } from "@/lib/site"
import { getWatchList } from "@/lib/watch"

export const instant = false

export async function generateStaticParams() {
  const videos = await getWatchList()
  return videos.length ? videos.map(({ id }) => ({ id })) : [{ id: "empty" }]
}

type Props = { params: Promise<{ id: string }> }

async function findVideo({ params }: Props) {
  const { id } = await params
  const item = (await getWatchList()).find((v) => v.id === id)
  if (!item) notFound()
  return item
}

export async function generateMetadata(props: Props) {
  const v = await findVideo(props)
  return {
    title: v.name,
    description: v.description,
    alternates: { canonical: absoluteUrl(v.path) },
    openGraph: {
      type: "video.other" as const, url: absoluteUrl(v.path), title: v.name,
      description: v.description, images: [v.thumbnail], videos: [v.content],
    },
    twitter: { card: "summary_large_image" as const, title: v.name, description: v.description, images: [v.thumbnail] },
  }
}

export default async function WatchPage(props: Props) {
  const v = await findVideo(props)
  const others = (await getWatchList()).filter((item) => item.id !== v.id && item.section === v.section)
  return (
    <main className="bg-[#10131b] px-5 py-8 text-white md:py-12">
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "VideoObject",
        url: absoluteUrl(v.path), duration: v.seconds ? "PT" + v.seconds + "S" : undefined,
        name: v.name, description: v.description, thumbnailUrl: v.thumbnail,
        contentUrl: v.content, uploadDate: v.uploadDate, mainEntityOfPage: absoluteUrl(v.path),
      }} />
      <article className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-2">
        <video controls playsInline preload="metadata" poster={v.thumbnail} aria-label={v.name}
          width={v.video.width} height={v.video.height}
          className="mx-auto max-h-[68svh] w-auto max-w-full rounded-2xl bg-black">
          {v.video.sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
          <a href={v.content}>Open video</a>
        </video>
        <div>
          <Link href={v.section === "qix" ? "/formats/qix#watch" : "/#interviews"} className="text-sm font-semibold text-blue-300 hover:underline">{v.section === "qix" ? "All Qix videos" : "All reader interviews"}</Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{v.name}</h1>
          <p className="mt-4 leading-7 text-slate-300">{v.description}</p>
          {others.length > 0 && <nav aria-label="More videos" className="mt-9 border-t border-white/20 pt-5">
            <h2 className="mb-3 font-semibold">Watch next</h2>
            {others.slice(0, 4).map((item) => <Link key={item.id} href={item.path} className="block py-2 text-blue-200 hover:underline">{item.name}</Link>)}
          </nav>}
        </div>
      </article>
    </main>
  )
}
