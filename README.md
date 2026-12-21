# EXCEL Tech Fest

The EXCEL Tech Fest landing page is a Next.js App Router site. Its hero combines a WebGL2 shader with React-rendered navigation, crystals, and letter artwork.

## Requirements and setup

- Node.js and npm. The project was checked with Node.js 26.15.1 and npm 11.21.3; `package.json` does not declare a minimum Node version.
- Install the locked dependencies with `npm ci`.

## Run and build

```sh
npm run dev
npm run lint
npm run build
npm start
```

`npm run build` creates a static export in `out/`. `npm start` serves that existing export on `127.0.0.1:3000` by default; set `PORT` to use another port. Build before using the static server.

## Project structure

- `src/app/` — App Router entry files, page, layout, styles, and site components.
- `src/app/assets/` — shader textures, letter and crystal art, and local fonts. `crystals/mobile/` contains mobile crystal artwork; `letters/` contains the separate wordmark letters; `fonts/` contains Geist WOFF2 files.
- `design/` — `mockup.png` is the visual reference; `mockup-measured.png` records measured reference boxes used when tuning the page.
- `docs/` — the UI audit report.
- `scripts/` — local static server and visual, beam, performance, and responsive audit tools.
- `out/` — generated static site and audit outputs; it is recreated by the build and is not source code.

## Audit scripts

Run these with the site available at each script's default URL, or set the URL environment variable noted below. They use the installed Playwright browser; image audits also use Sharp.

- `node scripts/visual-diff.mjs` — compares the frozen 1600×900 render with `design/mockup.png` by region; writes `out/current.png`, `out/diff.png`, `out/diff-report.md`, and optional region crops. It reads score comparisons from `scripts/visual-diff-baseline.json`; `scripts/visual-diff-baseline.png` is the image captured when recording that baseline. The script defaults to `http://localhost:3000` (`VISUAL_BASE_URL`). Do not pass `--record-baseline` unless intentionally recording a new baseline; replacement also requires `--force-baseline`.
- `node scripts/beam-audit.mjs [label]` — samples beam rows and compares beam/wisp crops with the mockup; writes a screenshot, row CSV, and Markdown report under `out/beam-audit/`. Defaults to `http://localhost:3001` (`BEAM_BASE_URL`) and `design/mockup.png` (`BEAM_REFERENCE_PATH`).
- `node scripts/perf-audit.mjs` — records render performance cases and writes `out/perf-report.md`. Defaults to `http://localhost:3000` (`VISUAL_BASE_URL`).
- `node scripts/responsive-audit.mjs` — captures viewport layouts and checks responsive invariants; writes captures/contact sheet under `out/responsive/` and reports under `out/responsive-report.md` and `out/responsive/responsive-report.md`. Defaults to `http://127.0.0.1:4173` (`VISUAL_BASE_URL`).

Crystal artwork filenames use `crystal-1.png` through `crystal-5.png`; the same names in `crystals/mobile/` are their mobile variants. Letter artwork filenames identify the letter, with `letter-e-left.png` and `letter-e-right.png` distinguishing the two E assets.

## Scroll camera

Lenis and GSAP ScrollTrigger map the hero's scroll distance to `scrollProgress.current`, from 0 at the overhead view to 1 at the assembled view. Reduced motion fixes progress at 1.

Edit `src/app/letter-poses.ts` to tune each letter's starting translation, rotation and scale. Translation values are relative to the wordmark wrapper and angles are in degrees. Check the result with `?debug=1&p=0.5`; add `&freeze=1` for a frozen shader frame. `?nogl=1` forces the poster fallback. `?debug=1&slow=1` simulates slow frames for the quality guard.

To regenerate the canvas posters, build and start the site, install the Playwright Chromium browser if needed, then run `node scripts/regenerate-posters.mjs` from the project root. Set `POSTER_URL` to use a different preview address. The script replaces the two WebP files in `src/app/assets/` with canvas-only captures at progress 1.
