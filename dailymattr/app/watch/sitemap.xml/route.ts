import { connection } from "next/server"
import { absoluteUrl } from "@/lib/site"
import { getWatchList } from "@/lib/watch"
import { xmlEscape as esc, xmlResponse } from "@/lib/xml"

export async function GET() {
  await connection()
  const videos = await getWatchList()
  const rows = videos.map((v) => `  <url>
    <loc>${esc(absoluteUrl(v.path))}</loc>
    <video:video>
      <video:thumbnail_loc>${esc(v.thumbnail)}</video:thumbnail_loc>
      <video:title>${esc(v.name)}</video:title>
      <video:description>${esc(v.description.slice(0, 2048))}</video:description>
      <video:content_loc>${esc(v.content)}</video:content_loc>
      ${v.seconds ? `<video:duration>${v.seconds}</video:duration>` : ""}
      <video:publication_date>${esc(v.uploadDate)}</video:publication_date>
    </video:video>
  </url>`).join("\n")
  return xmlResponse(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${rows}
</urlset>`, "studio")
}
