# Portfolio

One-screen résumé: identity, a work/projects index and a detail panel around a slowly turning fullerene (C60) graph. The figure runs on its own and does not react to the index. No accent colour: everything is ink on paper. The active entry is marked with a black `>>>` chevron.

## Code rules

- No comments: in source, CSS, config or shaders.
- No needless functions: inline one-use helpers, no single-use aliases or wrappers.
- DRY: never repeat code; share a value, component or helper instead.
- No needless files: delete template leftovers and unused assets.
- Types must be thorough, efficient and accurate: `strict` is on, no `any`, prefer inferred and library types over hand-written duplicates.
- Commits: never add Claude (or any AI) as a co-author; no `Co-Authored-By` trailer.

## Stack

React 19, TypeScript 7 (`tsc -b`), Vite 8, pnpm 12 (pinned in `packageManager`), oxlint. 3D: three, @react-three/fiber.

## Commands

- `pnpm dev`: dev server on port 5173 (`.claude/launch.json` entry `dev`)
- `pnpm build`: typecheck then build to `dist/`
- `pnpm lint`: oxlint

Run `pnpm exec tsc -b`, `pnpm lint` and `pnpm build` after changes; all must be clean. The >500 kB chunk warning is expected (three.js, already lazy-loaded).

## Layout

- `src/config.ts`: site meta, connect links (Email first), figure settings (`radius`, `bond` and `atom` sizes, idle `spin`, `draw` seconds, camera `distance`/`fov`). `as const`. Also read by `vite.config.ts`.
- `src/content.ts`: intro, about, skills, and `entries` (work then projects, each `group`, `name`, `tag`, `meta`, `body`).
- `src/App.tsx`: the grid (identity, stage, detail, index, toolbox) and the hover/pin state; Escape or clicking the name clears the pin and returns to About; j/l/s/d/↓/→ and k/h/w/a/↑/← pin and focus the next or previous entry, wrapping. `Figure` is lazy-loaded.
- `src/Figure.tsx`: builds the C60 atoms from the truncated-icosahedron coordinates once at module load: bonds as one-segment tubes and atoms as small icosahedra, merged into one geometry. A small `ShaderMaterial` handles the bond draw-in (`uv.x`) and facing shade; the ball spins on a fixed axis and tilts toward the pointer. Colour comes from the `--ink` CSS token.
- `src/index.css`: tokens at `:root` (hex colours, read by the shader) and all styling. One screen at ≥960×620; below that it stacks and scrolls.
- `index.html`: loads Rethink Sans and Hanken Grotesk from Google Fonts. Its `<title>Portfolio</title>` and description meta are exact strings the Vite plugin replaces; keep them in sync.
- `public/favicon.svg`: only public asset.

## Gotchas

- The figure shader outputs raw sRGB from a hex token; keep `--ink` hex.
- R3F copies the `uniforms` prop; write uniforms through `material.current.uniforms`.
- Under `prefers-reduced-motion` the figure appears at once, does not spin, and snaps instead of easing.
- `base: './'` keeps asset paths relative.

## Hosting

Vercel, building from the GitHub repo (Vite preset, `pnpm build`, output `dist`). If Vercel picks the wrong pnpm, set `ENABLE_EXPERIMENTAL_COREPACK=1`.
