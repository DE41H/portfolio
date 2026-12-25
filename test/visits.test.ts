import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

process.env.KV_REST_API_URL = 'https://redis.test'
process.env.KV_REST_API_TOKEN = 'token'

const { module: { POST } } = await runnerImport<typeof import('../api/visits.ts')>('./api/visits.ts', { configFile: false })

const visit = async (country: string, reply: Response) => {
  const sent: unknown[][] = []
  globalThis.fetch = async (_, init) => {
    sent.push(JSON.parse(String(init?.body)))
    return reply
  }
  const response = await POST(new Request('https://site.test', { method: 'POST', headers: { 'x-vercel-ip-country': country, 'x-real-ip': '192.0.2.1' } }))
  return { command: sent[0], counts: await response.json() }
}

test('counts the country once per hashed IP and returns every count', async () => {
  const { command: [name, , keys, hash, seen, country, seconds], counts } = await visit('IN', Response.json({ result: ['IN', '3', 'US', '1'] }))
  assert.deepEqual([name, keys, hash, country, seconds], ['EVAL', 2, 'visits', 'IN', 30 * 86400])
  assert.match(String(seen), /^seen:[0-9a-f]{64}$/)
  assert.deepEqual(counts, { IN: 3, US: 1 })
})

test('sends no country when the header is malformed', async () => {
  const { command } = await visit('india', Response.json({ result: [] }))
  assert.equal(command[5], '')
})

test('fails when Redis does', async () => {
  await assert.rejects(visit('IN', new Response('down', { status: 500 })), /Redis answered 500: down/)
})
