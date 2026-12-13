# Portfolio

Single-page portfolio: a dense bento grid of paper tiles over a full-screen, animated, ordered-dithered gradient. Transparent "window" tiles and gaps reveal the dither.

## Code rules

- No comments: in source, CSS, config or shaders. Sole exception: the Hallmark stamp block at the top of `src/index.css`.
- No needless functions: inline one-use helpers, no single-use aliases or wrappers.
- DRY: never repeat code; share a value, component or helper instead.
- No needless files: delete template leftovers and unused assets.
- Types must be thorough, efficient and accurate: `strict` is on, no `any`, prefer inferred and library types over hand-written duplicates.
- Commits: never add Claude (or any AI) as a co-author; no `Co-Authored-By` trailer.

## Stack

React 19, TypeScript 7 (`tsc -b`), Vite 8, pnpm 12 (pinned in `packageManager`), oxlint. Raw WebGL, no other runtime dependencies.

## Commands

- `pnpm dev`: dev server on port 5173 (`.claude/launch.json` entry `dev`)
- `pnpm build`: typecheck then build to `dist/`
- `pnpm lint`: oxlint

Run `pnpm exec tsc -b`, `pnpm lint` and `pnpm build` after changes; all must be clean.

## Layout

- `src/config.ts`: site meta, connect links (Email first), dither settings (`pixel` size in CSS px, noise `scale`, `speed`, scroll `drift`, pointer `glow`, `levels` range). `as const`. Also read by `vite.config.ts`.
- `src/content.ts`: intro, about, experience, projects, skills.
- `src/Dither.tsx`: fixed full-screen canvas rendered at `1/pixel` resolution with `image-rendering: pixelated`. Domain-warped fbm, quantized to `levels` steps along the `--field-*` ramp, with 8x8 Bayer ordered dithering or a hard threshold. Props `levels`, `dither`, `playing` come from the hero's quantizer controls.
- `src/App.tsx`: the page and the quantizer state. Paper panels on a 12-column grid; the gaps and project windows show the field. Playing starts off under `prefers-reduced-motion`.
- `src/tokens.css`: every colour, font and scale token. `--field-0`..`--field-4` (hex, darkest to lightest) are the dither palette, read by `Dither.tsx`; paper, ink and accent alias them.
- `src/base.css`: Hallmark base rules. `src/index.css`: page styling, Hallmark stamp first.
- `index.html`: loads Rethink Sans, Hanken Grotesk and JetBrains Mono from Google Fonts. Its `<title>Portfolio</title>` and description meta are exact strings the Vite plugin replaces; keep them in sync.
- `public/favicon.svg`: only public asset.

## Gotchas

- The shader outputs raw sRGB from the hex `--field-*` tokens; keep them hex. Palette length is read at mount.
- `base: './'` keeps asset paths relative.

## Hosting

Vercel, building from the GitHub repo (Vite preset, `pnpm build`, output `dist`). If Vercel picks the wrong pnpm, set `ENABLE_EXPERIMENTAL_COREPACK=1`.
