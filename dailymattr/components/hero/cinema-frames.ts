import {
  CINEMA_CODEC,
  CINEMA_CROP,
  CINEMA_FPS,
  CINEMA_FRAME_COUNT,
  CINEMA_GOP,
  CINEMA_SEGMENT,
  CINEMA_SEGMENTS,
  cinemaSegmentUrl,
  cinemaUrl,
} from "@/lib/hero-cinema.mjs"

/**
 * The hero's frames, chosen by scroll position. Two sources, one interface:
 *
 * - WebCodecs (Chrome, Edge, Firefox, Android): the VP9 4:4:4 segments are decoded frame by
 *   frame, so the exact frame for any scroll position is painted, in either direction, with the
 *   phone screen's coloured text at full resolution. Frames are decoded from the keyframe before
 *   them (at most CINEMA_GOP − 1 extra), and the group before the current one is decoded ahead
 *   while scrolling back, so reverse scrubbing is as immediate as forward.
 * - A <video> (Safari, iOS, or if the decoder fails): the H.264 copy, fetched whole and then
 *   seeked to each frame, as Apple's product pages do; the few frames a screen change is drawn
 *   from are copied as they are seeked to.
 *
 * Neither plays on its own: a frame only changes when `seek` is called. Until the asked-for frame
 * is ready, `frame()` returns the closest decoded frame between the last one shown and the target,
 * never one past it, so a fast scroll shows real frames converging on where the scroll stopped
 * rather than a blank, a blur or a jump back.
 */

export type ShownFrame = { image: CanvasImageSource; index: number }

export interface FrameSource {
  /**
   * Ask for a frame: 0 … CINEMA_FRAME_COUNT − 1. `keep` lists other frames the picture needs
   * at the same time (a screen change drawn between two frames): decoded after the target and
   * held until they are no longer asked for.
   */
  seek(index: number, keep?: readonly number[]): void
  /** What to paint now (see above), or null before any frame is available. */
  frame(): ShownFrame | null
  /** A decoded frame, if it is ready (for the frames named in `keep`); null otherwise. */
  peek(index: number): CanvasImageSource | null
  /** Start fetching the rest of the frames (the first scroll). */
  warm(): void
  /** Release decoded frames while the hero is far off screen. */
  sleep(): void
  destroy(): void
}

const LAST = CINEMA_FRAME_COUNT - 1
const clampIndex = (i: number) => Math.max(0, Math.min(LAST, Math.round(i)))
const gopStart = (i: number) => i - (i % CINEMA_GOP)
const segmentOf = (i: number) => Math.floor(i / CINEMA_SEGMENT)

const CONFIG: VideoDecoderConfig = {
  codec: CINEMA_CODEC,
  codedWidth: CINEMA_CROP.width,
  codedHeight: CINEMA_CROP.height,
  // Output each frame as soon as it is decoded: the frame asked for is usually the last fed.
  optimizeForLatency: true,
}

/** Whether this browser can decode the VP9 4:4:4 segments. */
export async function canDecodeFrames() {
  if (typeof VideoDecoder === "undefined" || typeof EncodedVideoChunk === "undefined") return false
  try {
    return !!(await VideoDecoder.isConfigSupported(CONFIG)).supported
  } catch {
    return false
  }
}

type Packet = { data: Uint8Array; key: boolean }

/** Splits an IVF file (32-byte header, then a 12-byte header per frame) into its frames. */
function parseIvf(buffer: ArrayBuffer, first: number): Packet[] {
  const view = new DataView(buffer)
  const packets: Packet[] = []
  let offset = view.getUint16(6, true) // header length, 32
  while (offset + 12 <= buffer.byteLength) {
    const length = view.getUint32(offset, true)
    const start = offset + 12
    if (start + length > buffer.byteLength) break
    const index = first + packets.length
    packets.push({ data: new Uint8Array(buffer, start, length), key: index % CINEMA_GOP === 0 })
    offset = start + length
  }
  return packets
}

/**
 * Fetches the one-second segments: the one a frame needs first, then onwards in the direction
 * of travel, a few at a time. Before `warm`, only the opening's segments are fetched, so a
 * visitor who never scrolls doesn't download the whole tour.
 */
