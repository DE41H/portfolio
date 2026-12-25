import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const { module: { GET } } = await runnerImport<typeof import('../api/commits.ts')>('./api/commits.ts', { configFile: false })

const commits = (reply: Response) => {
  globalThis.fetch = async () => reply
  return GET()
}

test('returns the levels of the last 26 weeks in date order', async () => {
  const days = Array.from({ length: 53 * 7 - 1 }, (_, day) => `<td data-date="${new Date(Date.UTC(2025, 11, 21 + day)).toISOString().slice(0, 10)}" id="${day}" data-level="${day % 5}"></td>`)
  const response = await commits(new Response(`${days.toReversed().join('')}<div data-level="3"></div>`))
  assert.deepEqual(await response.json(), days.map((_, day) => day % 5).slice(27 * 7))
})

test('fails when GitHub does or its page changes', async () => {
  await assert.rejects(commits(new Response('', { status: 429 })), /GitHub answered 429/)
  await assert.rejects(commits(new Response('<html></html>')), /changed its contribution calendar/)
})
