/**
 * The tour's screen changes, drawn smoothly between the film's own frames.
 *
 * In the film each change (a feed swipe, NIA's panel rising and falling, a screen pushed in or
 * out) takes a third of a second, about 10–19 distinct pictures, each a big step from the last:
 * scrubbed one frame at a time it jumps, however slowly the page scrolls. But every one of them
 * is pieces of the screen sliding rigidly: the outgoing story and the incoming one, the panel
 * over a dimming background, the new page over the old. Their positions were measured on every
 * frame of the master, to a sixteenth of a pixel (docs/hero-smoothing-wip), so any position in
 * between can be drawn: each piece cut from a real frame, moved to where it is at that point,
 * and nothing drawn over anything else translucently, so there is never a double image.
 *
 * Everything here is in the crop's pixels (664 × 928, CINEMA_CROP). Each move lists keys: a
 * frame of the film and where its pieces are on it. Between two keys (k, λ) every position is
 * interpolated, and the pieces come from those two frames (and a fixed one, for pushes).
 */

type Rect = readonly [x0: number, y0: number, x1: number, y1: number]

/**
 * A feed swipe: the outgoing story moves out across `window` and the incoming one follows.
 * Keys: [frame, out, in, split]: how far the outgoing story has moved, where the incoming one's
 * leading edge is, and where the cut between them is drawn (along `axis`).
 */
type Pager = {
  kind: "pager"
  axis: "x" | "y"
  window: Rect
  keys: readonly (readonly [frame: number, out: number, inn: number, split: number])[]
  /**
   * The incoming picture's source while its card is still opening (keys before `before`): it is
   * uncovered faster than it moves, so no frame of the swipe itself shows all of what is needed.
   */
  media?: { frame: number; inn: number; before: number }
}

/**
 * NIA's panel rising over the dimmed screen (up) or falling away (down).
 * Keys: [frame, top, shade]: the panel's top edge and how bright the screen behind it is.
 */
type Sheet = {
  kind: "sheet"
  dir: "up" | "down"
  keys: readonly (readonly [frame: number, top: number, shade: number])[]
}

/**
 * A page pushed in from the right over the one before (in) or back off it (out). The page
 * behind moves left a third as far, in a soft shadow; the island and (Trax) tab bar stay put.
 * Keys: [frame, edge, back]: the front page's left edge and how far the page behind has moved.
 */
type Push = {
  kind: "push"
  dir: "in" | "out"
  /** The page behind, as it rests before the push (unshadowed). */
  rest: number
  /** Rows below this stay as they are (a tab bar that doesn't move with the pages). */
  bottom: number
  keys: readonly (readonly [frame: number, edge: number, back: number])[]
}

export type Move = (Pager | Sheet | Push) & {
  name: string
  /** Stage heights of scroll the move takes. */
  scroll: number
}

/** The phone's screen and its island, in the crop (x0, y0, x1, y1, corner radius). */
const SCREEN = { x0: 121, y0: 18, x1: 449, y1: 699, r: 50 }
const ISLAND = { x0: 232, y0: 27, x1: 337, y1: 57, r: 15 }
/** The feed's tab bar ends here: the panel's dimming starts below it. */
const FEED_TOP = 88
/** The status bar's colour, behind the island (pushes move the page under it). */
const STATUS_FILL = "rgb(29 29 33)"
/** The shadow the front page casts on the one behind: opacity 0.5, 1.5 … 18.5 px from its edge. */
const SHADOW = [0.56, 0.56, 0.557, 0.532, 0.507, 0.474, 0.433, 0.386, 0.337, 0.285, 0.229, 0.191, 0.146, 0.098, 0.064, 0.033, 0.017, 0.007, 0]
/** …which grows in over the first SHADOW_IN px of the push. */
const SHADOW_IN = 24

