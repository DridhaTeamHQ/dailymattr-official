/**
 * The hero's atmosphere behind the phone, painted by one small fragment shader at a fraction of
 * the screen's resolution. One scene combining five motion layers (after the background and
 * motion components popular on Framer's marketplace: a chroma/liquid shader, a radiant flow, a
 * halftone wave, an orbit engine, and film grain):
 *
 * 1. Liquid chroma: a self-warped flow field banded into three tones, sliding like marbled liquid.
 * 2. Radiant flow: soft rays fanning out from behind the phone, bending and turning.
 * 3. Halftone wave: a fine dot grid around the phone whose dots swell as ripples pass outward.
 * 4. Orbits: three thin tilted rings around the phone, each with a travelling point of light.
 * 5. Film grain over everything.
 *
 * Three stages share the one pass, each in its own colours, all light in tone except NIA's:
 * - White (Home, Pix): pastel blue, cyan and lilac liquid over white; blue dots and orbits.
 * - Dark (NIA): none of the layers, only Gemini's look: near-black with a wide, soft deep-blue
 *   glow whose colour breathes, drifts and shifts toward indigo, violet and cyan. Reached
 *   through a light blue, never grey.
 * - Light blue (after NIA: Qix, Trax): #bfd4ff with soft-blue liquid and white orbits.
 *
 * Everything quietens behind the captions. As the phone rises the scene rises in with it from
 * below, keeping clear of the phone's box until the matte applies.
 *
 * It draws only when asked (on a scroll frame) and only when what it would draw changes: its
 * phase is the scroll's, so stopping the scroll stops it and scrolling back reverses it. No
 * clock, no loop.
 */

