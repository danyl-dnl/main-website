# Project Cleanup Audit

Read-only audit of the Excel 2026 landing page. No tracked files were changed by the audit. The only permitted new file is this report. Sizes below are bytes unless marked otherwise; generated `out/` was present after the baseline build.

## 1. Baseline

| Check | Result |
|---|---|
| Branch / HEAD | `codex/cinematic-navbar-redesign` / `d4800d9` |
| Initial and final tracked working-tree status | `src/app/globals.css` and `src/app/navbar.tsx` were already modified. No other tracked changes; no commit or stash was made. |
| Package manager | npm 11.21.3; `package-lock.json` is the repository lockfile. |
| Node | v26.15.1 |
| Build | `npm run build` passed (`next build --webpack`); static export routes included `/`, `/_not-found`, `/icon.svg`, and `/opengraph-image.png`. |
| Lint | `npm run lint` completed with 0 errors and 1 warning: `postcss.config.mjs:1`, `import/no-anonymous-default-export`. |
| Framework / UI | Next.js 16.4.6, React and React DOM 19.3.0, TypeScript `^5`, Tailwind CSS 4.3.3. |
| Build artifacts | `out/` (4,454,608 bytes), `next-env.d.ts` (288 bytes), and `tsconfig.tsbuildinfo` (105,420 bytes) are ignored/generated. `out/` is needed by this repository’s `npm start`; the other two can be regenerated. |

The entry route is `src/app/page.tsx`. Its scene is an inline WebGL2/GLSL shader in the page component, combined with imported textures, React components and CSS. There is no external shader file or imported Three.js/GSAP/motion package in the current dependency graph.

### A. KEEP — needed for build or runtime

| Path | Size | Referenced by / reason |
|---|---:|---|
| `src/app/page.tsx` | 56,021 | App Router home route; canvas shader, scene orchestration, hero and content sections. |
| `src/app/navbar.tsx` | 9,428 | Imported by `page.tsx`; navigation and menu behavior. This file has pre-existing user edits. |
| `src/app/crystals.tsx` | 8,125 | Imported by `page.tsx`; renders desktop and mobile crystal sets. |
| `src/app/excel-wordmark.tsx` | 13,696 | Imported by `page.tsx`; renders the five letter assets and strings. |
| `src/app/scene-layout.ts` | 336 | Imported by page and navbar for shared scene sizing/layout. |
| `src/app/layout.tsx` | 1,047 | Root App Router layout; metadata, local fonts and global CSS. |
| `src/app/globals.css` | 21,145 | Imported by root layout; Tailwind import and site-wide component/scene styling. Pre-existing user edits. |
| `src/app/icon.svg` | 470 | Next App Router icon convention; exported at `/icon.svg`. |
| `src/app/opengraph-image.png` | 734,367 | Next App Router Open Graph image convention; exported as `/opengraph-image.png`. |
| `src/app/assets/clouds.webp` | 840,824 | Imported in `page.tsx`, uploaded as shader texture. |
| `src/app/assets/text.webp` | 546,236 | Imported in `page.tsx`, used as shader texture for the floor reflection. |
| `src/app/assets/crystals/C1.png`, `C2.png`, `C3.png`, `C4.png`, `C5.png` | 52,351 total | All imported by `crystals.tsx` for desktop crystal renders. |
| `src/app/assets/crystals/mobile/C1.png`, `C2.png`, `C3.png`, `C4.png`, `C5.png` | 72,817 total | All imported by `crystals.tsx` for the mobile composition. |
| `src/app/assets/letters/E1.png`, `X.png`, `C.png`, `E2.png`, `L.png` | 1,018,695 total | All imported by `excel-wordmark.tsx`; each is a separate letter image. |
| `src/app/fonts/geist-latin.woff2`, `geist-mono-latin.woff2` | 52,396 total | Loaded through `next/font/local` in `layout.tsx` and exposed as CSS variables. |
| `scripts/serve-static.mjs` | 1,966 | `npm start` entry; serves static files from `out/`. |
| `out/` | 4,454,608 | Generated static export consumed by `npm start` and deployment. Regenerate with `npm run build`; do not remove if the static server is running. |
| `next-env.d.ts` | 288 | Generated Next type declarations included by `tsconfig.json`; Next regenerates it. |

### B. LIKELY UNUSED — not required by the deployed site, retain pending intent