export const MOVES: Move[] = [
  {
    name: "presenter-to-text",
    kind: "pager",
    axis: "x",
    window: [121, 88, 449, 648],
    scroll: 0.17,
    keys: [
      [573, 0, 452.03, 449.5], [574, -52.046, 399.984, 397.454], [576, -104.827, 347.203, 344.673],
      [578, -149.296, 302.734, 300.204], [580, -186.827, 265.203, 262.673], [582, -218.265, 233.765, 231.235],
      [584, -244.671, 207.358, 204.829], [586, -266.546, 185.484, 182.954], [588, -284.484, 167.546, 165.016],
      [590, -298.921, 153.108, 150.579], [592, -310.077, 141.953, 139.423], [594, -318.342, 133.688, 131.158],
      [596, -324.092, 127.938, 125.408], [598, -327.905, 124.125, 121.595], [600, -330.03, 122, 119.47],
      [602, -331.03, 121, 118.47],
    ],
  },
  {
    name: "text-to-bitcoin",
    kind: "pager",
    axis: "y",
    window: [121, 88, 449, 651],
    scroll: 0.28,
    keys: [
      [651, 0, 651.375, 649.2], [652, -80.312, 571.062, 568.888], [654, -164.125, 487.25, 485.075],
      [656, -236.188, 415.188, 413.013], [658, -297.688, 353.688, 351.513], [660, -350.156, 301.219, 299.044],
      [662, -394.812, 256.562, 254.388], [664, -432.594, 218.781, 216.606], [666, -464.344, 187.031, 184.857],
      [668, -490.562, 160.812, 158.638], [670, -511.906, 139.469, 137.294], [672, -528.688, 122.688, 120.513],
      [674, -541.375, 110, 107.825], [676, -550.563, 100.812, 98.637], [678, -556.813, 94.562, 92.387],
      [680, -560.625, 90.75, 88.575], [682, -562.563, 88.812, 86.637], [684, -563.375, 88, 85.825],
    ],
  },
  {
    name: "bitcoin-to-trump",
    kind: "pager",
    axis: "y",
    window: [121, 88, 449, 651],
    scroll: 0.28,
    media: { frame: 718, inn: 88, before: 689 },
    keys: [
      [686, 0, 590.438, 651], [687, -20.875, 569.562, 629.572], [688, -69.562, 486, 580.769],
      [689, -153.188, 486.062, 497.091], [690, -245.562, 414.438, 408.938], [692, -308.875, 353.375, 346.75],
      [694, -358.312, 301.25, 295.969], [696, -401.625, 256.875, 252.125], [698, -436.75, 219.125, 215.688],
      [700, -469.375, 187.375, 183.5], [702, -495.312, 160.938, 157.313], [704, -516.75, 139.438, 135.844],
      [706, -530.438, 122.688, 120.625], [708, -543.375, 109.938, 107.781], [710, -554, 100.75, 97.875],
      [712, -560, 94.5, 91.75], [714, -563, 90.75, 88.375], [716, -565, 88.812, 86.406], [718, -566, 88, 85.5],
    ],
  },
  {
    name: "nia-up",
    kind: "sheet",
    dir: "up",
    scroll: 0.22,
    keys: [
      [766, 760, 1], [770, 703, 0.947], [772, 573.812, 0.856], [774, 470.812, 0.774], [776, 388.062, 0.71],
      [778, 321.125, 0.654], [780, 267.25, 0.61], [782, 224.75, 0.568], [784, 192.188, 0.531],
      [786, 168.688, 0.496], [788, 152.312, 0.464], [790, 141.375, 0.434], [792, 134.688, 0.404],
      [794, 130.875, 0.39], [796, 128.938, 0.374], [798, 128, 0.374],
    ],
  },
  {
    name: "nia-down",
    kind: "sheet",
    dir: "down",
    scroll: 0.2,
    keys: [
      [1222, 128, 1], [1225, 128.188, 1], [1227, 129.938, 1.041], [1229, 134.375, 1.097], [1231, 143.125, 1.242],
      [1233, 157.625, 1.413], [1235, 179.062, 1.562], [1237, 209.125, 1.7], [1239, 249.125, 1.816],
      [1241, 300.5, 1.907], [1243, 364.625, 1.961], [1245, 440.375, 1.999], [1247, 530.938, 2.008],
      [1249, 654.75, 2.01], [1251, 760, 2.01],
    ],
  },
  {
    name: "qix-to-player",
    kind: "push",
    dir: "in",
    rest: 1296,
    bottom: 699,
    scroll: 0.18,
    keys: [
      [1296, 449, 0], [1298, 360.438, -31.812], [1300, 294.438, -55], [1302, 243.375, -72.938],
      [1304, 204.375, -86.875], [1306, 174.375, -97.375], [1308, 152.375, -104.938], [1310, 137.625, -110.538],
      [1312, 128.75, -113.689], [1314, 123.5, -115.552], [1316, 121, -116.44],
    ],
  },
  {
    name: "player-to-qix",
    kind: "push",
    dir: "out",
    rest: 1516,
    bottom: 699,
    scroll: 0.18,
    keys: [
      [1500, 121, -112], [1502, 211.812, -81.188], [1504, 278, -58], [1506, 329.062, -40.062],
      [1508, 368.625, -26.188], [1510, 398.562, -15.75], [1512, 420.125, -8.062], [1514, 433.312, -3.062],
      [1516, 449, 0],
    ],
  },
  {
    name: "trax-to-player",
    kind: "push",
    dir: "in",
    rest: 1631,
    bottom: 642,
    scroll: 0.18,
    keys: [
      [1631, 449, 0], [1633, 361.5, -31.812], [1635, 295.375, -55], [1637, 244.312, -72.938],
      [1639, 204.75, -86.812], [1641, 174.812, -97.312], [1643, 153.188, -104.875], [1645, 138.75, -110.139],
      [1647, 129.938, -113.267], [1649, 124.938, -115.042], [1651, 122.375, -115.952], [1653, 121.312, -116.329],
      [1655, 121, -116.44],
    ],
  },
]

