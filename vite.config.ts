import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { config } from './src/config.ts'

type Atlas = {
  transform: { scale: [number, number]; translate: [number, number] }
  arcs: [number, number][][]
  objects: { countries: { geometries: ({ id?: string } & ({ type: 'Polygon'; arcs: number[][] } | { type: 'MultiPolygon'; arcs: number[][][] }))[] } }
}

type Point = [lon: number, lat: number]

const radians = Math.PI / 180
const most = 50
const room = 1.5
const step = 0.1
const tolerance = 0.04
const islet = 0.4
const passes = { coasts: 16, borders: 4 }
const unmapped: Record<string, Point> = {
  BQ: [-68.27, 12.18],
  CC: [96.87, -12.17],
  CX: [105.63, -10.49],
  GF: [-53.1, 3.9],
  GP: [-61.67, 16.15],
  MQ: [-61.02, 14.65],
  RE: [55.53, -21.13],
  SJ: [16.5, 78.5],
  TK: [-171.8, -9.2],
  XK: [20.9, 42.6],
  YT: [45.15, -12.82],
}

const smooth = (line: Point[], most: number) => {
  const reach = [0]
  line.slice(1).forEach(([lon, lat], i) => reach.push(reach[i] + Math.hypot((lon - line[i][0]) * Math.cos(lat * radians), lat - line[i][1])))
  const total = reach[reach.length - 1]
  const count = Math.max(1, Math.round(total / step))
  let next = 1
  let even = Array.from({ length: count + 1 }, (_, i): Point => {
    const at = (i * total) / count
    while (next < line.length - 1 && reach[next] < at) next++
    const part = (at - reach[next - 1]) / (reach[next] - reach[next - 1] || 1)
    return [0, 1].map((k) => line[next - 1][k] + (line[next][k] - line[next - 1][k]) * Math.min(1, part)) as Point
  })
  for (let pass = 0; pass < Math.min(most, count / 8); pass++) {
    even = even.map((point, i) => (i === 0 || i === count ? point : [0, 1].map((k) => (even[i - 1][k] + 2 * point[k] + even[i + 1][k]) / 4) as Point))
  }
  return even
}

