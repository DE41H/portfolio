import { useEffect, useRef } from 'react'
import { config } from './config'

const { pixel, scale, speed, drift, glow } = config.dither

type Signal = { levels: number; dither: boolean; playing: boolean }

export default function Dither(signal: Signal) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef(signal)

  useEffect(() => {
    live.current = signal
  })

  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl', { antialias: false, alpha: false })
    if (!canvas || !gl) return
    const style = getComputedStyle(document.documentElement)
    const palette: string[] = []
    for (let hex; (hex = style.getPropertyValue(`--field-${palette.length}`).trim()); ) palette.push(hex)
    const fragment = `precision highp float;
uniform vec2 res;
uniform vec2 pointer;
uniform float time;
uniform float scroll;
uniform float levels;
uniform float dither;
uniform vec3 pal[${palette.length}];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float n=0.,a=.5;for(int i=0;i<5;i++){n+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return n;}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
float b8(vec2 a){return b4(.5*a)*.25+b2(a);}
void main(){
  vec2 uv=gl_FragCoord.xy/res.y;
  vec2 q=uv*${scale.toFixed(3)}+vec2(0.,-scroll*${drift.toFixed(3)});
  vec2 w=vec2(fbm(q+time*vec2(.7,-.3)),fbm(q+vec2(5.2,1.3)-time*vec2(.2,.5)));
  float d=distance(gl_FragCoord.xy,pointer)/res.y;
  float t=clamp(fbm(q+w*1.6)*1.6-.3+${glow.toFixed(3)}*exp(-d*d*14.),0.,1.);
  float s=t*(levels-1.);
  float threshold=mix(.5,b8(gl_FragCoord.xy),dither);
  float r=(floor(s)+step(threshold,fract(s)))/(levels-1.)*${(palette.length - 1).toFixed(1)};
  vec3 c=pal[0];
  for(int k=1;k<${palette.length};k++){c=mix(c,pal[k],clamp(r-float(k-1),0.,1.));}
  gl_FragColor=vec4(c,1.);
}`
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)
      if (!shader) return
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'p')
    gl.linkProgram(program)
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const uniform = (name: string) => gl.getUniformLocation(program, name)
    const [res, pointer, time, scroll, levels, dither] = ['res', 'pointer', 'time', 'scroll', 'levels', 'dither'].map(uniform)
    gl.uniform3fv(uniform('pal'), palette.flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)))

    const target = { x: innerWidth / pixel / 2, y: -innerHeight }
    const glowAt = { ...target }
    const move = (e: PointerEvent) => {
      target.x = e.clientX / pixel
      target.y = (innerHeight - e.clientY) / pixel
    }
    addEventListener('pointermove', move)

    let frame = 0
    let clock = 0
    let last = performance.now()
    const draw = (now: number) => {
      const width = Math.ceil(innerWidth / pixel)
      const height = Math.ceil(innerHeight / pixel)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      if (live.current.playing) clock += ((now - last) / 1000) * speed
      last = now
      glowAt.x += (target.x - glowAt.x) * 0.06
      glowAt.y += (target.y - glowAt.y) * 0.06
      gl.uniform2f(res, width, height)
      gl.uniform2f(pointer, glowAt.x, glowAt.y)
      gl.uniform1f(time, clock)
      gl.uniform1f(scroll, scrollY / innerHeight)
      gl.uniform1f(levels, live.current.levels)
      gl.uniform1f(dither, live.current.dither ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('pointermove', move)
    }
  }, [])

  return <canvas ref={ref} className="field" aria-hidden="true" />
}