| Path | Size | Referenced by / reason |
|---|---:|---|
| `UI_AUDIT_REPORT.md` | 24,258 | Design/audit reference only, not imported by site or build. Documents current asset usage but has old `.png` names for cloud/text layers. |
| `audit/REPORT.md` | 32,855 | Historical audit document; describes an older implementation and references assets/files that no longer exist under those names. |
| `design/mockup.png` | 190,561 | Design reference used by audit scripts and reports, not site runtime. |
| `design/mockup-measured.png` | 1,132,242 | Measurement reference used by `scripts/visual-diff.mjs`; not site runtime. |
| `design/clouds.png` | 1,272,500 | Design/reference source; no app import. Current runtime cloud comes from `src/app/assets/clouds.webp`. |
| `src/app/assets/logo.png` | 105,102 | No current code reference. Current nav star is inline SVG. Historical audit docs mention it, so preserve until confirmed obsolete. |
| `scripts/beam-audit.mjs`, `perf-audit.mjs`, `responsive-audit.mjs`, `visual-diff.mjs` | 77,990 total | Manually invoked audit tools, not package lifecycle/build commands. They need Playwright; the visual/beam/responsive scripts also use Sharp. Keep if these checks are still used. |
| `scripts/visual-diff-baseline.json` | 3,855 | Read by `visual-diff.mjs`; audit baseline input, not deployed runtime. |
| `scripts/visual-diff-baseline.png` | 886,624 | Read by `visual-diff.mjs`; audit baseline input, not deployed runtime. |
| `audit/built-1600x900.png`, `audit/built-1920x1080.png`, `audit/built-1366x768.png`, `audit/built-390x844.png` | 3,005,393 total | Linked from `audit/REPORT.md`; historical captures only. |
| `audit/overlay.png`, `audit/side-by-side.png` | 3,150,612 total | Linked from `audit/REPORT.md`; historical comparison outputs only. |

### C. SAFE TO REMOVE — clearly generated clutter or unused starter assets

| Path | Size | Referenced by / reason |
|---|---:|---|
| `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg` | 3,314 total | No code references found; default Next starter artwork. None is needed for the current icon or OG routes. |
| `.DS_Store`, `design/.DS_Store` | 14,344 total | Finder metadata; ignored and not used by build/runtime. |
| `tsconfig.tsbuildinfo` | 105,420 | TypeScript incremental-build cache; ignored and regenerated. |
| Historical audit experiment captures listed below | 20,705,017 total | Not referenced by source, scripts, or audit Markdown as file links. These are generated intermediate screenshots; remove only if their history is no longer useful. |

Unreferenced `audit/` experiment captures (exact paths):

`audit/fix-pass-beam-compare.png`, `audit/fix-pass-floor-compare.png`, `audit/fix-pass-rf-compare.png`, `audit/fix-pass-strings-compare.png`, `audit/fix-pass-strings.png`, `audit/fix-pass.png`, `audit/fix-pass2-e2-strings-compare.png`, `audit/fix-pass2-rf-compare.png`, `audit/fix-pass2-shadow-compare.png`, `audit/fix-pass2.png`, `audit/stage1-1366x768.png`, `audit/stage1-1920x1080.png`, `audit/stage1-390x844.png`, `audit/stage1-overlay.png`, `audit/stage1.png`, `audit/stage2-1366x768.png`, `audit/stage2-1920x1080.png`, `audit/stage2-390x844.png`, `audit/stage2-overlay.png`, `audit/stage2.png`, `audit/stage3-1366x768.png`, `audit/stage3-1920x1080.png`, `audit/stage3-390x844.png`, `audit/stage3-letters-before-after.png`, `audit/stage3-overlay.png`, `audit/stage3.png`, `audit/stage4-beam-compare.png`, `audit/stage4-floor-compare.png`, `audit/stage4-overlay.png`, `audit/stage4.png`, `audit/stage5-cloud-compare.png`, `audit/stage5.png`.

### D. DON'T TOUCH — configuration, project instructions and tooling

| Path | Size | Referenced by / reason |
|---|---:|---|
| `package.json` | 659 | Package metadata, dependencies and `dev`/`build`/`start`/`lint` commands. |
| `package-lock.json` | 235,460 | npm dependency lockfile. |
| `next.config.ts` | 297 | Static export and CSS loader configuration. |
| `postcss.config.mjs` | 70 | Tailwind PostCSS integration. |
| `eslint.config.mjs` | 465 | ESLint configuration. |
| `tsconfig.json` | 670 | TypeScript and Next configuration. |
| `.gitignore` | 480 | Excludes generated output, secrets/env files, dependencies and caches. |
| `AGENTS.md` | 679 | Repository-specific Next.js instructions. |
| `README.md` | 12 | Project identifier only; not runtime. Preserve as project documentation unless replaced deliberately. |

