# Portfolio

One-screen résumé: identity, a work/projects index and a detail panel around a slowly turning outline Earth with a pin for each visitor, placed at random in their country. The globe runs on its own and does not react to the index. No accent colour: everything is ink on paper. The active entry is marked with a black `>>>` chevron. The cursor is the default arrow everywhere.

## Code rules

- No comments: in source, CSS, config or shaders.
- No needless functions: inline one-use helpers, no single-use aliases or wrappers.
- DRY: never repeat code; share a value, component or helper instead.
- No needless files: delete template leftovers and unused assets.
- Types must be thorough, efficient and accurate: `strict` is on, no `any`, prefer inferred and library types over hand-written duplicates.
- Commits: never add Claude (or any AI) as a co-author; no `Co-Authored-By` trailer.

## Stack

React 19, TypeScript 7 (`tsc -b`), Vite 8, pnpm 12 (pinned in `packageManager`), oxlint. Globe: raw WebGL2, no library; outlines from `world-atlas` (Natural Earth 1:10m), thinned at build time. Pins: one Vercel Function on Upstash Redis over its REST API, no SDK. Fonts: @fontsource (latin subsets, bundled).

## Commands

- `pnpm dev`: dev server on port 5173
- `pnpm build`: typecheck then build to `dist/`
- `pnpm lint`: oxlint
- `pnpm test`: Node's test runner over `test/`

Run `pnpm exec tsc -b`, `pnpm lint`, `pnpm test` and `pnpm build` after changes; all must be clean.

## Layout

- `src/config.ts`: site meta (`name`, `url`, `description`), `github` username, connect links (Email first), `patience` (longest wait on the loading screen), `globe` settings (idle `spin`, `draw` and `fade` seconds, axial `tilt` in degrees, `days` before the same IP counts again). `as const`. Also read by `vite.config.ts`.
- `api/commits.ts`: `GET` reads the public contribution calendar of `config.github` from GitHub's HTML (no token) and returns a level from 0 to 4 for each day of the last 26 weeks, starting on a Sunday; Vercel's CDN keeps it for an hour. The activity squircles in the bottom right corner stay hidden if it fails.
- `src/content.ts`: intro, about, skills, and `entries` (work then projects, each `group`, `name`, `tag`, `meta`, `body`).
- `src/App.tsx`: the grid (identity, stage, detail, index, toolbox) and the hover/pin state; Escape or clicking the name clears the pin and returns to About; j/l/s/d/↓/→ and k/h/w/a/↑/← pin and focus the next or previous entry, cycling through About (no entry) between the last and the first; when the page scrolls (stacked layout) these keys are left to the browser.
- `src/loading.ts`: starts every asset (map, visit counts, GitHub activity, fonts), tracks the `progress` of the map and fonts (the page never waits for pins or activity), and resolves `ready` once those have loaded or failed, or after `config.patience` milliseconds.
- `src/main.tsx`: renders the page `inert`, which hides everything but the globe, and lifts it on `ready`.
- `src/globe.ts`: a canvas ref callback. Every line, dot and pin is an instanced capsule (segment `a` to `b`, one buffer per layer) that the vertex shader turns and the fragment shader antialiases, so a frame costs a few uniforms. `MIN` blending on opaque paper keeps overlapping lines from darkening. Far side and outer rim are faint. The axis leans by `tilt`; dragging turns the globe, which glides back to its idle spin on release. The globe is the loading screen: its outline and grid are plotted in darker ink in step with `progress` (`draw` seconds at the fastest), then they lighten as the map and pins fade in (`fade` seconds). Redraws only when something changed; pauses when off screen. The canvas extends `--gap` past the stage on each side so pins are not clipped.
- `api/visits.ts`: `POST` counts the visitor's country (Vercel's `x-vercel-ip-country`) once per IP per `days` and returns all counts. Redis holds one hash, `visits`, and an expiring `seen:` key per keyed IP hash. Relative imports end in `.js` for Vercel.
- `test/`: checks both functions against a fake `fetch`. Kept out of `api/`, where Vercel would deploy the tests as functions.
- `vite.config.ts`: the `earth` plugin serves `virtual:earth` (typed in `src/earth.d.ts`), loaded lazily by the page. It smooths each line (`passes`, more for coasts than borders), drops points that shift it less than `tolerance` degrees, turns every island within `islet` degrees into one dot, and cuts the map's seam at 180°. A line used by one country is coast, by two a border. `spots` maps country codes to seeded random points on each country's larger landmasses, one per `room` square degrees up to `most`; the nth visitor gets the nth point. `unmapped` gives one point to each country code the atlas lacks.
- `src/index.css`: tokens at `:root` (hex colours, read by the globe) and all styling. One screen at ≥960×620; below that it stacks and scrolls.
- `index.html`: title, description and Open Graph tags use `%name%`, `%description%` and `%url%`, which the Vite plugin fills from `config.site`.
- `public/favicon.svg` (tilted grid globe) and `public/og.png` (1200×630 share image with the outline globe): the only public assets.

## Gotchas

- `pnpm dev` does not serve `/api`; use `vercel dev` for pins and activity, otherwise neither shows.
- The globe shader outputs raw sRGB from hex tokens; keep `--paper` and `--ink` hex.
- Under `prefers-reduced-motion` the globe does not spin or glide; dragging still turns it.
- Keep the globe's WebGL context transparent (no `alpha: false`): an opaque canvas shows as a black box until its first frame.
- `base: './'` keeps asset paths relative.

## Hosting

Vercel, building from the GitHub repo (Vite preset, `pnpm build`, output `dist`). If Vercel picks the wrong pnpm, set `ENABLE_EXPERIMENTAL_COREPACK=1`. The pins need an Upstash Redis store connected from the Vercel Marketplace, which sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
