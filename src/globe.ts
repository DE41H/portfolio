import { config } from './config'
import { earth, progress, visits } from './loading'

type Vec = [x: number, y: number, z: number]
type Layer = { array: WebGLVertexArrayObject; count: number; width: number; front: number; back: number; rim: number; fixed: boolean; plotted: boolean; seen: number }

const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const radians = Math.PI / 180

const toVec = (lon: number, lat: number, radius = 1): Vec => [
  radius * Math.cos(lat * radians) * Math.sin(lon * radians),
  radius * Math.sin(lat * radians),
  radius * Math.cos(lat * radians) * Math.cos(lon * radians),
]
const trace = (degrees: number[]) => {
  const segments: number[] = []
  let last: Vec | undefined
  for (let i = 0; i < degrees.length; i += 2) {
    const point = toVec(degrees[i], degrees[i + 1])
    if (last) segments.push(...last, ...point)
    last = point
  }
  return segments
}
const grid = [
  ...Array.from({ length: 12 }, (_, i) => Array.from({ length: 49 }, (_, k) => [i * 30, k * 3.75 - 90]).flat()),
  ...[-60, -30, 0, 30, 60].map((lat) => Array.from({ length: 73 }, (_, k) => [k * 5, lat]).flat()),
].flatMap(trace)
const outline = Array.from({ length: 180 }, (_, i) => [i, i + 1].flatMap((k) => [Math.sin(k * 2 * radians), Math.cos(k * 2 * radians), 0])).flat()

const vertex = `#version 300 es
layout(location=0) in vec3 a;
layout(location=1) in vec3 b;
uniform mat3 model;
uniform vec2 size;
uniform float scale;
uniform float width;
uniform float front;
uniform float back;
uniform float rim;
out vec2 at;
flat out float span;
flat out float alpha;
void main(){
  vec3 p=model*a,q=model*b;
  vec2 d=(q.xy-p.xy)*scale;
  span=length(d);
  vec2 along=span>1e-4?d/span:vec2(1,0);
  float pad=width*.5+1.;
  float end=float(gl_VertexID&1),side=float(gl_VertexID>>1)*2.-1.;
  at=vec2(mix(-pad,span+pad,end),side*pad);
  alpha=p.z+q.z<rim?back:front;
  gl_Position=vec4((p.xy*scale+along*at.x+vec2(-along.y,along.x)*at.y)*2./size,0,1);
}`

const fragment = `#version 300 es
precision highp float;
uniform vec3 paper;
uniform vec3 ink;
uniform float width;
in vec2 at;
flat in float span;
flat in float alpha;
out vec4 color;
void main(){
  float edge=length(vec2(at.x-clamp(at.x,0.,span),at.y));
  color=vec4(mix(paper,ink,alpha*clamp(width*.5+.5-edge,0.,min(1.,width))),1);
}`

