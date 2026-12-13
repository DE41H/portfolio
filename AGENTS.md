# Portfolio

One-screen résumé: identity, a work/projects index and a detail panel around a slowly turning fullerene (C60) graph. The figure runs on its own and does not react to the index. No accent colour: everything is ink on paper. The active entry is marked with a black `>>>` chevron. The cursor is the default arrow everywhere.

## Code rules

- No comments: in source, CSS, config or shaders.
- No needless functions: inline one-use helpers, no single-use aliases or wrappers.
- DRY: never repeat code; share a value, component or helper instead.
- No needless files: delete template leftovers and unused assets.
- Types must be thorough, efficient and accurate: `strict` is on, no `any`, prefer inferred and library types over hand-written duplicates.
- Commits: never add Claude (or any AI) as a co-author; no `Co-Authored-By` trailer.

## Stack

React 19, TypeScript 7 (`tsc -b`), Vite 8, pnpm 12 (pinned in `packageManager`), oxlint. 3D: raw WebGL2, no library. Fonts: @fontsource (latin subsets, bundled).

## Commands

- `pnpm dev`: dev server on port 5173 (`.claude/launch.json` entry `dev`)
- `pnpm build`: typecheck then build to `dist/`
- `pnpm lint`: oxlint

Run `pnpm exec tsc -b`, `pnpm lint` and `pnpm build` after changes; all must be clean.

## Layout

- `src/config.ts`: site meta (`name`, `url`, `description`), connect links (Email first), figure settings (`radius`, `bond` and `atom` sizes, idle `spin`, `draw` seconds, camera `distance`/`fov`, pointer `push`/`reach`, spring `stiffness`/`damping`). `as const`. Also read by `vite.config.ts`.
- `src/content.ts`: intro, about, skills, and `entries` (work then projects, each `group`, `name`, `tag`, `meta`, `body`).
- `src/App.tsx`: the grid (identity, stage, detail, index, toolbox) and the hover/pin state; Escape or clicking the name clears the pin and returns to About; j/l/s/d/↓/→ and k/h/w/a/↑/← pin and focus the next or previous entry, cycling through About (no entry) between the last and the first.
- `src/figure.ts`: a canvas ref callback. Builds the C60 at module load (bonds as six-sided tubes, atoms as once-subdivided icosahedra, one vertex buffer: position, normal, atom index, `along`) and draws it with WebGL2. Each frame the CPU builds the model matrix (spin, tilt) and moves every atom and the tilt on damped springs (sub-stepped at 240 Hz) toward their goals, so the ball wobbles as it turns and atoms bounce away from a hovering mouse and back; the tilt also follows device orientation, measured from a slowly drifting baseline (iOS asks permission on the first tap); the shader gets the matrix plus a per-atom `shift`, and does projection, bond draw-in and facing shade. Pauses when off screen. Colour comes from the `--ink` CSS token. At rest it matches the old three.js render pixel for pixel.
- `src/index.css`: tokens at `:root` (hex colours, read by the shader) and all styling. One screen at ≥960×620; below that it stacks and scrolls.
- `index.html`: title, description and Open Graph tags use `%name%`, `%description%` and `%url%`, which the Vite plugin fills from `config.site`.
- `public/favicon.svg` (fullerene) and `public/og.png` (1200×630 share image): the only public assets.

## Gotchas

- The figure shader outputs raw sRGB from a hex token; keep `--ink` hex.
- Under `prefers-reduced-motion` the figure appears at once, does not spin, does not repel, ignores the gyro, and snaps instead of springing.
- `base: './'` keeps asset paths relative.

## Hosting

Vercel, building from the GitHub repo (Vite preset, `pnpm build`, output `dist`). If Vercel picks the wrong pnpm, set `ENABLE_EXPERIMENTAL_COREPACK=1`.
