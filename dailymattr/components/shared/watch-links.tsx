import { JsonLd } from "./seo-json-ld"
import { absoluteUrl } from "@/lib/site"

type Entry = { id: string; name: string; path: string; thumbnail: string }

export function WatchListJsonLd({ videos, title }: { videos: Entry[]; title: string }) {
  if (!videos.length) return null
  return (
    <JsonLd data={{
      "@context": "https://schema.org", "@type": "ItemList", name: title,
      itemListElement: videos.map((v, i) => ({
        "@type": "ListItem", position: i + 1, url: absoluteUrl(v.path), name: v.name, image: v.thumbnail,
      })),
    }} />
  )
}