const simplify = (line: Point[], limit = tolerance): Point[] => {
  const [[ax, ay], [bx, by]] = [line[0], line[line.length - 1]]
  const squash = Math.cos(ay * radians)
  const [dx, dy] = [(bx - ax) * squash, by - ay]
  let [far, split] = [0, 0]
  line.forEach(([lon, lat], i) => {
    const [x, y] = [(lon - ax) * squash, lat - ay]
    const along = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)))
    const gap = Math.hypot(x - along * dx, y - along * dy)
    if (gap > far) [far, split] = [gap, i]
  })
  return far > limit ? [...simplify(line.slice(0, split + 1), limit).slice(0, -1), ...simplify(line.slice(split), limit)] : [line[0], line[line.length - 1]]
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'site-meta',
      transformIndexHtml: (html) => html.replace(/%(\w+)%/g, (_, key: keyof typeof config.site) => config.site[key]),
    },
    {
      name: 'earth',
      resolveId: (id) => (id === 'virtual:earth' ? '\0earth' : undefined),
      load: (id) => {
        if (id !== '\0earth') return
        const { transform, arcs, objects }: Atlas = JSON.parse(readFileSync(new URL('node_modules/world-atlas/countries-10m.json', import.meta.url), 'utf8'))
        const uses = new Map<number, number>()
        for (const index of objects.countries.geometries.flatMap((g) => g.arcs.flat(2))) {
          const line = index < 0 ? ~index : index
          uses.set(line, (uses.get(line) ?? 0) + 1)
        }
        const earth: Record<'coasts' | 'borders' | 'islets', number[][]> = { coasts: [], borders: [], islets: [] }
        const decoded = arcs.map((arc) => {
          let [x, y] = [0, 0]
          return arc.map(([dx, dy]): Point => [(x += dx) * transform.scale[0] + transform.translate[0], (y += dy) * transform.scale[1] + transform.translate[1]])
        })
        decoded.forEach((points, index) => {
          const lines: Point[][] = [[]]
          points.forEach((point, i) => {
            if (i > 0 && [points[i - 1], point].every((p) => Math.abs(p[0]) > 179.99 || p[1] < -89.9)) lines.push([])
            lines[lines.length - 1].push(point)
          })
          const kind = uses.get(index) === 1 ? 'coasts' : 'borders'
          for (const line of lines.filter((l) => l.length > 1)) {
            const [[lon, lat], end] = [line[0], line[line.length - 1]]
            const tiny = lon === end[0] && lat === end[1] && line.every((p) => Math.hypot((p[0] - lon) * Math.cos(lat * radians), p[1] - lat) < islet)
            earth[tiny ? 'islets' : kind].push((tiny ? [line[0], line[0]] : simplify(smooth(line, passes[kind]))).flat().map((v) => +v.toFixed(2)))
          }
        })
        const lands = new Map<string, { rings: Point[][]; size: number; box: number[] }[]>()
        for (const shape of objects.countries.geometries) {
          const code = shape.id && new Intl.Locale(`und-${shape.id}`).region
          if (!code) continue
          for (const polygon of shape.type === 'Polygon' ? [shape.arcs] : shape.arcs) {
            const rings = polygon.map((arcs) => {
              let turns = 0
              return simplify(arcs.flatMap((index) => (index < 0 ? decoded[~index].toReversed() : decoded[index])).map(([lon, lat], i, all): Point => {
                if (i > 0) turns -= Math.round((lon - all[i - 1][0]) / 360)
                return [lon + turns * 360, lat]
              }), tolerance / 4)
            })
            const size = Math.abs(rings[0].reduce((sum, [lon, lat], i, ring) => sum + (i && ((lon - ring[i - 1][0]) * (Math.sin(lat * radians) + Math.sin(ring[i - 1][1] * radians))) / 2 / radians), 0))
            const box = [0, 1].flatMap((k) => [Math.min, Math.max].map((most) => rings[0].reduce((edge, point) => most(edge, point[k]), rings[0][0][k])))
            lands.set(code, [...(lands.get(code) ?? []), { rings, size, box }])
          }
        }
        const spots = Object.fromEntries([...lands].map(([code, all]) => {
          const main = Math.max(...all.map((land) => land.size))
          const large = all.filter((land) => land.size >= main * 0.2)
          const total = large.reduce((sum, land) => sum + land.size, 0)
          let seed = code.charCodeAt(0) * 256 + code.charCodeAt(1)
          const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
          random()
          const pick = (): Point => {
            let left = random() * total
            const { rings, box: [west, east, south, north] } = large.find((land) => (left -= land.size) <= 0) ?? large[0]
            for (let attempt = 0; attempt < 500; attempt++) {
              const [lon, lat] = [west + random() * (east - west), south + random() * (north - south)]
              const inside = rings.reduce((odd, ring) => ring.reduce((flip, [x, y], i) => {
                const [px, py] = ring[i && i - 1]
                return y > lat !== py > lat && lon < x + ((lat - y) * (px - x)) / (py - y) ? !flip : flip
              }, odd), false)
              if (inside) return [lon, lat]
            }
            return rings[0][0]
          }
          const placed: Point[] = []
          for (let i = 0; i < Math.min(most, Math.max(1, total / room)); i++) {
            const gap = ([lon, lat]: Point) => Math.min(...placed.map(([x, y]) => Math.hypot((lon - x) * Math.cos(lat * radians), lat - y)))
            placed.push(Array.from({ length: 5 }, pick).reduce((best, point) => (gap(point) > gap(best) ? point : best)))
          }
          return [code, placed.flat().map((v) => +v.toFixed(2))]
        }))
        return `export const { coasts, borders, islets, spots } = JSON.parse(${JSON.stringify(JSON.stringify({ ...earth, spots: { ...unmapped, ...spots } }))})`
      },
    },
  ],
})