export const firstFrame = (move: Move) => move.keys[0][0]
export const lastFrame = (move: Move) => move.keys[move.keys.length - 1][0]

// ---------------------------------------------------------------------------------------------
// Pacing: where in the move a share of its scroll is

/** How far the picture moves between two keys (crop px), the measure the pacing is eased on. */
function step(move: Move, k: number) {
  if (move.kind === "pager") {
    const [, out0, in0] = move.keys[k]
    const [, out1, in1] = move.keys[k + 1]
    return Math.max(Math.abs(out1 - out0), Math.abs(in1 - in0))
  }
  if (move.kind === "sheet") {
    // The panel's travel while on screen, or the dimming while it is still below the screen.
    const [, top0, shade0] = move.keys[k]
    const [, top1, shade1] = move.keys[k + 1]
    const shown = (top: number) => Math.min(top, SCREEN.y1 + 2)
    return Math.max(Math.abs(shown(top1) - shown(top0)), 400 * Math.abs(shade1 - shade0))
  }
  return Math.abs(move.keys[k + 1][1] - move.keys[k][1])
}

const TRAVEL = new Map<Move, number[]>(
  MOVES.map((move) => {
    const travel = [0]
    for (let k = 0; k + 1 < move.keys.length; k++) travel.push(travel[k] + step(move, k))
    return [move, travel]
  }),
)

/** A point in a move: between keys k and k + 1, λ of the way. */
export type MovePoint = { move: Move; k: number; lambda: number }

/**
 * Where a move is at `u` (0 → 1) of its scroll. The film's own swipes start at full speed and
 * brake hard; here the same travel eases in and out (a half cosine), so a screen starts moving
 * gently, glides, and settles, at the same scroll speed every time.
 */
export function movePoint(move: Move, u: number): MovePoint {
  const travel = TRAVEL.get(move)!
  const total = travel[travel.length - 1]
  const at = u <= 0 ? 0 : u >= 1 ? total : (total * (1 - Math.cos(Math.PI * u))) / 2
  const last = move.keys.length - 2
  for (let k = 0; k <= last; k++) {
    if (at <= travel[k + 1] || k === last) {
      const length = travel[k + 1] - travel[k]
      const lambda = length > 0 ? Math.min(1, Math.max(0, (at - travel[k]) / length)) : 1
      return { move, k, lambda }
    }
  }
  return { move, k: last, lambda: 1 }
}

/** The film position (frames, between whole ones) at a point of a move. */
export function moveFrame({ move, k, lambda }: MovePoint) {
  const f = move.keys[k][0]
  return f + (move.keys[k + 1][0] - f) * lambda
}

/** The frames a point of a move is drawn from: the two keys, and the fixed page or picture. */
export function moveSources({ move, k }: MovePoint): number[] {
  const frames = [move.keys[k][0], move.keys[k + 1][0]]
  if (move.kind === "push") frames.push(move.rest)
  if (move.kind === "pager" && move.media && move.keys[k][0] < move.media.before) frames.push(move.media.frame)
  return [...new Set(frames)]
}

// ---------------------------------------------------------------------------------------------
// Drawing