class SegmentStore {
  private packets: (Packet[] | undefined)[] = []
  private pending = new Map<number, AbortController>()
  private failures = new Map<number, number>()
  private warmed = false
  private focus = 0
  private direction = 1
  private disposed = false

  constructor(private readonly onLoad: () => void) {}

  get(index: number) {
    return this.packets[segmentOf(index)]?.[index % CINEMA_SEGMENT]
  }

  /** Fetch around a frame, nearest first. */
  want(index: number, direction: number) {
    this.focus = segmentOf(index)
    this.direction = direction || this.direction
    this.pump()
  }

  warm() {
    if (this.warmed) return
    this.warmed = true
    this.pump()
  }

  private order() {
    const ahead: number[] = []
    const behind: number[] = []
    const reach = this.warmed ? CINEMA_SEGMENTS : 2
    for (let d = 0; d < reach; d++) {
      const forward = this.focus + d * this.direction
      const backward = this.focus - (d + 1) * this.direction
      if (forward >= 0 && forward < CINEMA_SEGMENTS) ahead.push(forward)
      if (d < 2 && backward >= 0 && backward < CINEMA_SEGMENTS) behind.push(backward)
    }
    // The segment in view, the next one each way, then the rest ahead.
    const [current, ...rest] = ahead
    return [current, ...behind.slice(0, 1), ...rest, ...behind.slice(1)].filter((i) => i !== undefined)
  }

  private pump() {
    if (this.disposed) return
    for (const i of this.order()) {
      if (this.pending.size >= 3) break
      if (this.packets[i] || this.pending.has(i) || (this.failures.get(i) ?? 0) >= 3) continue
      this.fetch(i)
    }
  }

  private fetch(i: number) {
    const abort = new AbortController()
    this.pending.set(i, abort)
    const near = Math.abs(i - this.focus) <= 1
    fetch(cinemaSegmentUrl(i), { signal: abort.signal, priority: near ? "high" : "low" })
      .then((response) => {
        if (!response.ok) throw new Error(`Hero frames ${i}: HTTP ${response.status}`)
        return response.arrayBuffer()
      })
      .then((buffer) => {
        if (this.disposed) return
        this.packets[i] = parseIvf(buffer, i * CINEMA_SEGMENT)
        this.onLoad()
      })
      .catch(() => {
        if (!abort.signal.aborted) this.failures.set(i, (this.failures.get(i) ?? 0) + 1)
      })
      .finally(() => {
        this.pending.delete(i)
        this.pump()
      })
  }

  destroy() {
    this.disposed = true
    for (const abort of this.pending.values()) abort.abort()
    this.pending.clear()
    this.packets = []
  }
}

/** Decoded frames kept at once, about 1.9 MB each (4:4:4 at 664×928). */
const FRAME_BUDGET = { fine: 48, coarse: 32 }

class DecodedFrames implements FrameSource {
  private decoder: VideoDecoder | null = null
  private store: SegmentStore
  private cache = new Map<number, VideoFrame>()
  private budget: number
  private target = 0
  private direction = 1
  /** Other frames the picture needs now (see FrameSource.seek). */
  private keep: number[] = []
  /** The run being fed to the decoder: from keyframe `runKey`, fed up to `fed`, output up to `received`. */
  private runKey = -1
  private fed = -1
  private received = -1
  private shown: { frame: VideoFrame; index: number } | null = null
  private disposed = false
  private broken = false

  constructor(
    private readonly onFrame: () => void,
    private readonly onError: () => void,
  ) {
    this.budget = window.matchMedia("(pointer: coarse)").matches ? FRAME_BUDGET.coarse : FRAME_BUDGET.fine
    this.store = new SegmentStore(() => this.pump())
    this.store.want(0, 1)
  }

  seek(index: number, keep: readonly number[] = []) {
    const next = clampIndex(index)
    const kept = keep.map(clampIndex).filter((i) => i !== next)
    const sameKeep = kept.length === this.keep.length && kept.every((i, k) => i === this.keep[k])
    if (next === this.target && sameKeep) return
    this.keep = kept
    if (next !== this.target) {
      this.direction = Math.sign(next - this.target) || this.direction
      this.target = next
      this.store.want(next, this.direction)
    }
    this.pump()
  }

  peek(index: number) {
    return this.cache.get(index) ?? null
  }

  warm() {
    this.store.warm()
  }