`node_modules/`, `.next/`, and `.git/` are excluded by the requested scope. `.env*`, `.vercel/`, logs and `out/` are ignored by `.gitignore`; the build output is present locally but is not tracked.

## 2. Dependency findings

Manual import/config tracing was used; neither `depcheck` nor `knip` is installed. This can miss runtime-computed imports and tool/plugin discovery. No dependencies were installed for the audit.

| Package | Unused? | Evidence / limits |
|---|---|---|
| `next` | No | App Router, Next metadata, `next/image`, local font loader, and build/config. |
| `react`, `react-dom` | No | Used by app components and Next runtime. |
| `@tailwindcss/postcss` | No | Referenced by `postcss.config.mjs`. |
| `@tailwindcss/turbopack` | No | Referenced by `next.config.ts` for the configured Turbopack CSS loader. Build uses webpack; retain for the configured dev/Turbopack path. |
| `tailwindcss` | No | Imported in `src/app/globals.css`. |
| `typescript` | No | TypeScript source/config and Next build type-checking. |
| `eslint`, `eslint-config-next` | No | Lint script and `eslint.config.mjs`. |
| `@types/node`, `@types/react`, `@types/react-dom` | Not shown unused | Type packages support TypeScript, Next and Node-based audit scripts; exact transitive type needs are not reliably inferred by simple textual import search. |
| `playwright` | No, script-only | Imported by the four manual browser audit scripts. Not needed by the deployed site. Can be reconsidered only if those scripts are retired. |
| `sharp` | No, script-only | Imported by `visual-diff.mjs`, `beam-audit.mjs`, and `responsive-audit.mjs` for image measurement/composition. Not needed by deployed site. |

No `three`, `gsap`, `motion`, or `framer-motion` dependencies are declared or imported. The current visual scene uses inline WebGL/GLSL plus CSS/React.

## 3. Asset findings

### References and dynamic paths

- Static imports account for all live visual assets: `page.tsx` imports `clouds.webp` and `text.webp`; `crystals.tsx` imports all 10 desktop/mobile crystal PNGs; `excel-wordmark.tsx` imports all five letter PNGs; `layout.tsx` loads both local WOFF2 fonts.
- `src/app/icon.svg` and `src/app/opengraph-image.png` are discovered by Next’s App Router file conventions.
- The shader is embedded in `src/app/page.tsx`; no external GLSL or shader file was found.
- No dynamically constructed asset pathname was found in app code. The `img.src = src` at `page.tsx` receives statically imported texture URLs. Audit scripts build output screenshot names dynamically; they are generated artifacts, not app assets. `serve-static.mjs` derives the `out/` directory from `import.meta.url` and maps request paths to exported files.
- `layout.tsx` has `new URL("https://www.excelmec.org")` for metadata base; this is a URL, not a local asset.

### Duplicates and large assets

- SHA-256 comparison found no same-content duplicates in the current source/design/audit files (excluding generated `out/`). The exported `out/` naturally contains byte-identical copies of imported assets, with hashed filenames; these are expected deployment copies.
- No file in `public/` exceeds 500 KB; `public/` is only 3,314 bytes total.
- Current source assets above 500 KB:

| Path | Size | Use / note |
|---|---:|---|
| `src/app/assets/clouds.webp` | 840,824 | Runtime cloud texture; already WebP. Optimize only after visual comparison. |
| `src/app/assets/text.webp` | 546,236 | Runtime floor reflection texture; already WebP. Preserve its alpha/edge quality if optimizing. |
| `src/app/opengraph-image.png` | 734,367 | Social preview image; not a first-screen runtime scene layer. Could be evaluated for a smaller encoded format if metadata quality remains acceptable. |
| `design/clouds.png` | 1,272,500 | Reference/design-only file, not deployed by app. |
| `design/mockup-measured.png` | 1,132,242 | Measurement reference used by visual audit script. |
| `scripts/visual-diff-baseline.png` | 886,624 | Baseline comparison input to visual audit. |
| `audit/` screenshots | 26 screenshots exceed 500 KB; largest is `audit/side-by-side.png` at 2,028,432 | Historical audit outputs, not site assets. Their removal can substantially reduce repository checkout size if retained references are no longer needed. |

The top 20 largest current files (excluding `node_modules/`, `.next/`, `.git/`; includes generated `out/`):

