import "server-only"
import { explainers } from "@/components/explainers/content"

import { showcase } from "@/components/qix/content"
import { getQixContent, type QixContent } from "./formats"
import { absoluteUrl } from "./site"
import { publicImage } from "./seo-media"
import { bundledSeconds } from "./videos"

export const interviews = explainers.map(({ id, video, title, description, seconds, uploadDate }) => ({
  id, video, name: title, description, seconds, uploadDate, path: "/watch/" + id,
  thumbnail: absoluteUrl(video.poster!),
  content: absoluteUrl(video.sources.find(s => s.type === "video/mp4")!.src),
  section: "interviews",
}))
export function watchList(qix: QixContent) {
  const covers = [...qix.showcaseCovers, ...qix.heroCovers, ...qix.homeCovers]
  const seen = new Set<string>()
  return covers.flatMap((cover) => {
    const video = cover.video
    if (!video || video.placeholder || seen.has(cover.id)) return []
    const source = video.sources.find((s) => s.type === "video/mp4") ?? video.sources[0]
    if (!source) return []
    seen.add(cover.id)
    const name = cover.alt
    const key = Object.keys(showcase.copy).find((k) => name.toLowerCase().startsWith(k))
    const description = cover.description || (key && showcase.copy[key].description) || `Watch ${name} on dailymattr Qix.`
    const image = typeof cover.src === "string" ? cover.src : cover.src.src
    const path = "/watch/" + encodeURIComponent(cover.id)
    // Bundled clips first entered the repository together on 16 November 2026.
    const uploadDate = cover.uploadedAt ?? "2026-11-16T17:00:33+05:30"
    return [{
      id: cover.id, path, name, description, uploadDate,
      section: "qix", seconds: bundledSeconds(video),
      thumbnail: absoluteUrl(publicImage(image)),
      content: absoluteUrl(source.src),
      video,
    }]
  })
}

export async function getWatchList() {
  return [...watchList(await getQixContent()), ...interviews]
}