  sleep() {
    if (!this.cache.size) return
    if (this.decoder?.state === "configured") this.decoder.reset()
    this.runKey = this.fed = this.received = -1
    for (const frame of this.cache.values()) frame.close()
    this.cache.clear()
  }

  frame(): ShownFrame | null {
    const exact = this.cache.get(this.target)
    if (exact) return this.show(exact, this.target)
    if (!this.shown) {
      // Nothing shown yet: the nearest decoded frame at all.
      let best = -1
      for (const i of this.cache.keys()) if (best < 0 || Math.abs(i - this.target) < Math.abs(best - this.target)) best = i
      return best < 0 ? null : this.show(this.cache.get(best)!, best)
    }
    // On the way to the target: the decoded frame closest to it that is not past it.
    const from = this.shown.index
    const low = Math.min(from, this.target)
    const high = Math.max(from, this.target)
    let best = from
    for (const i of this.cache.keys()) {
      if (i < low || i > high) continue
      if (Math.abs(i - this.target) < Math.abs(best - this.target)) best = i
    }
    const cached = this.cache.get(best)
    return cached ? this.show(cached, best) : { image: this.shown.frame, index: from }
  }

  private show(frame: VideoFrame, index: number): ShownFrame {
    if (this.shown?.index !== index) {
      this.shown?.frame.close()
      // A clone: the cache may close its copy while this one is still on screen.
      this.shown = { frame: frame.clone(), index }
    }
    return { image: this.shown.frame, index }
  }

  private ensureDecoder() {
    if (this.decoder && this.decoder.state === "configured") return this.decoder
    if (!this.decoder || this.decoder.state === "closed") {
      this.decoder = new VideoDecoder({
        output: (frame) => this.receive(frame),
        error: () => this.fail(),
      })
      this.decoder.addEventListener("dequeue", () => this.pump())
    }
    this.decoder.configure(CONFIG)
    return this.decoder
  }

  private fail() {
    if (this.broken) return
    this.broken = true
    this.onError()
  }

  private receive(frame: VideoFrame) {
    const index = Math.round(frame.timestamp)
    if (index >= this.runKey && index <= this.fed) this.received = Math.max(this.received, index)
    if (this.disposed || this.cache.has(index)) {
      frame.close()
      return
    }
    this.cache.set(index, frame)
    this.evict()
    if (index === this.target || this.between(index) || this.keep.includes(index)) this.onFrame()
  }

  /** Whether a frame lies between the one on screen and the target (worth painting now). */
  private between(index: number) {
    const from = this.shown?.index ?? index
    return index >= Math.min(from, this.target) && index <= Math.max(from, this.target)
  }

  /**
   * Drop the frames least likely to be needed: never the target or the frames kept with it,
   * and the frames the decoder is warming (the next group ahead, or the groups behind when
   * scrolling back) only if nothing else is left. Farthest first, those behind the direction of
   * travel before those ahead. Without the warm window protected, a full cache could drop the
   * very frames being decoded and decode them again forever.
   */
  private evict() {
    const target = this.target
    const low = this.direction > 0 ? target : gopStart(target) - CINEMA_GOP
    const high = this.direction > 0 ? target + CINEMA_GOP : target
    while (this.cache.size > this.budget) {
      let worst = -1
      let worstCost = -1
      for (const i of this.cache.keys()) {
        if (i === target || this.keep.includes(i)) continue
        if (i >= low && i <= high) continue
        const offset = (i - target) * this.direction
        const cost = offset < 0 ? -offset * 1.5 : offset
        if (cost > worstCost) {
          worst = i
          worstCost = cost
        }
      }
      if (worst < 0) break
      this.cache.get(worst)!.close()
      this.cache.delete(worst)
    }
  }

  /** Start a new run at a keyframe, dropping whatever the decoder still had queued. */
  private restart(key: number) {
    const decoder = this.ensureDecoder()
    if (this.runKey >= 0 && (decoder.decodeQueueSize > 0 || this.fed >= 0)) {
      decoder.reset()
      this.ensureDecoder()
    }
    this.runKey = key
    this.fed = this.received = key - 1
  }

