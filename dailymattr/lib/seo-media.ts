import { absoluteUrl } from "./site"

// Only use the two public buckets allowed by next.config.ts. The originals
// send X-Robots-Tag: none. Publish the same optimized variants used by Next Image.
export function publicImage(src: string) {
  const original = src.split("?")[0].replace("/storage/v1/render/image/public/", "/storage/v1/object/public/")
  if (!original.startsWith("https://coggfnbqqyiqfsxvtaym.supabase.co/storage/v1/object/public/pix-media/") &&
      !original.startsWith("https://simstmysvbvdfqyouamm.supabase.co/storage/v1/object/public/cms-media/")) return src
  return absoluteUrl("/_next/image?" + new URLSearchParams({ url: original, w: "1200", q: "75" }))
}
