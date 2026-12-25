import { config } from '../src/config.js'

export async function GET() {
  const response = await fetch(`https://github.com/users/${config.github}/contributions`)
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
  const levels = [...(await response.text()).matchAll(/data-date="([\d-]+)"[^>]*data-level="([0-4])"/g)].sort(([, a], [, b]) => a.localeCompare(b)).slice(27 * 7).map(([, , level]) => Number(level))
  if (!levels.length) throw new Error('GitHub changed its contribution calendar')
  return Response.json(levels, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } })
}
