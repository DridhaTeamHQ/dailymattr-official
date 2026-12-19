// Makes the home hero's matte: `npm run hero-matte`.
//
// The hero's frames have the page's white baked in around the phone and hand. The NIA chapter
// turns the stage dark and the light behind the phone shows around the hand, so the white has to go.
// Once the phone has come to rest in the hand (frame index MATTE_FROM on) the hand doesn't move,
// so one alpha mask covers every tour frame: a pixel is background where it is white in every
// frame and that white reaches the edge of the crop (the phone's own white text never does).
// Its edge is pulled in by two pixels so no white rim shows against the dark stage.
//
// Reads public/videos/home-hero-cinema/full.mp4 (`npm run hero-cinema`) and writes matte.png
// next to it: white, with the hand and phone's coverage in its alpha. Needs ffmpeg on PATH.

import { spawn } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

import { CINEMA_CROP, CINEMA_DIR, CINEMA_MATTE_FROM } from "../lib/hero-cinema.mjs"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const dir = path.join(root, "public", CINEMA_DIR)
const { width: W, height: H } = CINEMA_CROP
const FRAME = W * H * 3
/** Every STEP-th frame is enough: the hand holds still, only the screen changes. */
const STEP = 4

/** The darkest each pixel gets (min of R, G, B) over the tour's frames. */
const darkest = new Uint8Array(W * H).fill(255)

await new Promise((resolve, reject) => {
  const ffmpeg = spawn(
    "ffmpeg",
    ["-v", "error", "-i", path.join(dir, "full.mp4"), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
    { stdio: ["ignore", "pipe", "inherit"] },
  )
  let pending = Buffer.alloc(0)
  let index = 0
  ffmpeg.stdout.on("data", (chunk) => {
    pending = Buffer.concat([pending, chunk])
    while (pending.length >= FRAME) {
      if (index >= CINEMA_MATTE_FROM && index % STEP === 0) {
        for (let i = 0, j = 0; i < W * H; i++, j += 3) {
          const m = Math.min(pending[j], pending[j + 1], pending[j + 2])
          if (m < darkest[i]) darkest[i] = m
        }
      }
      pending = pending.subarray(FRAME)
      index++
    }
  })
  ffmpeg.on("error", reject)
  ffmpeg.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))))
})

// Background: near-white pixels connected to the crop's edge (flood fill from the border).
const NEAR_WHITE = 226
const background = new Uint8Array(W * H)
const stack = []
const push = (x, y) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return
  const i = y * W + x
  if (background[i] || darkest[i] < NEAR_WHITE) return
  background[i] = 1
  stack.push(i)
}
for (let x = 0; x < W; x++) {
  push(x, 0)
  push(x, H - 1)
}
for (let y = 0; y < H; y++) {
  push(0, y)
  push(W - 1, y)
}
while (stack.length) {
  const i = stack.pop()
  const x = i % W
  const y = (i - x) / W
  push(x + 1, y)
  push(x - 1, y)
  push(x, y + 1)
  push(x, y - 1)
}

// Coverage: solid inside; in the background, how far from white (the anti-aliased edge).
const alpha = new Float32Array(W * H)
for (let i = 0; i < W * H; i++) {
  alpha[i] = background[i] ? Math.min(1, Math.max(0, (250 - darkest[i]) / (250 - NEAR_WHITE))) : 1
}
// Pull the edge in by two pixels (3×3 minimum), then soften it a touch (3×3 box).
const pass = (from, combine, start) => {
  const out = new Float32Array(W * H)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let acc = start
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = Math.min(W - 1, Math.max(0, x + dx))
          const yy = Math.min(H - 1, Math.max(0, y + dy))
          acc = combine(acc, from[yy * W + xx])
        }
      }
      out[y * W + x] = acc
    }
  }
  return out
}
const eroded = pass(pass(alpha, Math.min, 1), Math.min, 1)
const soft = pass(eroded, (a, b) => a + b / 9, 0)

const rgba = Buffer.alloc(W * H * 4, 255)
for (let i = 0; i < W * H; i++) rgba[i * 4 + 3] = Math.round(soft[i] * 255)
const out = path.join(dir, "matte.png")
await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9, palette: false }).toFile(out)
console.log(`wrote ${path.relative(root, out)}`)
