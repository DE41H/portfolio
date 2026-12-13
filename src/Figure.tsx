import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { IcosahedronGeometry, LineCurve3, Quaternion, TubeGeometry, Vector3, type Group, type ShaderMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { config } from './config'

const { radius, bond, atom, spin, draw, distance, fov } = config.figure

type Point = [number, number, number]
type Props = { still: boolean }

const phi = (1 + Math.sqrt(5)) / 2
const atoms = [[0, 1, 3 * phi], [1, 2 + phi, 2 * phi], [phi, 2, 2 * phi + 1]]
  .flatMap((seed) => seed.reduce<number[][]>((all, v, i) => (v === 0 ? all : all.flatMap((p) => [p, p.map((w, j) => (j === i ? -w : w))])), [seed]))
  .flatMap(([a, b, c]): Point[] => [[a, b, c], [b, c, a], [c, a, b]])
  .map((p) => new Vector3(...p))
const spinAxis = new Vector3(0.3, 1, 0.1).normalize()
const turn = new Quaternion()

const vertexShader = `varying float vAlong;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vAlong=uv.x;
  vNormal=normalize(normalMatrix*normal);
  vec4 mv=modelViewMatrix*vec4(position,1.);
  vView=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}`

const fragmentShader = `uniform vec3 ink;
uniform float drawn;
varying float vAlong;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  if(vAlong>drawn)discard;
  gl_FragColor=vec4(ink*(.5+.5*abs(dot(normalize(vNormal),normalize(vView)))),1.);
}`

const geometry = (() => {
  const scale = radius / atoms[0].length()
  const bonds = atoms.flatMap((a, i) => atoms.slice(i + 1).flatMap((b) => (Math.abs(a.distanceTo(b) - 2) > 0.01 ? [] : [
    new TubeGeometry(new LineCurve3(a.clone().multiplyScalar(scale), b.clone().multiplyScalar(scale)), 1, bond, 6).toNonIndexed(),
  ])))
  const spheres = atoms.map((a) => {
    const g = new IcosahedronGeometry(atom, 1).translate(a.x * scale, a.y * scale, a.z * scale)
    g.attributes.uv.array.fill(0)
    return g
  })
  return mergeGeometries([...bonds, ...spheres])
})()

function Fullerene({ still }: Props) {
  const tilt = useRef<Group>(null)
  const ball = useRef<Group>(null)
  const material = useRef<ShaderMaterial>(null)

  const uniforms = useMemo(() => {
    const hex = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()
    return { ink: { value: new Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)) }, drawn: { value: 0 } }
  }, [])

  useFrame((state, delta) => {
    const t = tilt.current
    const b = ball.current
    const u = material.current?.uniforms
    if (!t || !b || !u) return
    const ease = still ? 1 : 1 - Math.exp(-4 * delta)
    u.drawn.value = still ? 1 : Math.min(1, u.drawn.value + delta / draw)
    if (!still) b.quaternion.premultiply(turn.setFromAxisAngle(spinAxis, delta * spin))
    t.rotation.x += (state.pointer.y * -0.2 - t.rotation.x) * ease
    t.rotation.y += (state.pointer.x * 0.25 - t.rotation.y) * ease
    t.scale.setScalar(Math.min(1, state.viewport.aspect * 1.05))
  })

  return (
    <group ref={tilt}>
      <group ref={ball}>
        <mesh geometry={geometry}>
          <shaderMaterial ref={material} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} />
        </mesh>
      </group>
    </group>
  )
}

export default function Figure(props: Props) {
  return (
    <Canvas camera={{ position: [0, 0, distance], fov }} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }}>
      <Fullerene {...props} />
    </Canvas>
  )
}
