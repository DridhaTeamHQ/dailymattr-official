/**
 * NIA's stage background: a frosted gradient in the NIA page's "Ask" colours (blue core, purple
 * edges) filling the stage.
 *
 * As NIA arrives the light rises from the bottom edge to the top (about 5 s, easing out),
 * on one plain frosted pane (the user asked for no slices), then breathes slowly (11 s).
 * It plays on its own clock while NIA's dark shows, restarting the rise each time NIA arrives;
 * with reduced motion it holds the finished frame.
 */

const FRAGMENT = `
precision highp float;
uniform vec2 u_res;
uniform float u_t;

// The gradient's colours: the NIA page's "Ask" gradient (components/nia/hero.tsx),
// blue rgb(57,121,255) at the core, purple rgb(125,41,169) toward the edge.
const vec3 BLUE = vec3(0.224, 0.475, 1.0);
const vec3 PURPLE = vec3(0.49, 0.161, 0.663);

// The light behind the glass at p (screen heights, origin bottom left), swollen by s (0 → 1).
vec3 light(vec2 p, float s, float aspect) {
  // Centred low, and large enough that even at its smallest it reaches every corner.
  vec2 c = vec2(aspect * 0.55, -0.22);
  vec2 d = (p - c) / vec2(1.2, 1.0);
  float r = length(d) / mix(0.3, 2.1, s);
  vec3 col = mix(BLUE, PURPLE, smoothstep(0.15, 0.7, r));
  float fade = 1.0 - smoothstep(0.7, 1.05, r);
  return col * fade * fade * smoothstep(0.0, 0.35, s);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// The light seen through the frost at q: diffused over a few jittered samples.
vec3 frosted(vec2 q, float s, float aspect, float grain) {
  vec3 col = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float a = (float(i) + grain) * 2.39996;
    float rr = sqrt((float(i) + 0.5) / 6.0) * 0.05;
    col += light(q + vec2(cos(a), sin(a)) * rr, s, aspect);
  }
  return col / 6.0;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float aspect = u_res.x / u_res.y;
  vec2 p = frag / u_res.y;
  float t = u_t < 0.0 ? 100.0 : u_t;
  // After the rise the light breathes between lit and fullest over 11 s.
  float s = 0.72 + 0.28 * (0.5 - 0.5 * cos(6.2831853 * t / 11.0));
  // The rise: as NIA arrives the light climbs from the bottom edge to the top over ~5 s,
  // easing out, with a soft front.
  float k = clamp(t / 5.0, 0.0, 1.0);
  float front = mix(-0.15, 1.45, 1.0 - pow(1.0 - k, 3.0));
  float reveal = 1.0 - smoothstep(front - 0.4, front, p.y);
  // One plain frosted pane: no slices.
  float grain = hash(floor(frag));
  vec3 col = frosted(p, s, aspect, grain);
  col *= reveal;
  // The frost's faint haze and grain.
  vec3 milk = vec3(0.7, 0.72, 0.9);
  col = mix(col, milk * (0.02 + 0.2 * length(col)), 0.08);
  col += (grain - 0.5) * 0.02;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`

const VERTEX = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

/** Pixels per CSS px: the light is soft, so it needs little resolution. */
const RESOLUTION = 0.6

export interface Reeded {
  play(): void
  pause(): void
  destroy(): void
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`reeded shader: ${log}`)
  }
  return shader
}

/** NIA's reeded-glass light on this canvas (sized to its box), or null without WebGL. */
export function createReeded(canvas: HTMLCanvasElement): Reeded | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false })
  if (!gl) return null
  let program: WebGLProgram
  try {
    program = gl.createProgram()!
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link")
  } catch (error) {
    console.error(error)
    return null
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, "a_pos")
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  const uRes = gl.getUniformLocation(program, "u_res")
  const uT = gl.getUniformLocation(program, "u_t")

  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  let raf = 0
  let playing = false
  // The loop's clock: from 0 (the lit state) each time NIA arrives.
  let elapsed = 0
  let last = 0

  function fit() {
    const scale = RESOLUTION * Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.max(1, Math.round(canvas.clientWidth * scale))
    const h = Math.max(1, Math.round(canvas.clientHeight * scale))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  function draw() {
    fit()
    gl!.viewport(0, 0, canvas.width, canvas.height)
    gl!.uniform2f(uRes, canvas.width, canvas.height)
    // A negative time holds the full, frozen frame (reduced motion).
    gl!.uniform1f(uT, still.matches ? -1 : elapsed)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
  }

  function frame(now: number) {
    elapsed += Math.min(0.1, (now - last) / 1000)
    last = now
    draw()
    raf = playing && !still.matches ? requestAnimationFrame(frame) : 0
  }

  const resize = new ResizeObserver(() => draw())
  resize.observe(canvas)
  draw()

  return {
    play() {
      if (playing) return
      playing = true
      last = performance.now()
      if (!raf) raf = requestAnimationFrame(frame)
    },
    pause() {
      playing = false
      cancelAnimationFrame(raf)
      raf = 0
      elapsed = 0
    },
    destroy() {
      playing = false
      cancelAnimationFrame(raf)
      resize.disconnect()
      gl!.deleteBuffer(buffer)
      gl!.deleteProgram(program)
    },
  }
}