1. `audit/side-by-side.png` — 2,028,432
2. `design/clouds.png` — 1,272,500
3. `audit/stage2-1920x1080.png` — 1,230,519
4. `audit/stage3-1920x1080.png` — 1,222,835
5. `audit/built-1920x1080.png` — 1,222,327
6. `audit/stage1-1920x1080.png` — 1,163,365
7. `design/mockup-measured.png` — 1,132,242
8. `audit/overlay.png` — 1,121,180
9. `audit/stage4-overlay.png` — 1,082,845
10. `audit/stage2-overlay.png` — 1,073,629
11. `audit/stage3-overlay.png` — 1,068,872
12. `audit/stage1-overlay.png` — 1,066,834
13. `audit/stage4.png` — 937,135
14. `audit/built-1600x900.png` — 896,273
15. `audit/stage2.png` — 896,172
16. `audit/stage3.png` — 889,921
17. `scripts/visual-diff-baseline.png` — 886,624
18. `audit/fix-pass.png` — 884,297
19. `audit/fix-pass2.png` — 882,041
20. `audit/stage5.png` — 863,410

### Code and CSS usage

- No app component is obviously unimported: `page.tsx` imports `Navbar`, `Crystals`, `ExcelWordmark`, and scene layout; the root layout and route are framework entry points.
- The `logo.png` file is unreferenced by code. `audit/REPORT.md` references it as part of an older version; `UI_AUDIT_REPORT.md` explicitly says it is not currently used.
- No separate app CSS file is unreferenced. Site styles live in `globals.css`, and Tailwind utility classes are in TSX. A reliable unused-class audit was not run; static text search cannot establish whether globally selected or dynamically generated classes are dead.

## 4. Suspicious items and history

- A targeted scan for common plaintext credential/private-key patterns found no matches. This is not a secret scanner and cannot rule out encoded or unusual secrets.
- No `.env*` file, private key, `out/` file, or `.next/` file is tracked. `.gitignore` excludes env files and build output.
- Git contains 98 commits across available refs. `git count-objects -vH` reports about 1,008 KiB packed object storage. The largest historical blobs are audit images and old design assets; the history scan also found the removed `src/app/assets/text.png` blob (867,538 bytes), which has been replaced in the working tree by `text.webp`. Historical large blobs are not current working-tree clutter; rewriting history is a separate, higher-risk operation.

## 5. Proposed cleanup plan

Review before doing any deletion. Each step should be a separate, reversible change and rerun build/lint where appropriate.

1. **Generated local clutter:** `.DS_Store`, `design/.DS_Store`, `tsconfig.tsbuildinfo`. These are ignored metadata/cache files and regenerate or have no runtime role.
2. **Unused starter art:** `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`. Confirm no external deployment/document links rely on them; no in-repository code references exist.
3. **Historical audit captures:** exact unreferenced paths listed in Category C under `audit/`. Keep the six images linked by `audit/REPORT.md`; update/archive that stale report before removing any linked capture.
4. **Design-only sources:** `design/clouds.png`, `design/mockup.png`, `design/mockup-measured.png`. The audit scripts reference the mockup and measurement image, so removing them also disables those checks. `clouds.png` currently has no code/script reference.
5. **Old asset and audit docs:** `src/app/assets/logo.png`, `audit/REPORT.md`, `UI_AUDIT_REPORT.md`. Retain if the history and notes are useful; the audit report’s filenames and descriptions are partly stale.
6. **Optional tooling retirement:** `scripts/beam-audit.mjs`, `perf-audit.mjs`, `responsive-audit.mjs`, `visual-diff.mjs`, `visual-diff-baseline.json`, and `visual-diff-baseline.png`; if the scripts are removed, review `playwright` and `sharp` together. This removes useful regression/audit tooling, so it is the riskiest working-tree cleanup.
7. **Do not remove the static output while serving:** `out/` is generated, but `npm start` reads directly from it. It can be regenerated with a build before deployment. Keep all imported runtime art, source, Next conventions, package/config files, and lockfile.

## 6. Open questions and assumptions

- Should the historical `audit/` screenshots and audit reports remain as project history, or can they be removed after review?
- Should `design/clouds.png` and `design/mockup-measured.png` be retained as source/reference materials for future visual tuning? Current audit scripts depend on the mockup pair.
- Is `src/app/assets/logo.png` intentionally kept as a historical logo asset, or can it be removed after confirming it is not used outside this repository?
- Are the manual browser/performance/beam audit scripts still part of the desired maintenance workflow? `playwright` and `sharp` are used by those scripts only.
- I treated ignored generated files as candidates, not tracked cleanup changes, and did not inspect or expose any `.env` values.
- Folder sizes at audit time: `audit/` 26,941,936 bytes; `design/` 2,601,451; `public/` 3,314; `scripts/` 970,435; `src/` 3,533,056; generated `out/` 4,454,608. `node_modules/`, `.next/`, and `.git/` are excluded from these project-folder figures.
