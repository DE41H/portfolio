import { createHmac } from 'node:crypto'
import { config } from '../src/config.js'

const { KV_REST_API_URL: url = '', KV_REST_API_TOKEN: token = '' } = process.env

const record = `
if ARGV[1] ~= '' and redis.call('SET', KEYS[2], 1, 'NX', 'EX', ARGV[2]) then redis.call('HINCRBY', KEYS[1], ARGV[1], 1) end
return redis.call('HGETALL', KEYS[1])`

export async function POST(request: Request) {
  const country = /^[A-Z]{2}$/.exec(request.headers.get('x-vercel-ip-country') ?? '')?.[0] ?? ''
  const visitor = createHmac('sha256', token).update(request.headers.get('x-real-ip') ?? '').digest('hex')
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(['EVAL', record, 2, 'visits', `seen:${visitor}`, country, config.globe.days * 86400]),
  })
  if (!response.ok) throw new Error(`Redis answered ${response.status}: ${await response.text()}`)
  const { result } = (await response.json()) as { result: string[] }
  return Response.json(Object.fromEntries(result.flatMap((code, i) => (i % 2 ? [] : [[code, Number(result[i + 1])]]))), { headers: { 'Cache-Control': 'no-store' } })
}