export default function globe(canvas: HTMLCanvasElement | null) {
  const stage = canvas?.parentElement
  const gl = canvas?.getContext('webgl2', { antialias: false, depth: false })
  if (!canvas || !stage || !gl) return
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendEquation(gl.MIN)
  const u = Object.fromEntries(['model', 'size', 'scale', 'width', 'front', 'back', 'rim', 'paper', 'ink'].map((name) => [name, gl.getUniformLocation(program, name)]))
  const style = getComputedStyle(canvas)
  const [paper, ink] = ['--paper', '--ink'].map((token) => [1, 3, 5].map((i) => parseInt(style.getPropertyValue(token).trim().slice(i, i + 2), 16) / 255))
  gl.uniform3fv(u.paper, paper)
  gl.uniform3fv(u.ink, ink)
  gl.clearColor(paper[0], paper[1], paper[2], 1)

  const layers: Layer[] = []
  let dirty = true
  const add = (segments: number[], width: number, front: number, back: number, rim = 0.4, fixed = false, plotted = false) => {
    const array = gl.createVertexArray()
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(segments), gl.STATIC_DRAW)
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12)
      gl.vertexAttribDivisor(i, 1)
    }
    layers.push({ array, count: segments.length / 6, width, front, back, rim, fixed, plotted, seen: still ? 1 : plotted ? 3 : 0 })
    dirty = true
  }
  add(grid, 1, 0.1, 0.04, 0.4, false, true)
  add(outline, 1, 0.3, 0.3, 0, true, true)

  const off = new AbortController()
  earth.then(({ coasts, borders, islets }) => {
    if (off.signal.aborted) return
    add(borders.flatMap(trace), 0.75, 0.4, 0.06)
    add(islets.flatMap(trace), 1, 0.35, 0.06)
    add(coasts.flatMap(trace), 0.8, 0.7, 0.1)
  }, console.error)
  Promise.all([visits, earth]).then(([counts, { spots }]) => {
    if (off.signal.aborted) return
    const [stems, heads]: number[][] = [[], []]
    for (const [code, count] of Object.entries(counts)) {
      const places = spots[code] ?? []
      for (let i = 0; i < Math.min(count * 2, places.length); i += 2) {
        const head = toVec(places[i], places[i + 1], 1.04)
        stems.push(...toVec(places[i], places[i + 1]), ...head)
        heads.push(...head, ...head)
      }
    }
    add(stems, 1.25, 1, 0.2, 0)
    add(heads, 5, 1, 0.2, 0)
  }).catch((error) => { if (!off.signal.aborted) console.error(error) })

  const [cosTilt, sinTilt] = [Math.cos(config.globe.tilt * radians), Math.sin(config.globe.tilt * radians)]
  const cruise = still ? 0 : config.globe.spin
  let [yaw, pitch, scale, frame, last] = [-78 * radians, 0.3, 1, 0, 0]
  let [speed, dragged, drawn] = [cruise, 0, 0]
  let drag: { x: number; y: number } | null = null
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const delta = Math.min(0.1, Math.max(0.001, (now - last) / 1000))
    last = now
    if (!still) {
      const goal = drag ? Math.max(-6, Math.min(6, dragged / delta)) : cruise
      speed += (goal - speed) * (1 - Math.exp(-delta * (drag ? 20 : 1.5)))
      if (!drag) yaw = (yaw + speed * delta) % (2 * Math.PI)
      dragged = 0
      dirty = true
    }
    if (drawn < progress.value) {
      drawn = still ? progress.value : Math.min(progress.value, drawn + delta / config.globe.draw)
      dirty = true
    }
    const ratio = Math.min(devicePixelRatio, 2)
    const [width, height] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)]
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
      dirty = true
    }
    if (!dirty) return
    dirty = false
    scale = Math.max(1, Math.min(stage.clientWidth, stage.clientHeight) / 2 - 8)
    const [cos, sin, cosPitch, sinPitch] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
    const turned = [[cos, sin * sinPitch, -sin * cosPitch], [0, cosPitch, sinPitch], [sin, -cos * sinPitch, cos * cosPitch]].flatMap(([x, y, z]) => [x * cosTilt + y * sinTilt, y * cosTilt - x * sinTilt, z])
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(u.size, width, height)
    gl.uniform1f(u.scale, scale * ratio)
    for (const layer of layers) {
      if (drawn === 1) layer.seen = layer.plotted ? Math.max(1, layer.seen - (2 * delta) / config.globe.fade) : Math.min(1, layer.seen + delta / config.globe.fade)
      gl.uniformMatrix3fv(u.model, false, layer.fixed ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : turned)
      gl.uniform1f(u.width, layer.width * ratio)
      gl.uniform1f(u.front, layer.front * layer.seen)
      gl.uniform1f(u.back, layer.back * layer.seen)
      gl.uniform1f(u.rim, layer.rim)
      gl.bindVertexArray(layer.array)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, layer.plotted ? Math.ceil(layer.count * drawn) : layer.count)
    }
  }

  const visible = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    last = performance.now()
    if (entry.isIntersecting) frame = requestAnimationFrame(tick)
  })
  visible.observe(canvas)
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY }
  }, off)
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || !e.isPrimary) return
    const [dx, dy] = [(e.clientX - drag.x) / scale, (e.clientY - drag.y) / scale]
    const turn = dx * cosTilt + dy * sinTilt
    yaw += turn
    dragged += turn
    pitch = Math.max(-1.4, Math.min(1.4, pitch + dy * cosTilt - dx * sinTilt))
    drag = { x: e.clientX, y: e.clientY }
    dirty = true
  }, off)
  canvas.addEventListener('webglcontextlost', () => { canvas.hidden = true }, off)
  canvas.addEventListener('lostpointercapture', () => { drag = null }, off)
  return () => {
    cancelAnimationFrame(frame)
    visible.disconnect()
    off.abort()
  }
}