/** Where the crop is drawn on the canvas: its top-left corner and scale (device px per crop px). */
export type Placement = { x: number; y: number; scale: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Draws a point of a move onto the canvas, cut from whole frames: the frame at key k whole,
 * then each moving piece over it, clipped to its own region. Cuts between two pieces fall on
 * whole device pixels, so no seam shows the frame beneath. Returns false, having drawn nothing,
 * if a frame it needs isn't decoded yet (the caller then shows a whole frame instead).
 */
export function drawMove(
  context: CanvasRenderingContext2D,
  point: MovePoint,
  frame: (index: number) => CanvasImageSource | null,
  place: Placement,
) {
  const images = new Map<number, CanvasImageSource>()
  for (const index of moveSources(point)) {
    const image = frame(index)
    if (!image) return false
    images.set(index, image)
  }
  const { move, k, lambda } = point
  const { x, y, scale } = place
  const width = 664 * scale
  const height = 928 * scale
  const X = (cx: number) => x + cx * scale
  const Y = (cy: number) => y + cy * scale
  /** A crop x or y on a whole device pixel, for a cut shared by two pieces. */
  const snapX = (cx: number) => Math.round(X(cx))
  const snapY = (cy: number) => Math.round(Y(cy))

  /** A frame moved by (dx, dy) crop px, inside the current clip. */
  const draw = (index: number, dx = 0, dy = 0) =>
    context.drawImage(images.get(index)!, x + dx * scale, y + dy * scale, width, height)
  const rect = (x0: number, y0: number, x1: number, y1: number) => {
    const path = new Path2D()
    if (x1 > x0 && y1 > y0) path.rect(x0, y0, x1 - x0, y1 - y0)
    return path
  }
  const roundRect = (path: Path2D, r: { x0: number; y0: number; x1: number; y1: number }, radius: number) =>
    path.roundRect(X(r.x0), Y(r.y0), (r.x1 - r.x0) * scale, (r.y1 - r.y0) * scale, radius * scale)
  /** Draws inside a region (the intersection of the paths given). */
  const within = (paths: (Path2D | [Path2D, CanvasFillRule])[], paint: () => void) => {
    context.save()
    for (const path of paths) {
      if (Array.isArray(path)) context.clip(path[0], path[1])
      else context.clip(path)
    }
    paint()
    context.restore()
  }

  /**
   * The frame at key k, whole, except inside `covered` (device px, whole pixels): the part every
   * piece below paints over, opaque, so it isn't drawn twice. Its edges stay inside the pieces'
   * own, so the frame still lies under every anti-aliased edge.
   */
  const [f] = move.keys[k]
  const drawBase = (covered: Rect) => {
    const [cx0, cy0, cx1, cy1] = [Math.ceil(covered[0]) + 1, Math.ceil(covered[1]) + 1, Math.floor(covered[2]) - 1, Math.floor(covered[3]) - 1]
    if (cx1 <= cx0 || cy1 <= cy0) return draw(f)
    const outside = rect(Math.floor(x) - 1, Math.floor(y) - 1, Math.ceil(x + width) + 1, Math.ceil(y + height) + 1)
    outside.rect(cx0, cy0, cx1 - cx0, cy1 - cy0)
    within([[outside, "evenodd"]], () => draw(f))
  }
  /** The screen's straight-sided middle, between its rounded corners. */
  const middle = (top: number, bottom: number): Rect => [X(SCREEN.x0), Y(Math.max(top, SCREEN.y0 + SCREEN.r)), X(SCREEN.x1), Y(Math.min(bottom, SCREEN.y1 - SCREEN.r))]

  if (move.kind === "pager") {
    const a = move.keys[k]
    const b = move.keys[k + 1]
    const out = lerp(a[1], b[1], lambda)
    const inn = lerp(a[2], b[2], lambda)
    const split = lerp(a[3], b[3], lambda)
    const [x0, y0, x1, y1] = move.window
    drawBase([X(x0), Y(y0), X(x1), Y(y1)])
    const media = move.media && a[0] < move.media.before ? move.media : null
    const [source, sourceIn] = media ? [media.frame, media.inn] : [b[0], b[2]]
    if (move.axis === "y") {
      const cut = Math.min(Math.max(snapY(split), Y(y0)), Y(y1))
      within([rect(X(x0), Y(y0), X(x1), cut)], () => draw(f, 0, out - a[1]))
      within([rect(X(x0), cut, X(x1), Y(y1))], () => draw(source, 0, inn - sourceIn))
    } else {
      const cut = Math.min(Math.max(snapX(split), X(x0)), X(x1))
      within([rect(X(x0), Y(y0), cut, Y(y1))], () => draw(f, out - a[1], 0))
      within([rect(cut, Y(y0), X(x1), Y(y1))], () => draw(source, inn - sourceIn, 0))
    }
    return true
  }

  const screen = new Path2D()
  roundRect(screen, SCREEN, SCREEN.r)

  if (move.kind === "sheet") {
    const a = move.keys[k]
    const b = move.keys[k + 1]
    const top = lerp(a[1], b[1], lambda)
    const shade = lerp(a[2], b[2], lambda)
    // The screen behind from whichever key shows it brighter, dimmed to where it is now…
    const [behind, sheet] = move.dir === "up" ? [a, b] : [b, a]
    const cut = Math.min(snapY(top - 2), Y(SCREEN.y1))
    drawBase(behind[0] === f ? [middle(0, SCREEN.y1)[0], cut, middle(0, SCREEN.y1)[2], middle(0, SCREEN.y1)[3]] : middle(FEED_TOP, SCREEN.y1))
    const back = rect(X(SCREEN.x0), Y(FEED_TOP), X(SCREEN.x1), cut)
    const dim = Math.max(0, 1 - shade / behind[2])
    within([back, screen], () => {
      if (behind[0] !== f) draw(behind[0])
      if (dim > 0) {
        context.fillStyle = `rgb(0 0 0 / ${dim})`
        context.fillRect(X(SCREEN.x0), Y(FEED_TOP), (SCREEN.x1 - SCREEN.x0) * scale, cut - Y(FEED_TOP))
      }
    })
    // …and the panel over it, from the key that shows it, moved to its top now.
    within([rect(X(SCREEN.x0), cut, X(SCREEN.x1), Y(SCREEN.y1)), screen], () => draw(sheet[0], 0, top - sheet[1]))
    return true
  }

  // A push: the page behind, its shadow, then the front page, all under the fixed island.
  const a = move.keys[k]
  const b = move.keys[k + 1]
  const edge = lerp(a[1], b[1], lambda)
  const backShift = lerp(a[2], b[2], lambda)
  const [front, other] = move.dir === "in" ? [b, a] : [a, b]
  const cut = snapX(edge)
  const bottom = Y(move.bottom)
  drawBase(middle(0, move.bottom))
  const screenWithoutIsland = new Path2D()
  roundRect(screenWithoutIsland, SCREEN, SCREEN.r)
  roundRect(screenWithoutIsland, ISLAND, ISLAND.r)
  const unmoved: [Path2D, CanvasFillRule] = [screenWithoutIsland, "evenodd"]
  // Where the island sits in a page moved by `dx`: the page's own status bar shows there.
  const islandAt = (dx: number) => {
    const path = new Path2D()
    const grow = 1.5
    roundRect(
      path,
      { x0: ISLAND.x0 + dx - grow, y0: ISLAND.y0 - grow, x1: ISLAND.x1 + dx + grow, y1: ISLAND.y1 + grow },
      ISLAND.r + grow,
    )
    return path
  }

  // The page behind runs on under the front page's rounded corners.
  const behind = rect(X(SCREEN.x0), Y(SCREEN.y0), Math.min(X(SCREEN.x1), cut + Math.ceil(SCREEN.r * scale)), bottom)
  within([behind, unmoved], () => {
    draw(move.rest, backShift, 0)
    context.fillStyle = STATUS_FILL
    context.fill(islandAt(backShift))
    const strength = Math.min(1, Math.max(0, (SCREEN.x1 - edge) / SHADOW_IN))
    if (strength > 0) {
      const reach = SHADOW.length
      const gradient = context.createLinearGradient(X(edge - reach), 0, X(edge), 0)
      SHADOW.forEach((alpha, d) => {
        gradient.addColorStop(1 - (d + 0.5) / reach, `rgb(0 0 0 / ${alpha * strength})`)
      })
      context.fillStyle = gradient
      context.fillRect(X(edge - reach), Y(SCREEN.y0), cut - X(edge - reach), bottom - Y(SCREEN.y0))
    }
  })
  const frontPage = new Path2D()
  roundRect(frontPage, { x0: edge, y0: SCREEN.y0, x1: edge + (SCREEN.x1 - SCREEN.x0), y1: SCREEN.y1 }, SCREEN.r)
  const frontShift = edge - front[1]
  const frontRegion = rect(cut, Y(SCREEN.y0), X(SCREEN.x1), bottom)
  within([frontRegion, frontPage, unmoved], () => {
    draw(front[0], frontShift, 0)
    // The front page's own frame has the island somewhere else: fill that from the other key.
    context.clip(islandAt(frontShift))
    draw(other[0], edge - other[1], 0)
  })
  return true
}