  /** Feed the decoder up to `end`, as far as the fetched segments go. */
  private feed(end: number) {
    const decoder = this.ensureDecoder()
    while (this.fed < end && decoder.decodeQueueSize < 6) {
      const index = this.fed + 1
      const packet = this.store.get(index)
      if (!packet) {
        this.store.want(index, 1)
        return false
      }
      if (index === this.runKey && !packet.key) return false
      try {
        decoder.decode(new EncodedVideoChunk({ type: packet.key ? "key" : "delta", timestamp: index, data: packet.data }))
      } catch {
        this.fail()
        return false
      }
      this.fed = index
    }
    return this.fed >= end
  }

  /**
   * Get frame `want` decoded, feeding on up to `end`: carry on with the current run if it
   * started at or before `want` and has either already fed it (its output is on its way) or
   * is no further behind than `want`'s own keyframe; otherwise restart at that keyframe.
   * A run is only restarted when it cannot deliver, so outputs on their way are never thrown
   * away (each restart resets the decoder, which used to set off another restart, forever).
   */
  private decodeToward(want: number, end: number) {
    const key = gopStart(want)
    const running = this.runKey >= 0 && this.runKey <= want
    const onItsWay = running && this.fed >= want && this.received < want
    const continuing = running && this.fed < want && this.fed >= key - 1
    if (!onItsWay && !continuing) this.restart(key)
    this.feed(Math.max(end, Math.min(LAST, want + 1)))
  }

  private firstMissing(from: number, to: number) {
    for (let i = Math.max(0, from); i <= Math.min(LAST, to); i++) if (!this.cache.has(i)) return i
    return -1
  }

  /**
   * Keep the decoder busy with the most useful work: the target, then the frames kept with it,
   * then the next group ahead, or when scrolling back the rest of the target's group and the
   * group before, so the next frames are ready before the scroll reaches them.
   */
  private pump() {
    if (this.disposed || this.broken) return
    const target = this.target
    try {
      if (!this.cache.has(target)) return this.decodeToward(target, target)
      for (const i of this.keep) if (!this.cache.has(i)) return this.decodeToward(i, i)
      if (this.direction > 0) {
        const end = Math.min(LAST, target + CINEMA_GOP)
        const want = this.firstMissing(target + 1, end)
        if (want >= 0) this.decodeToward(want, end)
        return
      }
      const key = gopStart(target)
      let want = this.firstMissing(key, target)
      if (want >= 0) return this.decodeToward(want, target)
      if (key === 0) return
      want = this.firstMissing(key - CINEMA_GOP, key - 1)
      if (want >= 0) this.decodeToward(want, key - 1)
    } catch {
      this.fail()
    }
  }

  destroy() {
    this.disposed = true
    this.store.destroy()
    if (this.decoder && this.decoder.state !== "closed") this.decoder.close()
    for (const frame of this.cache.values()) frame.close()
    this.cache.clear()
    this.shown?.frame.close()
    this.shown = null
  }
}

/** Copies of the video's frames kept for screen changes (each a canvas of the crop's size). */
const SNAPSHOTS = 5

/**
 * The H.264 fallback: fetched whole (iOS only decodes a paused video's frames from memory), then
 * seeked. During a screen change, the frames it is drawn between are seeked to in turn and
 * copied, since the video shows one frame at a time.
 */
class SeekedFrames implements FrameSource {
  private video: HTMLVideoElement
  private target = 0
  private keep: number[] = []
  /** The frame the video was last seeked to (being seeked to while `seeking`), and the one it shows. */
  private asked = -1
  private showing = -1
  /** The last target the video showed, for `frame()` while it is seeking elsewhere. */
  private shown = -1
  private seeking = false
  private ready = false
  private snapshots = new Map<number, HTMLCanvasElement>()
  private url = ""
  private abort = new AbortController()
  private disposed = false

