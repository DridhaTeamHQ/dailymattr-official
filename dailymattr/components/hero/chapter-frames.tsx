"use client"

import { useEffect, useRef } from "react"
import type { MotionValue } from "motion/react"
import { SCREEN_CROP, SCREEN_DIR, SCRUB_FRAMES, tourMediaUrl } from "@/lib/hero-tour.mjs"
import { CHAPTERS, TOUR_STOPS } from "./hero-chapters"
import { drawScrubPreview } from "./scrub-preview"

const FIRST = 121
const LAST = 2352
const FPS = 60
const GROUP = 15
const WIDTH = 640
const HEIGHT = 928
const SPLASH_END = 4 * FPS - FIRST + 1
const CONFIG: VideoDecoderConfig = {
  codec: "vp09.01.41.08",
  codedWidth: WIDTH,
  codedHeight: HEIGHT,
  colorSpace: { matrix: "rgb", fullRange: true, primaries: "bt709", transfer: "iec61966-2-1" },
}

type FrameGroup = { frames: VideoFrame[]; strip?: ImageBitmap | HTMLImageElement; compact: boolean; abort: AbortController; failed: boolean }
type Packet = { data: ArrayBuffer; compact: boolean }

// Each IVF group starts with a keyframe. Publish frames as they decode so the
// first visible frame doesn't have to wait for all fifteen.
async function decodeGroup(index: number, bytes: ArrayBuffer, group: FrameGroup, ready: () => void) {
  const { signal } = group.abort
  signal.throwIfAborted()
  const view = new DataView(bytes)
  let failure: DOMException | undefined
  const decoder = new VideoDecoder({
    output(frame) {
      if (signal.aborted) {
        frame.close()
        return
      }
      group.frames.push(frame)
      ready()
    },
    error(error) { failure = error },
  })
  const close = () => { if (decoder.state !== "closed") decoder.close() }
  signal.addEventListener("abort", close, { once: true })
  try {
    decoder.configure(CONFIG)
    const count = Math.min(GROUP, LAST - FIRST + 1 - index * GROUP)
    let offset = 32 // IVF file header, followed by a 12-byte header per frame.
    for (let i = 0; i < count; i++) {
      const length = view.getUint32(offset, true)
      decoder.decode(new EncodedVideoChunk({
        type: i === 0 ? "key" : "delta",
        timestamp: Math.round((index * GROUP + i) * 1e6 / FPS),
        data: new Uint8Array(bytes, offset + 12, length),
      }))
      offset += 12 + length
    }
    await decoder.flush()
    if (failure || group.frames.length !== count) throw failure ?? new Error("Incomplete chapter frames")
  } finally {
    signal.removeEventListener("abort", close)
    close()
  }
}

function release(group: FrameGroup) {
  group.abort.abort()
  for (const frame of group.frames) frame.close()
  if (group.strip && "close" in group.strip) group.strip.close()
}

async function decodeStrip(bytes: ArrayBuffer, group: FrameGroup) {
  const blob = new Blob([bytes], { type: "image/webp" })
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(blob)
    if (group.abort.signal.aborted) bitmap.close()
    else group.strip = bitmap
    return
  }
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (!group.abort.signal.aborted) group.strip = image
  } finally {
    URL.revokeObjectURL(url)
  }
}

type ChapterFrameProps = {
  time: MotionValue<number>
  target: MotionValue<number>
  presented: MotionValue<number>
  covered: MotionValue<boolean>
  buffering: MotionValue<boolean>
  splashPace: MotionValue<number>
  gestureTarget: MotionValue<number | null>
  preview: MotionValue<HTMLImageElement | null>
}

