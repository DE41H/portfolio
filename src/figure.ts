import { config } from './config'

const { radius, bond, atom, spin, draw, distance, fov, push, reach, stiffness, damping } = config.figure

type Vec = [number, number, number]

const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const phi = (1 + Math.sqrt(5)) / 2
const scale = radius / Math.hypot(1, 3 * phi)
const zip = (a: Vec, b: Vec, f: (x: number, y: number) => number): Vec => [f(a[0], b[0]), f(a[1], b[1]), f(a[2], b[2])]
const unit = (a: Vec) => zip(a, a, (x) => x / Math.hypot(...a))
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

const atoms = [[0, 1, 3 * phi], [1, 2 + phi, 2 * phi], [phi, 2, 2 * phi + 1]]
  .flatMap((seed) => seed.reduce<number[][]>((all, v, i) => (v === 0 ? all : all.flatMap((p) => [p, p.map((w, j) => (j === i ? -w : w))])), [seed]))
  .flatMap(([a, b, c]): Vec[] => [[a, b, c], [b, c, a], [c, a, b]])
  .map(([a, b, c]): Vec => [a * scale, b * scale, c * scale])

const ico: Vec[] = [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]]
const sphere = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]
  .flatMap((_, i, all) => (i % 3 ? [] : [all.slice(i, i + 3).map((k) => ico[k])]))
  .flatMap(([a, b, c]) => {
    const [ab, bc, ca] = [[a, b], [b, c], [c, a]].map(([p, q]) => zip(p, q, (x, y) => (x + y) / 2))
    return [ab, ca, a, ab, bc, ca, b, bc, ab, bc, c, ca]
  })
  .map(unit)

const data: number[] = []
const put = (index: number, normal: Vec, size: number, along: number) => data.push(...zip(atoms[index], normal, (c, n) => c + n * size), ...normal, index, along)
atoms.forEach((a, i) => atoms.forEach((b, k) => {
  if (k <= i || Math.abs(Math.hypot(...zip(a, b, (x, y) => x - y)) - 2 * scale) > 0.01) return
  const t = unit(zip(b, a, (x, y) => x - y))
  const axis: Vec = [0, 0, 0]
  axis[[1, 2].reduce((m, j) => (Math.abs(t[j]) <= Math.abs(t[m]) ? j : m), 0)] = 1
  const n = cross(t, unit(cross(t, axis)))
  const ring = (j: number) => unit(zip(n, cross(t, n), (x, y) => -Math.cos((j * Math.PI) / 3) * x + Math.sin((j * Math.PI) / 3) * y))
  for (let j = 1; j <= 6; j++) {
    const [p, q] = [ring(j - 1), ring(j)]
    for (const [end, normal] of [[i, p], [k, p], [i, q], [k, p], [k, q], [i, q]] as const) put(end, normal, bond, +(end === k))
  }
}))
atoms.forEach((_, i) => sphere.forEach((n) => put(i, n, atom, 0)))