  constructor(private readonly onFrame: () => void) {
    const video = document.createElement("video")
    video.muted = true
    video.playsInline = true
    video.preload = "auto"
    video.setAttribute("aria-hidden", "true")
    this.video = video
    video.addEventListener("seeked", () => {
      this.seeking = false
      this.showing = this.asked
      if (this.keep.length) this.snapshot(this.showing)
      if (this.showing === this.target) this.shown = this.showing
      this.onFrame()
      this.update()
    })
    video.addEventListener("loadeddata", () => {
      this.ready = true
      this.update()
    })
    fetch(cinemaUrl("full.mp4"), { signal: this.abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Hero video: HTTP ${response.status}`)
        return response.blob()
      })
      .then((blob) => {
        if (this.disposed) return
        this.url = URL.createObjectURL(blob)
        video.src = this.url
        video.load()
      })
      .catch(() => {})
  }

  /** Keep a copy of the frame on show, most recently used last. */
  private snapshot(index: number) {
    let canvas = this.snapshots.get(index)
    if (canvas) {
      this.snapshots.delete(index)
    } else {
      const oldest = this.snapshots.size >= SNAPSHOTS ? this.snapshots.keys().next().value : undefined
      if (oldest !== undefined) {
        canvas = this.snapshots.get(oldest)
        this.snapshots.delete(oldest)
      }
      if (!canvas) {
        canvas = document.createElement("canvas")
        canvas.width = CINEMA_CROP.width
        canvas.height = CINEMA_CROP.height
      }
      canvas.getContext("2d")?.drawImage(this.video, 0, 0, CINEMA_CROP.width, CINEMA_CROP.height)
    }
    this.snapshots.set(index, canvas)
  }

  /** Seek to the target, then to any kept frame not copied yet, one at a time. */
  private update() {
    if (!this.ready || this.seeking || this.disposed) return
    let next = -1
    if (this.showing !== this.target && !(this.keep.length && this.snapshots.has(this.target))) next = this.target
    else next = this.keep.find((i) => i !== this.showing && !this.snapshots.has(i)) ?? -1
    if (next < 0) return
    this.asked = next
    this.seeking = true
    // The middle of the frame, so rounding never lands on its neighbour.
    this.video.currentTime = (next + 0.5) / CINEMA_FPS
  }

  seek(index: number, keep: readonly number[] = []) {
    this.target = clampIndex(index)
    this.keep = keep.map(clampIndex).filter((i) => i !== this.target)
    if (this.keep.length && this.showing === this.target && !this.snapshots.has(this.target)) this.snapshot(this.target)
    this.update()
  }

  warm() {}

  sleep() {
    this.snapshots.clear()
  }

  frame(): ShownFrame | null {
    if (!this.ready) return null
    if (this.showing === this.target && !this.seeking) return { image: this.video, index: this.target }
    const copy = this.snapshots.get(this.target) ?? (this.shown >= 0 ? this.snapshots.get(this.shown) : undefined)
    if (copy) return { image: copy, index: this.snapshots.has(this.target) ? this.target : this.shown }
    // The video may be on a kept frame next to the target: still a real frame of this stretch.
    return this.showing >= 0 ? { image: this.video, index: this.showing } : null
  }

  peek(index: number) {
    return this.snapshots.get(index) ?? null
  }

  destroy() {
    this.disposed = true
    this.abort.abort()
    this.snapshots.clear()
    this.video.removeAttribute("src")
    this.video.load()
    if (this.url) URL.revokeObjectURL(this.url)
  }
}

/**
 * The best frame source this browser supports. `onFrame` runs whenever a newly available frame
 * should be painted.
 */
export async function createFrameSource(onFrame: () => void): Promise<FrameSource> {
  if (await canDecodeFrames()) {
    let fallback: FrameSource | null = null
    let decoded: DecodedFrames | null = null
    // If the decoder fails at runtime (some devices claim VP9 4:4:4 and then reject it), hand
    // over to the video without losing the place.
    const proxy: FrameSource = {
      seek: (index, keep) => (fallback ?? decoded)!.seek(index, keep),
      frame: () => (fallback ? fallback.frame() ?? decoded?.frame() ?? null : decoded!.frame()),
      peek: (index) => (fallback ?? decoded)!.peek(index),
      warm: () => (fallback ?? decoded)!.warm(),
      sleep: () => (fallback ?? decoded)!.sleep(),
      destroy: () => {
        decoded?.destroy()
        fallback?.destroy()
      },
    }
    let target = 0
    let keep: readonly number[] = []
    const seek = proxy.seek
    proxy.seek = (index, kept) => {
      target = index
      keep = kept ?? []
      seek(index, kept)
    }
    decoded = new DecodedFrames(onFrame, () => {
      fallback = new SeekedFrames(onFrame)
      fallback.seek(target, keep)
    })
    return proxy
  }
  return new SeekedFrames(onFrame)
}