const VERTEX = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAGMENT = `
precision highp float;
uniform vec2 u_res;
uniform float u_phase;
uniform float u_dark;
uniform float u_amount;
uniform float u_side;
uniform float u_tint;
uniform float u_lift;
uniform float u_clear;
uniform vec4 u_box;

const vec3 WHITE = vec3(1.0);
// dailymattr blue (#3979ff), and the pastels of the light liquid.
const vec3 BRAND = vec3(0.224, 0.475, 1.0);
const vec3 P_BLUE = vec3(0.78, 0.86, 1.0);
const vec3 P_CYAN = vec3(0.80, 0.95, 1.0);
const vec3 P_LILAC = vec3(0.88, 0.84, 1.0);
// Gemini's dark: its near-black, and the light its glow adds at full: a deep blue (peaking near
// rgb 27 42 100 over the black), an indigo it shifts toward, and fainter violet and cyan.
const vec3 G_BASE = vec3(0.059);
const vec3 G_BLUE = vec3(0.05, 0.11, 0.33);
const vec3 G_INDIGO = vec3(0.09, 0.08, 0.33);
const vec3 G_VIOLET = vec3(0.12, 0.05, 0.25);
const vec3 G_CYAN = vec3(0.03, 0.13, 0.28);
// A soft, light dailymattr blue (#bfd4ff), and the gentle tones its light moves through.
const vec3 SOFT = vec3(0.749, 0.831, 1.0);
const vec3 SOFT_HI = vec3(0.886, 0.925, 1.0);
const vec3 SOFT_LO = vec3(0.640, 0.757, 1.0);
const vec3 SOFT_LILAC = vec3(0.82, 0.80, 1.0);
const vec3 DOT_BLUE = vec3(0.30, 0.45, 0.95);
// Between the light stages and NIA's dark the stage passes through this light blue (#8fb3ff),
// never through the grey a straight blend of the two would give.
const vec3 MID = vec3(0.561, 0.702, 1.0);
// The bloom into NIA's dark passes through these: a pale blue, then a deep dailymattr blue.
const vec3 BLOOM_PALE = vec3(0.80, 0.86, 1.0);
const vec3 BLOOM_DEEP = vec3(0.13, 0.20, 0.55);
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.03 + 11.7;
    a *= 0.5;
  }
  return v;
}

// Liquid chroma: a flow field warped by itself, banded into three tones that slide through each
// other like marbled liquid. Returns each tone's weight here.
vec3 chroma(vec2 q, float t) {
  vec2 w = vec2(fbm(q * 1.1 + vec2(t * 0.22, 0.0)), fbm(q * 1.1 + vec2(3.7, -t * 0.18)));
  float f = fbm(q * 1.5 + 1.4 * w + vec2(0.0, t * 0.1)) * 9.0 + t * 0.8;
  return 0.5 + 0.5 * vec3(sin(f), sin(f + 2.094), sin(f + 4.189));
}
// …as one colour mixed from three, by those weights.
vec3 tones(vec3 w, vec3 a, vec3 b, vec3 c) {
  w = w * w;
  return (a * w.x + b * w.y + c * w.z) / (w.x + w.y + w.z + 1e-3);
}

// Radiant flow: soft rays fanning out from the centre, bending as they go and turning; none at
// the centre itself.
float radiant(vec2 q, float t) {
  float r = length(q);
  float a = atan(q.y, q.x);
  float fan = 0.5 + 0.5 * sin(a * 7.0 + t * 0.5 + 1.2 * sin(r * 4.0 - t * 0.9));
  return fan * fan * fan * smoothstep(0.12, 0.45, r) * exp(-r * 1.3);
}

// Halftone wave: a fine grid of dots around the centre that swell as ripples pass outward.
float halftone(vec2 q, float t) {
  float n = 38.0;
  vec2 g = q * n;
  vec2 id = floor(g) + 0.5;
  vec2 c = id / n;
  float r = length(c);
  float wave = 0.5 + 0.5 * sin(r * 9.0 - t * 2.2 + 1.5 * fbm(c * 2.0));
  float m = smoothstep(0.25, 0.55, r) * smoothstep(1.3, 0.8, r);
  float rad = 0.05 + 0.27 * wave * wave * m;
  float d = length(g - id);
  return (1.0 - smoothstep(rad - 0.06, rad + 0.06, d)) * m;
}

// Orbits: three thin tilted rings around the centre, a point of light travelling each one.
// x is the rings here, y the points.
vec2 orbits(vec2 q, float t) {
  vec2 o = vec2(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float squash = 3.0 + fi * 0.6;
    float radius = 0.40 + fi * 0.13;
    vec2 p = rot(-0.38 + fi * 0.42 + t * 0.03) * q;
    float d = abs(length(p * vec2(1.0, squash)) - radius) / squash;
    o.x += exp(-(d * d) / 0.0000045) * 0.6;
    float a = t * (0.55 + 0.2 * fi) + fi * 2.1;
    vec2 at = vec2(cos(a), sin(a) / squash) * radius;
    float e = dot(p - at, p - at);
    o.y += exp(-e / 0.00006) + 0.35 * exp(-e / 0.0016);
  }
  return o;
}

// Lumen: pastel liquid over white, white rays through it, blue dots and orbits. k is how much
// shows (0 → plain white).
vec3 lumen(vec3 ch, float rays, float dots, vec2 orb, float k) {
  vec3 col = mix(WHITE, tones(ch, P_BLUE, P_CYAN, P_LILAC), 0.6 * k);
  col = mix(col, WHITE, rays * 0.75 * k);
  col = mix(col, BRAND, dots * 0.20 * k);
  col = mix(col, BRAND, min(1.0, orb.x * 0.30 + orb.y * 0.55) * k);
  return col;
}

// Sky: the same in soft light blues (#bfd4ff), with white orbits.
vec3 sky(vec3 ch, float rays, float dots, vec2 orb, float k) {
  vec3 col = mix(SOFT, tones(ch, SOFT_HI, SOFT_LO, SOFT_LILAC), 0.65 * k);
  col = mix(col, WHITE, rays * 0.55 * k);
  col = mix(col, DOT_BLUE, dots * 0.16 * k);
  col = mix(col, WHITE, min(1.0, orb.x * 0.45 + orb.y * 0.8) * k);
  return col;
}

// Gemini: near-black (#0f0f0f) with one wide, soft glow of deep blue at the centre and a darker
// pocket above it to one side. Only colour moves: the glow breathes and drifts, its blue
// shifting toward indigo and back, with fainter violet and cyan pools wandering through it.
// No shapes, lines or texture. k is how much shows (0 → plain near-black).
vec3 geminiGlow(vec2 q, float t, float k) {
  vec3 col = G_BASE;
  if (k <= 0.0) return col;
  // Its own, quicker pace, so the colour visibly moves over a short scroll.
  float s = t * 3.0;
  vec2 d1 = (q - vec2(0.10 * sin(s * 0.7), -0.05 + 0.06 * cos(s * 0.5))) * vec2(0.75, 1.0);
  float glow = exp(-dot(d1, d1) / (0.16 + 0.03 * sin(s * 0.9)));
  vec2 d2 = q - vec2(0.32 * cos(s * 0.45 + 1.0), 0.18 * sin(s * 0.6));
  float violet = exp(-dot(d2, d2) / 0.09);
  vec2 d3 = q - vec2(-0.30 * cos(s * 0.5), -0.15 * sin(s * 0.4 + 2.0));
  float cyan = exp(-dot(d3, d3) / 0.08);
  vec2 d4 = (q - vec2(-0.12 + 0.08 * sin(s * 0.6), 0.16 + 0.05 * cos(s * 0.8))) * vec2(0.8, 1.0);
  float pocket = exp(-dot(d4, d4) / 0.03);
  vec3 blue = mix(G_BLUE, G_INDIGO, 0.5 + 0.5 * sin(s * 0.5));
  vec3 light = blue * glow + G_VIOLET * violet * 0.5 + G_CYAN * cyan * 0.45;
  col += light * (1.0 - 0.6 * pocket) * k;
  return col;
}
// Where the captions sit, in shares of the screen from its centre (beside the phone, or above
// it on narrow screens): everything quietens there so the lines read cleanly.
float quiet(vec2 z) {
  float beside = smoothstep(0.12, 0.30, abs(z.x)) * smoothstep(0.42, 0.12, abs(z.y));
  float above = smoothstep(0.18, 0.36, z.y);
  return mix(above, beside, u_side);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 q = (uv - 0.5) * vec2(aspect, 1.0);
  // Narrow screens: the scene grows a little toward the width.
  q /= sqrt(max(1.0, 0.75 / aspect));
  float t = u_phase;
  // Outside NIA the stage is plain white: no background or animation. Only NIA's dark has one.
  vec3 col = WHITE;
  if (u_dark > 0.0) {
    // NIA's dark blooms out from behind the phone: a soft edge, wavering with the flow, sweeps
    // from the centre to past the corners as u_dark runs 0 → 1 (and draws back as it returns).
    // Behind that edge the colour runs white → pale blue → deep blue → NIA's dark: never grey.
    float r = length(q) + 0.16 * (fbm(q * 2.2 + vec2(t * 0.6, -t * 0.4)) - 0.5);
    float edge = u_dark * 1.75 - 0.2;
    float local = 1.0 - smoothstep(edge - 0.55, edge, r);
    local = local * local * (3.0 - 2.0 * local);
    vec3 dark = geminiGlow(q, t, u_amount);
    vec3 ramp = local < 0.35 ? mix(col, BLOOM_PALE, local / 0.35)
      : local < 0.7 ? mix(BLOOM_PALE, BLOOM_DEEP, (local - 0.35) / 0.35)
      : mix(BLOOM_DEEP, dark, (local - 0.7) / 0.3);
    col = ramp;
  }
  // A faint dither on NIA's dark, to keep its gradient from banding.
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.008 * step(0.0001, u_dark);
  gl_FragColor = vec4(col, 1.0);
}
`