export function ChapterFrames({ time, target, covered, presented, buffering, splashPace, gestureTarget, preview }: ChapterFrameProps) {
  const layer = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const container = layer.current
    const ctx = canvas.current?.getContext("2d", { alpha: false })
    if (!container || !ctx) return
    const element = container
    const context = ctx
    const cache = new Map<number, FrameGroup>()
    const packets = new Map<number, { bytes: Promise<Packet>; abort: AbortController }>()
    const boundaryGroups = new Map<number, FrameGroup>()
    let plate: HTMLImageElement | null = null
    let plateReady: Promise<HTMLImageElement | null> | undefined
    let platePainted = false
    let center = -1
    let direction = 1
    let painted = -1
    let strips = true
    let previous = -1
    let raf = 0
    let disposed = false
    let queue: number[] = []
    let plannedReads: number[] = []
    let loading = 0
    let scrubbing = false
    let scrubHistory: number[] = []
    let skippedToward = 0
    let inFlight = 0
    let sampleStarted = 0
    let deliveredSeconds = 0
    let deliveryRate = 3

    const show = (visible: boolean) => {
      if (element.hidden === visible) element.hidden = !visible
      if (visible !== covered.get()) covered.set(visible)
    }

    function schedule() {
      if (!disposed && !raf) raf = requestAnimationFrame(draw)
    }

    function loadPlate() {
      if (!plateReady) {
        const image = new Image()
        image.src = tourMediaUrl(`${SCREEN_DIR}/plate.webp`)
        plateReady = image.decode().then(() => {
          if (!disposed) plate = image
          return plate
        }).catch(() => null)
      }
      return plateReady
    }

    function packetFor(id: number) {
      const existing = packets.get(id)
      if (existing) return existing.bytes
      const abort = new AbortController()
      const packetSeconds = (strips ? 6 : GROUP) / FPS
      if (inFlight === 0) {
        sampleStarted = performance.now()
        deliveredSeconds = 0
      }
      inFlight++
      const imageStrip = strips
      const fullUrl = imageStrip ? `/videos/home-hero-frames/${id}.webp` : `/videos/home-hero-chapters/${id}.ivf`
      const read = async (url: string, mode: RequestCache) => {
        const response = await fetch(tourMediaUrl(url), { signal: abort.signal, cache: mode })
        if (!response.ok) throw new Error("Chapter frames unavailable")
        return response.arrayBuffer()
      }
      const fetchPacket = async () => {
        if (imageStrip && id * 6 >= SPLASH_END && await loadPlate()) {
          try {
            return { data: await read(`${SCREEN_DIR}/${id}.webp`, "force-cache"), compact: true }
          } catch (error) {
            if (abort.signal.aborted) throw error
          }
        }
        const data = await read(fullUrl, "force-cache").catch(error => {
          if (abort.signal.aborted) throw error
          return read(fullUrl, "reload")
        })
        return { data, compact: false }
      }
      const bytes = fetchPacket().then(packet => {
        const now = performance.now()
        deliveredSeconds += packetSeconds
        const seconds = (now - sampleStarted) / 1000
        // Use aggregate throughput across parallel requests. Individual
        // completions arrive in bursts even on a steady connection.
        if (deliveredSeconds >= 0.35 && (seconds >= 0.75 || inFlight === 1)) {
          const rate = Math.min(4, deliveredSeconds / Math.max(0.001, seconds))
          deliveryRate = rate < deliveryRate ? rate : 0.5 * (deliveryRate + rate)
          deliveredSeconds = 0
          sampleStarted = now
        }
        return packet
      }).finally(() => {
        inFlight--
        prefetch()
      })
      // A speculative request may be evicted before the decoder awaits it.
      void bytes.catch(() => {})
      packets.set(id, { bytes, abort })
      return bytes
    }

    function prefetch() {
      for (const id of plannedReads) {
        if (disposed || inFlight >= 5) break
        if (!packets.has(id)) void packetFor(id)
      }
    }

    // The cue atlas has large gaps around chapter changes. A scrollbar can
    // cross each gap in a single refresh. Four compact sheets supply actual
    // upright frames on both sides without seeking to a future preview.
    function warmBoundaries() {
      if (boundaryGroups.size) return
      for (const chapter of CHAPTERS.slice(1)) {
        const id = Math.floor((Math.round(chapter.start * FPS) - FIRST) / 6)
        const group: FrameGroup = { frames: [], compact: true, abort: new AbortController(), failed: false }
        boundaryGroups.set(id, group)
        void loadPlate().then(async image => {
          if (!image || disposed) return
          const response = await fetch(tourMediaUrl(`${SCREEN_DIR}/${id}.webp`), { signal: group.abort.signal, cache: "force-cache" })
          if (!response.ok) return
          await decodeStrip(await response.arrayBuffer(), group)
          if (scrubbing) schedule()
        }).catch(() => {})
      }
    }

    function loadNext() {
      while (!disposed && loading < 4 && queue.length) {
        const id = queue.shift()!
        const bytes = packetFor(id)
        const group: FrameGroup = { frames: [], compact: false, abort: new AbortController(), failed: false }
        cache.set(id, group)
        loading++
        const ready = () => {
          if (id === center || buffering.get() || scrubbing) schedule()
        }
        void bytes.then(async ({ data, compact }) => {
          if (group.abort.signal.aborted) return
          group.compact = compact
          if (strips) {
            try {
              await decodeStrip(data, group)
            } catch (error) {
              if (!compact || group.abort.signal.aborted) throw error
              // Retry a corrupt compact sheet from its full-frame original.
              const response = await fetch(tourMediaUrl(`/videos/home-hero-frames/${id}.webp`), {
                signal: group.abort.signal, cache: "force-cache",
              })
              if (!response.ok) throw error
              group.compact = false
              await decodeStrip(await response.arrayBuffer(), group)
            }
          } else await decodeGroup(id, data, group, ready)
          ready()
        }).catch(() => {
          if (group.abort.signal.aborted) return
          if (!strips) {
            // Some devices report VP9 support but reject the RGB profile at
            // decode time. Keep the last picture until the same WebP frame arrives.
            strips = true
            void loadPlate()
            for (const entry of cache.values()) release(entry)
            for (const request of packets.values()) request.abort.abort()
            packets.clear()
            cache.clear()
            queue = []
            plannedReads = []
            center = -1
            update()
            return
          }
          group.failed = true
          ready()
        }).finally(() => {
          loading--
          loadNext()
        })
      }
    }

    function prepare(next: number, travel: number) {
      const direct = gestureTarget.get() === null && time.get() > 4
      if (center === next && direction === travel && scrubbing === direct) return
      scrubbing = direct
      center = next
      direction = travel
      const lastGroup = Math.floor((LAST - FIRST) / (strips ? 6 : GROUP))
      // A decoded WebP sheet is 13.6 MiB. Keep a rolling window around the
      // displayed frame and prefetch the next packets in compressed form.
      const count = direct ? 3 : strips ? (plate && center * 6 >= SPLASH_END ? 10 : 6) : 4
      const behind = 1
      const before = travel > 0 ? behind : count - 1 - behind
      const start = Math.min(Math.max(0, center - before), lastGroup + 1 - count)
      const window = Array.from({ length: count }, (_, i) => start + i)
      // Keep the available side warm at either endpoint, ready to reverse.
      window.sort((a, b) => Math.abs(a - center) - Math.abs(b - center) || (b - a) * travel)
      // Fetch beyond the decoded window. A group crossing can then go straight
      // to the decoder while HTTP reads for later groups are already in flight.
      // During a rapid scrollbar drag a requested image may arrive just
      // after the thumb passes it. Keep a bounded set of these originals
      // available as intermediate pictures while the current group loads.
      scrubHistory = direct ? [...scrubHistory.filter(id => id !== center).slice(-4), center] : []
      const keep = new Set([...window, ...scrubHistory])
      const ahead = new Set(keep)
      // At rest, fill the compressed span to the following complete screen.
      // Only five reads run concurrently and the decoded window stays small.
      const size = strips ? 6 : GROUP
      const edge = (FIRST + (center + (travel > 0 ? 1 : 0)) * size) / FPS
      const nextCue = travel > 0 ? TOUR_STOPS.find(t => t > edge) : TOUR_STOPS.findLast(t => t < edge)
      const span = nextCue === undefined ? 0 : Math.ceil(Math.abs(nextCue - edge) * FPS / size)
      const lead = strips ? Math.min(36, Math.max(15, span)) : Math.min(14, Math.max(9, span))
      for (let offset = -2; !direct && offset <= lead; offset++) {
        const id = center + offset * travel
        if (id >= 0 && id <= lastGroup) ahead.add(id)
      }
      for (const [id, packet] of packets) {
        if (ahead.has(id)) continue
        packet.abort.abort()
        packets.delete(id)
      }
      plannedReads = Array.from(ahead)
      for (const [id, group] of cache) {
        if (keep.has(id)) continue
        release(group)
        cache.delete(id)
      }
      queue = window.filter(id => !cache.has(id))
      loadNext()
      prefetch()
    }

    function decodedAhead(index: number, travel: number, size: number) {
      let cursor = index
      while (cursor >= 0 && cursor <= LAST - FIRST) {
        const id = Math.floor(cursor / size)
        const group = cache.get(id)
        const count = group?.strip ? size : group?.frames.length ?? 0
        if (cursor % size >= count) break
        cursor = travel > 0 ? id * size + count : id * size - 1
      }
      return Math.abs(cursor - index)
    }

    function draw() {
      raf = 0
      if (disposed || time.get() <= (FIRST - 1) / FPS) return
      const size = strips ? 6 : GROUP
      const index = Math.max(0, Math.min(LAST - FIRST, Math.round(time.get() * FPS) - FIRST))
      const id = Math.floor(index / size)
      const travel = Math.sign(index - previous) || direction
      prepare(id, travel)
      previous = index
      // A missing packet can require showing the next available original.
      // Do not repaint an older frame when that packet later finishes loading.
      if (!scrubbing && skippedToward === travel && (painted - index) * travel > 0) {
        buffering.set(false)
        return
      }
      skippedToward = 0
      const group = cache.get(id)
      const cell = index % size
      const frame = group?.frames[cell]
      if (!group?.strip && !frame) {
        const waiting = !scrubbing && !group?.failed
        splashPace.set(index < SPLASH_END && waiting ? 0 : 1)
        buffering.set(waiting && index >= SPLASH_END)
        const sheet = preview.get()
        if (scrubbing) {
          // Preview only frames the scrollbar has already passed. A nearest
          // cue on the far side of the target would undo the gesture when its
          // earlier, exact frame arrived a few milliseconds later.
          const targetFrame = FIRST + index
          const current = painted < 0 ? -1 : FIRST + painted
          const first = travel > 0 ? Math.max(FIRST, current) : targetFrame
          const end = (travel > 0 ? targetFrame : current < 0 ? LAST : current) + 1
          let closest = current
          let decoded: FrameGroup | undefined
          let chosenSize = size
          const consider = (cachedId: number, available: FrameGroup, packetSize: number) => {
            const start = FIRST + cachedId * packetSize
            const count = available.strip ? packetSize : available.frames.length
            const low = Math.max(first, start)
            const high = Math.min(end - 1, LAST, start + count - 1)
            if (low > high) return
            const candidate = travel > 0 ? high : low
            if (closest >= FIRST && Math.abs(candidate - targetFrame) >= Math.abs(closest - targetFrame)) return
            closest = candidate
            decoded = available
            chosenSize = packetSize
          }
          for (const [cachedId, group] of cache) consider(cachedId, group, size)
          for (const [cachedId, group] of boundaryGroups) consider(cachedId, group, 6)
          const shown = sheet ? drawScrubPreview(context, sheet, targetFrame, closest, first, end) : closest
          if (shown >= FIRST) {
            if (decoded && shown === closest) paint(decoded, shown - FIRST, chosenSize)
            else {
              if (shown !== current) platePainted = false
              painted = shown - FIRST
              presented.set(shown / FPS)
            }
            show(true)
          }
        } else if (group?.failed) {
          // Prefer an adjacent decoded frame over a longer skip to a cue.
          const fallback = travel > 0
            ? SCRUB_FRAMES.find(f => f >= FIRST + index) ?? SCRUB_FRAMES[SCRUB_FRAMES.length - 1]
            : SCRUB_FRAMES.findLast(f => f <= FIRST + index) ?? FIRST
          let next = index + travel
          const limit = fallback - FIRST
          while ((limit - next) * travel > 0) {
            const nearby = cache.get(Math.floor(next / size))
            if (nearby?.strip || nearby?.frames[next % size]) break
            next += travel
          }
          if ((limit - next) * travel > 0) {
            const nearby = cache.get(Math.floor(next / size))!
            paint(nearby, next, size)
          } else if (sheet) {
            drawScrubPreview(context, sheet, fallback, -1, fallback, fallback + 1)
            platePainted = false
            painted = limit
            presented.set(fallback / FPS)
          } else {
            // Let the native video seek while the last valid canvas frame
            // protects the handoff. A failed preview must not lock scrolling.
            covered.set(false)
            const video = element.parentElement?.querySelector("video")
            if (painted < 0 || (video && video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - time.get()) < 0.1)) {
              element.hidden = true
            }
            return
          }
          skippedToward = travel
          show(true)
        }
        return
      }
      const runway = decodedAhead(index, travel, size)
      const remaining = Math.abs(Math.round(target.get() * FPS) - FIRST - index)
      // Refill a short runway before resuming after a network underrun.
      if (buffering.get() && !scrubbing) {
        const firstMissing = Math.floor((index + travel * runway) / size)
        if (runway < Math.min(remaining + 1, size * 2) && !cache.get(firstMissing)?.failed) return
      }
      buffering.set(false)
      let pace = 1
      if (strips && index < SPLASH_END && direction > 0) {
        // Ease off as the decoded runway gets short on a cold connection.
        // Once the rest of the splash is ready, play at its authored speed.
        let ready = (id + 1) * size
        while (ready < SPLASH_END && cache.get(ready / size)?.strip) ready += size
        if (ready < SPLASH_END) pace = Math.max(0.45, Math.min(1, (ready - index) / (FPS * 0.5)))
      } else if (index >= SPLASH_END && !scrubbing) {
        // Sustain the connection's real source-frame rate. Spare decoded
        // frames absorb network jitter; spend them gradually on a fast link.
        const slow = deliveryRate < 1
        const headroom = (runway - (slow ? 32 : strips ? 18 : 27)) / FPS
        const sustainable = deliveryRate + headroom * 1.6
        pace = remaining < runway ? 3 : Math.max(0.20, Math.min(3, sustainable, runway / (FPS * (slow ? 1 : 0.36))))
      }
      splashPace.set(pace)
      if (painted !== index) paint(group, index, size)
      show(true)
    }

    function paint(group: FrameGroup, index: number, size: number) {
      const cell = index % size
      if (group.strip && group.compact && plate) {
        if (!platePainted) context.drawImage(plate, 0, 0)
        const { x, y, width, height } = SCREEN_CROP
        context.drawImage(group.strip, (cell % 3) * width, Math.floor(cell / 3) * height, width, height, x, y, width, height)
        platePainted = true
      } else {
        if (group.strip) context.drawImage(group.strip, (cell % 3) * WIDTH, Math.floor(cell / 3) * HEIGHT, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT)
        else context.drawImage(group.frames[cell], 0, 0)
        platePainted = false
      }
      painted = index
      presented.set((FIRST + index) / FPS)
    }

    function update() {
      if (gestureTarget.get() === null && time.get() > 35 / FPS) warmBoundaries()
      if (time.get() <= (FIRST - 1) / FPS) {
        painted = previous = -1
        skippedToward = 0
        splashPace.set(1)
        buffering.set(false)
        show(false)
        prepare(0, 1)
      } else {
        // The playback clock already runs on animation frames. Present in the
        // same refresh so captions and source pixels advance together.
        cancelAnimationFrame(raf)
        draw()
      }
    }

    let unsubscribe: (() => void) | undefined
    async function start() {
      if (!window.matchMedia("(pointer: coarse)").matches && typeof VideoDecoder !== "undefined") {
        try { strips = !(await VideoDecoder.isConfigSupported(CONFIG)).supported }
        catch { strips = true }
      }
      if (disposed) return
      if (strips) void loadPlate()
      update()
      const offTime = time.on("change", update)
      const offTarget = target.on("change", goal => {
        if (center < 0) return
        const travel = Math.sign(goal - time.get())
        if (travel && travel !== direction) {
          buffering.set(false)
          skippedToward = 0
          prepare(center, travel)
        }
        if (buffering.get()) schedule()
      })
      const offPreview = preview.on("change", schedule)
      unsubscribe = () => { offTime(); offTarget(); offPreview() }
    }
    void start()
    return () => {
      disposed = true
      splashPace.set(1)
      cancelAnimationFrame(raf)
      unsubscribe?.()
      for (const group of cache.values()) release(group)
      for (const group of boundaryGroups.values()) release(group)
      for (const packet of packets.values()) packet.abort.abort()
      element.hidden = true
      covered.set(false)
      buffering.set(false)
    }
  }, [covered, time, presented, target, buffering, splashPace, gestureTarget, preview])

  return (
    <div ref={layer} hidden aria-hidden="true" className="pointer-events-none absolute inset-0 bg-white">
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} className="absolute"
        style={{ left: `${700 / 1920 * 100}%`, top: `${152 / 1080 * 100}%`, width: `${WIDTH / 1920 * 100}%`, height: `${HEIGHT / 1080 * 100}%` }}
      />
    </div>
  )
}
