// Encodes the home hero's scroll-scrubbed frames: `npm run hero-cinema`.
//
// Reads the lossless RGB master public/videos/home-hero.lossless.webm (made by
// `npm run videos`) and writes public/videos/home-hero-cinema/:
//   s<n>.ivf     VP9 4:4:4, one second (60 frames) each, a keyframe every 15 frames.
//                Decoded frame by frame with WebCodecs, so any frame can be shown in either
//                scroll direction (components/hero/cinema-frames.ts).
//   full.mp4     H.264 of the same frames, every 8th a keyframe, for browsers without
//                WebCodecs VP9 4:4:4 (Safari, iOS): fetched whole and scrubbed by seeking.
//   start.webp   The first frame, painted with the page before any script runs.
//   still.webp   The Home screen, for reduced motion.
// Only the phone and hand's box is kept (CINEMA_CROP); the rest of the master is white.
// Needs ffmpeg on PATH.
//
//   npm run hero-cinema            encode anything missing or older than the master
//   npm run hero-cinema -- --force re-encode everything

import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import {
  CINEMA_CROP,
  CINEMA_DIR,
  CINEMA_FIRST_FRAME,
  CINEMA_FPS,
  CINEMA_GOP,
  CINEMA_MASTER_FRAMES,
  CINEMA_SEGMENT,
  CINEMA_SEGMENTS,
  CINEMA_START_FRAME,
  CINEMA_STILL_FRAME,
} from "../lib/hero-cinema.mjs"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const master = path.join(root, "public/videos/home-hero.lossless.webm")
const outDir = path.join(root, "public", CINEMA_DIR)
const force = process.argv.includes("--force")

try {
  execFileSync("ffmpeg", ["-version"], { stdio: "ignore" })
} catch {
  console.error("ffmpeg was not found on PATH. Install it (https://ffmpeg.org) and try again.")
  process.exit(1)
}
if (!existsSync(master)) {
  console.error(`${path.relative(root, master)} not found: run \`npm run videos\` first.`)
  process.exit(1)
}

mkdirSync(outDir, { recursive: true })
const ffmpeg = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" })
const stale = (file) => force || !existsSync(file) || statSync(file).mtimeMs < statSync(master).mtimeMs
const kb = (file) => `${Math.round(statSync(file).size / 1024)} KB`

const { x, y, width, height } = CINEMA_CROP
const crop = `crop=${width}:${height}:${x}:${y}`
// The used frames, restarting the clock at 0 so segment n holds frames [60n, 60n + 60).
const frames = `trim=start_frame=${CINEMA_FIRST_FRAME}:end_frame=${CINEMA_MASTER_FRAMES},setpts=PTS-STARTPTS,${crop}`
// The master is RGB: convert with the HD matrix and swscale's most accurate path.
const toYuv = (format) =>
  `scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=${format},setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv`

const segments = Array.from({ length: CINEMA_SEGMENTS }, (_, i) => path.join(outDir, `s${i}.ivf`))
if (segments.some(stale)) {
  for (const file of readdirSync(outDir)) if (file.endsWith(".ivf")) rmSync(path.join(outDir, file))
  console.log(`VP9 4:4:4 segments (${CINEMA_SEGMENTS})…`)
  ffmpeg([
    "-i", master, "-map", "0:v:0", "-an", "-vf", `${frames},${toYuv("yuv444p")}`,
    "-c:v", "libvpx-vp9", "-profile:v", "1", "-crf", "20", "-b:v", "0",
    "-deadline", "good", "-cpu-used", "2", "-row-mt", "1", "-tile-columns", "1",
    // One packet per shown frame: no hidden alt-ref frames, so packet n is frame n.
    "-auto-alt-ref", "0", "-lag-in-frames", "0",
    "-g", String(CINEMA_GOP), "-keyint_min", String(CINEMA_GOP),
    "-f", "segment", "-segment_time", String(CINEMA_SEGMENT / CINEMA_FPS), "-segment_format", "ivf",
    "-reset_timestamps", "1", "-segment_start_number", "0", path.join(outDir, "s%d.ivf"),
  ])
}
const total = segments.reduce((sum, file) => sum + statSync(file).size, 0)
console.log(`  segments ${Math.round(total / 1024)} KB`)

const mp4 = path.join(outDir, "full.mp4")
if (stale(mp4)) {
  console.log("H.264 fallback…")
  ffmpeg([
    "-i", master, "-map", "0:v:0", "-an", "-vf", `${frames},${toYuv("yuv420p")}`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-tune", "film",
    "-g", "8", "-keyint_min", "8", "-sc_threshold", "0", "-bf", "0",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-movflags", "+faststart", mp4,
  ])
}
console.log(`  mp4      ${kb(mp4)}`)

for (const [name, frame] of [["start", CINEMA_START_FRAME], ["still", CINEMA_STILL_FRAME]]) {
  const file = path.join(outDir, `${name}.webp`)
  if (!stale(file)) continue
  ffmpeg([
    "-i", master, "-vf", `select=eq(n\\,${frame}),${crop},format=rgb24`, "-frames:v", "1",
    "-c:v", "libwebp", "-quality", "92", "-preset", "picture", file,
  ])
  console.log(`  ${name}    ${kb(file)}`)
}