export type Scene = {
  phase: number
  dark: number
  amount: number
  /** Captions beside the phone (true) or above it. */
  side: boolean
  /** 0 (white) → 1 (light blue): the stage's own colour, light blue once NIA has passed. */
  tint: number
  /** How far below its place the light is, in screen heights (it rises in with the phone). */
  lift: number
  /** 0 → 1: how much to keep clear of `box`. */
  clear: number
  /** The phone's box as shares of the canvas: left, top, right, bottom (CSS, y down). */
  box: readonly [number, number, number, number]
}

export interface Glow {
  /** Paint the atmosphere (skipped when nothing would change). */
  draw(scene: Scene): void
  /** The canvas's size in CSS px. */
  resize(width: number, height: number): void
  destroy(): void
}

/**
 * Pixels per CSS px: the scene is mostly soft light, so a fraction of the screen's is plenty
 * (the dots and orbit rings are sized to stay clean at this).
 */
const RESOLUTION = 0.75
/** …and never more than this many pixels across the longer side. */
const MAX_SIDE = 1280

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`glow shader: ${log}`)
  }
  return shader
}

/** The light on this canvas, or null where WebGL isn't available (the stage stays plain). */
export function createGlow(canvas: HTMLCanvasElement): Glow | null {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  })
  if (!gl) return null
  let program: WebGLProgram
  try {
    program = gl.createProgram()!
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link")
  } catch (error) {
    if (process.env.NODE_ENV !== "production") console.warn(error)
    return null
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  // One triangle covering the screen.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, "a_pos")
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const u = {
    res: gl.getUniformLocation(program, "u_res"),
    phase: gl.getUniformLocation(program, "u_phase"),
    dark: gl.getUniformLocation(program, "u_dark"),
    amount: gl.getUniformLocation(program, "u_amount"),
    side: gl.getUniformLocation(program, "u_side"),
    tint: gl.getUniformLocation(program, "u_tint"),
    lift: gl.getUniformLocation(program, "u_lift"),
    clear: gl.getUniformLocation(program, "u_clear"),
    box: gl.getUniformLocation(program, "u_box"),
  }

  let drawn = ""
  let lost = false
  const onLost = (event: Event) => {
    event.preventDefault()
    lost = true
  }
  canvas.addEventListener("webglcontextlost", onLost)

  return {
    resize(width, height) {
      const scale = Math.min(RESOLUTION * Math.min(window.devicePixelRatio || 1, 2), MAX_SIDE / Math.max(width, height, 1))
      const w = Math.max(1, Math.round(width * scale))
      const h = Math.max(1, Math.round(height * scale))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        drawn = ""
      }
    },
    draw({ phase, dark, amount, side, tint, lift, clear, box }) {
      if (lost) return
      // To a thousandth: finer steps than that are invisible here.
      const n = (v: number) => v.toFixed(3)
      const key = `${canvas.width}x${canvas.height} ${n(phase)} ${n(dark)} ${n(amount)} ${side} ${n(tint)} ${n(lift)} ${n(clear)} ${clear > 0 ? box.map(n).join(",") : ""}`
      if (key === drawn) return
      drawn = key
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(u.res, canvas.width, canvas.height)
      gl.uniform1f(u.phase, phase)
      gl.uniform1f(u.dark, dark)
      gl.uniform1f(u.amount, amount)
      gl.uniform1f(u.side, side ? 1 : 0)
      gl.uniform1f(u.tint, tint)
      gl.uniform1f(u.lift, lift)
      gl.uniform1f(u.clear, clear)
      // GL's y runs up: the box's bottom edge is its lower y.
      gl.uniform4f(u.box, box[0], 1 - box[3], box[2], 1 - box[1])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", onLost)
      // Not loseContext(): a remount (React's dev double effect) gets this same context back
      // from getContext and would find it dead. The canvas's context goes with the canvas.
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}