const lens = 1 / Math.tan((fov * Math.PI) / 360)
const spinAxis = unit([0.3, 1, 0.1])
const turn = ([x, y, z]: Vec, a: number) => {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const t = 1 - c
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]
}
const mul = (a: number[], b: number[]) => b.map((_, n) => [0, 1, 2].reduce((sum, k) => sum + a[k * 3 + (n % 3)] * b[n - (n % 3) + k], 0))

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float atom;
layout(location=3) in float along;
uniform mat3 model;
uniform vec3 shift[${atoms.length}];
uniform float aspect;
out float vAlong;
out vec3 vNormal;
out vec3 vView;
void main(){
  vec3 view=model*position+vec3(0,0,-${distance.toFixed(6)})+shift[int(atom)];
  vAlong=along;
  vNormal=normalize(model*normal);
  vView=normalize(-view);
  gl_Position=vec4(${lens.toFixed(6)}/aspect*view.x,${lens.toFixed(6)}*view.y,(view.z*1000.1+200.)/-999.9,-view.z);
}`

const fragment = `#version 300 es
precision highp float;
uniform vec3 ink;
uniform float drawn;
in float vAlong;
in vec3 vNormal;
in vec3 vView;
out vec4 color;
void main(){
  if(vAlong>drawn)discard;
  color=vec4(ink*(.5+.5*abs(dot(normalize(vNormal),normalize(vView)))),1.);
}`

export default function figure(canvas: HTMLCanvasElement | null) {
  const gl = canvas?.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })
  if (!canvas || !gl) return
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
  for (let i = 0; i < 4; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, i < 2 ? 3 : 1, gl.FLOAT, false, 32, [0, 12, 24, 28][i])
  }
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  gl.enable(gl.CULL_FACE)
  const u = Object.fromEntries(['ink', 'drawn', 'model', 'shift', 'aspect'].map((name) => [name, gl.getUniformLocation(program, name)]))
  const hex = getComputedStyle(canvas).getPropertyValue('--ink').trim()
  gl.uniform3fv(u.ink, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))

  const pointer = { x: 0, y: 0, near: false }
  const [gyro, base] = [[0, 0], [NaN, NaN]]
  const [place, speed, goal] = [0, 0, 0].map(() => new Float32Array(2 + atoms.length * 3))
  const shift = new Float32Array(atoms.length * 3)
  let [angle, drawn, last, frame, settled] = [0, 0, 0, 0, false]
  const tick = (now: number) => {
    const delta = (now - last) / 1000
    last = now
    const dpr = Math.min(Math.max(devicePixelRatio, 1), 1.75)
    const box = canvas.getBoundingClientRect()
    const [width, height] = [Math.floor(box.width * dpr), Math.floor(box.height * dpr)]
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, Math.round(box.width * dpr), Math.round(box.height * dpr))
    }
    const aspect = box.width / box.height
    drawn = still ? 1 : Math.min(1, drawn + delta / draw)
    if (!still) angle = (angle + delta * spin) % (2 * Math.PI)
    const model = mul(mul(turn([1, 0, 0], place[0]), turn([0, 1, 0], place[1])), turn(spinAxis, angle)).map((x) => x * Math.min(1, aspect * 1.05))
    const rest = atoms.map((a) => [0, 1, 2].map((i) => model[i] * a[0] + model[i + 3] * a[1] + model[i + 6] * a[2]))
    goal[0] = (pointer.y + gyro[1]) * -0.2
    goal[1] = (pointer.x + gyro[0]) * 0.25
    rest.forEach(([x, y, z], i) => {
      const [dx, dy] = [(lens * x) / (distance - z) - pointer.x * aspect, (lens * y) / (distance - z) - pointer.y]
      const r = Math.hypot(dx, dy)
      const away = pointer.near ? (push * Math.exp((-r * r) / (reach * reach))) / Math.max(r, 1e-4) : 0
      goal.set([x + dx * away, y + dy * away, z], 2 + i * 3)
    })
    const steps = Math.ceil(Math.min(delta, 0.25) * 240)
    const dt = Math.min(delta, 0.25) / steps
    for (let step = 0; step < steps; step++) {
      for (let i = 0; i < goal.length; i++) {
        speed[i] += (stiffness * (goal[i] - place[i]) - damping * speed[i]) * dt
        place[i] += speed[i] * dt
      }
    }
    if (!settled) {
      place.set(goal)
      speed.fill(0)
    }
    settled = !still
    rest.forEach((p, i) => p.forEach((v, k) => { shift[i * 3 + k] = place[2 + i * 3 + k] - v }))
    gl.uniformMatrix3fv(u.model, false, model)
    gl.uniform3fv(u.shift, shift)
    gl.uniform1f(u.aspect, aspect)
    gl.uniform1f(u.drawn, drawn)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 8)
    frame = requestAnimationFrame(tick)
  }

  const visible = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    last = performance.now()
    if (entry.isIntersecting) frame = requestAnimationFrame(tick)
  })
  visible.observe(canvas)
  const off = new AbortController()
  canvas.addEventListener('pointermove', (e) => {
    const box = canvas.getBoundingClientRect()
    pointer.x = ((e.clientX - box.left) / box.width) * 2 - 1
    pointer.y = 1 - ((e.clientY - box.top) / box.height) * 2
    pointer.near = !still && e.pointerType === 'mouse'
  }, off)
  canvas.addEventListener('pointerleave', () => { pointer.near = false }, off)
  const listen = () => addEventListener('deviceorientation', (e) => {
    if (e.beta === null || e.gamma === null) return
    ;[e.gamma, -e.beta].forEach((v, i) => {
      base[i] = isNaN(base[i]) ? v : base[i] + (v - base[i]) * 0.005
      gyro[i] = Math.max(-1, Math.min(1, (v - base[i]) / 30))
    })
  }, off)
  const orientation = DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> }
  if (!still && orientation.requestPermission) addEventListener('click', () => orientation.requestPermission?.().then((state) => state === 'granted' && listen(), () => {}), { once: true, signal: off.signal })
  else if (!still) listen()
  return () => {
    cancelAnimationFrame(frame)
    visible.disconnect()
    off.abort()
  }
}
