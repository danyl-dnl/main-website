# Landing Page Audit Report — Excel vs. Target Mockup

**Audit scope:** Read-only comparison of the built Next.js landing page (`src/app/page.tsx`, `src/app/navbar.tsx`, `src/app/layout.tsx`, `src/app/globals.css`) against [design/mockup.png](file:///Users/danyl/main-website/design/mockup.png) and [design/mockup-measured.png](file:///Users/danyl/main-website/design/mockup-measured.png).

**Captured state (`1600x900`):** Viewport `1600×900`, `deviceScaleFactor = 1`, `scrollX = 0`, `scrollY = 0`, `active = "Home"`, `menuOpen = false`, `document.fonts.ready` resolved, `text.png` uploaded to `uTextTex` (`uHasText = 1.0`), `uTime = 12.0`, `requestAnimationFrame` paused at `uMotion = 2.712s`.

**Visual artifacts generated in `audit/`:**
- [built-1600x900.png](file:///Users/danyl/main-website/audit/built-1600x900.png) — Built desktop capture (`1600×900`, DPR 1)
- [overlay.png](file:///Users/danyl/main-website/audit/overlay.png) — Built (`50%` opacity) overlaid on `design/mockup.png`
- [side-by-side.png](file:///Users/danyl/main-website/audit/side-by-side.png) — Target mockup (left) vs. built (right), `3200×900`
- [built-1920x1080.png](file:///Users/danyl/main-website/audit/built-1920x1080.png), [built-1366x768.png](file:///Users/danyl/main-website/audit/built-1366x768.png), [built-390x844.png](file:///Users/danyl/main-website/audit/built-390x844.png) — Responsive captures

---

## 1. Summary

Overall, the build captures the broad dark magenta/violet mood and central composition (vertical beam, translucent organic crown, tilted chrome `EXCEL` lettering, glowing floor ring, and floor shadow), **but zero target IDs meet the `Match` or `Close` thresholds** on exact geometry and styling: **21 measured IDs are `Off` and 7 are `Missing`** (the 5 floating crystals `C1`–`C5`, the `N3` `"EXCEL"` navbar wordmark, and the `N6` desktop menu button).

### The 5 Biggest Differences
1. **Navbar architecture & assets (`N1`–`N6`):** The mockup has a single full-width rounded frosted-glass capsule (`1142×62`, `y=35`) containing a 4-point star (`N2`), spaced `"EXCEL"` text (`N3`), a glowing pink `"Home"` pill (`N4`), Title-Case links (`N5a`–`N5c`), and a circular 3-line menu button (`N6`). The build splits this into a transparent outer wrapper with an unrelated 3D ribbon `logo.png` (`"EXCEL 2026 | INSPIRE | INNOVATE | ENGINEER"`) floating bare on the left, a small chamfered hexagonal center box (`525×44`) with uppercase `Arial` text, diamond `◆` separators, a `1px` bottom underline on `HOME` instead of a pill, and no right menu button on desktop.
2. **Hero wordmark & floor vertical alignment (`E1`–`L`, `RG`, `SH`, `FL`):** The built `EXCEL` `<Image>` is centered vertically at `50%` (`y=320.6..579.4`, `w=720`), placing it **51–86px higher** and **~115px wider** (core `476..1140` vs `508..1113`) than the mockup (`y=421..590`). Simultaneously, `CONFIG.horizon = 0.28` / `cameraHeight = 0.085` raises the floor ring `RG` (`cy=725.5` vs `784`, `-58.5px`) and floor horizon (`y=648` in shader / visible `~705` vs `750`).
3. **5 hanging crystals + cords (`C1`–`C5`) are completely missing, and logo strings are wrong:** None of the five faceted polyhedron crystals or their top-edge cords exist. For the logo strings, the mockup shows **8 thin vertical strings** from `y≈330` at `x≈528, 586, 620, 852, 893, 1012, 1040, 1069`; the shader instead draws **4 thick pink/violet glowing strands** (2 full, 2 snapped/broken mid-air) only on `E1` (`x≈521, 573`) and `L` (`x≈1041, 1077`).
4. **Clouds/petals shape, height, and layer order (`CL` vs `BM`):** The mockup features painterly turbulent crimson/blue-violet/white-violet cloud ridges (`y=97..384`) intersected in front by bright vertical beam streaks (`x≈832` core). The build renders 9 symmetrical smooth botanical `petal()` blades whose outer tips shoot up to `y=15` (past the navbar) and dip down to `y=405` (touching `EXCEL`), and composites them **in front of** the beam (`1 - lMask * 0.82`), hiding 82% of the beam behind the crown.
5. **Floor detail & shadow distortion (`FL`, `SH`, `RG`, `RF`, `BM`):** The mockup floor has crisp concentric engraved rings, rich specular reflections, and strong teal/cyan edge veins; the shader explicitly removed the outer floor rings (`page.tsx:309`), looks diffuse/matte with dim edge veins, and stretches the `EXCEL` floor shadow `SH` to `w=1047px` (`h=39px`) instead of `720×70`. The beam `BM` lacks the sharp offset core (`x=832`) and adds unrequested static circular dust dots (`page.tsx:396-406`).

---

## 2. Component Inventory

### Framework, Libraries, Fonts & Run Commands
- **Framework:** Next.js `16.4.6` (App Router, static export configured via `output: "export"` and `images: { unoptimized: true }` in [next.config.ts](file:///Users/danyl/main-website/next.config.ts#L3-L7)), Turbopack CSS loader (`@tailwindcss/turbopack` `4.3.3`).
- **UI & Styling:** React `19.3.0`, React DOM `19.3.0`, TypeScript `^5`, Tailwind CSS `4.3.3` ([globals.css](file:///Users/danyl/main-website/src/app/globals.css#L1)). No 3D/animation libraries (no Three.js, GSAP, or Framer Motion).
- **Fonts:** `Geist` and `Geist_Mono` configured via `next/font/google` in [layout.tsx](file:///Users/danyl/main-website/src/app/layout.tsx#L2-L13), **but unused in practice** because [globals.css](file:///Users/danyl/main-website/src/app/globals.css#L22-L26) overrides `body { font-family: Arial, Helvetica, sans-serif; }` and no element applies `font-sans` or `font-mono`. Chrome `document.fonts` reports all `Geist` / `Geist Mono` faces as `status: "unloaded"`.
- **Run commands:** `npm run dev` (dev server, verified running on `http://localhost:3000`), `npm run build` (static export), `npm run start`, `npm run lint`.

### Components
| Component / File | What it renders | How it renders |
|---|---|---|
| `RootLayout` — [layout.tsx](file:///Users/danyl/main-website/src/app/layout.tsx#L20-L29) | `<html>` & `<body>` shell with Geist font variables and dark background from [globals.css](file:///Users/danyl/main-website/src/app/globals.css#L15-L26) | HTML/CSS (`Arial, Helvetica, sans-serif`, `#0a0a0a` bg under dark `prefers-color-scheme`) |
| `Page` — [page.tsx](file:///Users/danyl/main-website/src/app/page.tsx#L623-L771) | Full-viewport `#000` `<main>` containing `<canvas>`, `<Navbar />`, and centered `EXCEL` `<Image>` | HTML/CSS + raw **WebGL2 GLSL ES 3.00 fragment shader** on a full-screen triangle (`canvas` 1600×900) + `next/image` PNG (`text.png`) |
| WebGL2 Shader (`FRAG`) — [page.tsx](file:///Users/danyl/main-website/src/app/page.tsx#L26-L585) | Floor (`FL`), inner pool ring (`RG`), floor spill, perspective `text.png` shadow (`SH`), vertical rays (`BM`), smoke (`RF`), dust dots, 9 `petal()` clouds (`CL`), 4 hanging strands, bloom & horizon haze | Procedural GLSL fragment shader (FBM / ridged noise, analytic ray/petal/ellipse math, `uTextTex` texture lookup for shadow) |
| `Navbar` — [navbar.tsx](file:///Users/danyl/main-website/src/app/navbar.tsx#L9-L164) | Desktop (`md:flex`) left `logo.png` link, center chamfered pill with 4 nav buttons (`Home`, `About`, `Explore`, `Contact`) + `◆` separators + active underline, right spacer; Mobile (`md:hidden`) chamfered bar + diamond toggle + dropdown | HTML/CSS (`clip-path` polygon, `backdrop-blur-md`, linear gradient, `box-shadow`) + `next/image` PNG (`logo.png`) |

### Assets
| File | Pixel Size | File Size | Transparency | Visible Bounds (excl. padding) | Where Used |
|---|---|---|---|---|---|
| [logo.png](file:///Users/danyl/main-website/src/app/assets/logo.png) | `479×521` | `105,102 B` | Yes (`RGBA`, alpha `0..255`) | `x=120, y=80, w=240, h=351` (swirl `240×285`, `"EXCEL 2026"` `227×26`, tagline `226×16`; 50% horizontal padding) | [navbar.tsx](file:///Users/danyl/main-website/src/app/navbar.tsx#L5) (desktop L27, mobile L110) |
| [text.png](file:///Users/danyl/main-website/src/app/assets/text.png) | `2092×752` | `867,538 B` | Yes (`RGBA`, alpha `0..255`) | `alpha>=1`: `x=35, y=0, w=2057, h=752`; `alpha>=10`: `x=57, y=10, w=2024, h=708` | [page.tsx](file:///Users/danyl/main-website/src/app/page.tsx#L4) (WebGL `uTextTex` L689 & hero `<Image>` L755) |
| [favicon.ico](file:///Users/danyl/main-website/src/app/favicon.ico) | `48×48` | `15,086 B` | Yes (`RGBA`) | `0,0,48,48` | Next.js App Router default icon |
| `public/{file,globe,next,vercel,window}.svg` | — | `128–1,375 B` | Vector SVG | — | **Unused** starter files |

### Animations
| What moves | Trigger | Duration / Rate | Easing | Code |
|---|---|---|---|---|
| Petals (`CL`): tilt oscillation, arch breathing, vertical/horizontal undulation & domain warp | Automatic on mount (`requestAnimationFrame` -> `uMotion`) | Continuous; tilt period `2π/0.65 ≈ 9.67s`, arch period `2π/0.55 ≈ 11.37s`, warp drift `0.05–0.06/s` | Sinusoidal (`sin`/`cos`) + linear drift | [page.tsx](file:///Users/danyl/main-website/src/app/page.tsx#L122-L158) |
| Light beam (`BM`): vertical shimmer across 5 noise ray octaves | Automatic on mount (`uMotion`) | Continuous; `yDrift` `0.12/s` × octave speeds `0.30–0.55` | Linear | [page.tsx](file:///Users/danyl/main-website/src/app/page.tsx#L364-L370) |
| Hanging strands: lateral sway & vertical ripple | Automatic on mount (`uMotion`) | Continuous; sway period `2π/0.55 ≈ 11.42s`, ripples `0.6–1.2 rad/s` | Sinusoidal (`sin`) | [page.tsx](file:///Users/danyl/main-website/src/app/page.tsx#L511-L560) |
| Floor (`FL`): static (`uTime` pinned to `CONFIG.seed = 12.0`) | None (frozen) | — | — | [page.tsx](file:///Users/danyl/main-website/src/app/page.tsx#L697) |
| Nav button text color | Hover / click (`setActive`) | `200ms` (desktop), `150ms` default (mobile dropdown) | CSS `transition-colors` (`cubic-bezier(0.4, 0, 0.2, 1)`) | [navbar.tsx](file:///Users/danyl/main-website/src/app/navbar.tsx#L54) |

---

## 3. Target Verification & Comparison Table (`1600×900`)

### Target Mockup Verification Notes
Checking the prompt's target table against [design/mockup.png](file:///Users/danyl/main-website/design/mockup.png) and [design/mockup-measured.png](file:///Users/danyl/main-website/design/mockup-measured.png):
- **N1, N2, N3, N4, N5a–c, N6, RG, SH:** Pixel checks match the table within `0–2px`. Note that in `mockup-measured.png`, the green `N5` label draws one combined box (`x=737..998`) across `About`, `Explore`, `Contact`, whereas the table lists `N5a`, `N5b`, `N5c` individually (accurate to the letter bounds).
- **CL:** Faintest left smoky edge extends ~7px further left (`x≈377` at `>35` brightness) and `y≈95..395`.
- **BM:** Core streak column matches `x=674..928` (`w=254`); faint outer vertical rays reach `x≈619..999` (`w≈380`) and descend slightly past `y=785` to the bottom of `RG` (`y=798`). Brightest core pixel verified at `x=831..832`.
- **C1–C5:** Target boxes sit tightly on the main polyhedron faces and omit `4–11px` of corner tips/outer glow (`C1` `98,128,112,112`; `C4` `1375,225,105,116`).
- **FL:** Outer faint floor glow begins around `y=750`, while the crisp back rim/color veins on the left/right edges (`>20` brightness) begin at `y=758..774`.
- **Cords & Layer Order:** Verified crystal cords at `x=157` (`C1`), `329` (`C2`), `261` (`C3`), `1434` (`C4`), `1300` (`C5`). Note one layer-order subtlety in `design/mockup.png`: **the central bright streaks of `BM` pass visibly *in front of* the bright inner fold of `CL`** (rather than strictly behind `CL`), and `BM` extends in front of the rear half of `FL` down to `RG`. Also, cords of `C2`, `C3`, `C5` pass behind `N1`, confirming `N1` is the topmost layer.

### Measured Comparison Table
*(Status thresholds: **Match** = ≤8px pos & ≤5% size [navbar/text: ≤2px]; **Close** = ≤24px & ≤15%; **Off** = beyond; **Missing** = not built. Method noted per row.)*

| ID | Target `x,y,w,h` | Actual `x,y,w,h` | Difference (`Δx, Δy, Δw, Δh`) | Status | File:Line | How to fix |
|---|---|---|---|---|---|---|
| **N1** | `230, 35, 1142, 62` | Wrapper `160, 28, 1280, 80` (DOM)<br>Visible pill `546.2, 46, 525.2, 44` (DOM) | Pill: `+316.2, +11, -616.8 (-54.0%), -18 (-29.0%)` | **Off** (DOM) | [navbar.tsx:14-44](file:///Users/danyl/main-website/src/app/navbar.tsx#L14-L44) | Make `<nav>` a single `w-[1142px] h-[62px]` (`71.4%`) `rounded-full` glass capsule at `top-[35px]` without `clipPath` |
| **N2** | `265, 50, 33, 32` | DOM `176, 28, 73.6, 80`<br>Visible `194.4, 40.3, 36.9, 53.9` | Visible: `-70.6, -9.7, +3.9 (+11.8%), +21.9 (+68.4%)` | **Off** (DOM + asset alpha) | [navbar.tsx:26-31](file:///Users/danyl/main-website/src/app/navbar.tsx#L26-L31) | Replace `logo.png` with 33×32 SVG 4-point concave star inside capsule at `x=265, y=50` |
| **N3** | `322, 59, 71, 14` | — *(tiny raster inside `logo.png`)* | Not built as wordmark | **Missing** (visual) | [navbar.tsx:21-32](file:///Users/danyl/main-website/src/app/navbar.tsx#L21-L32) | Add `"EXCEL"` text span (`uppercase tracking-[0.3em] text-[14px] font-light`) at `x=322, y=59` |
| **N4** | `616, 46, 90, 38` | DOM btn `574.2, 56, 78.6, 24`<br>Underline `582.2, 83, 62.6, 1` | Btn: `-41.8, +10, -11.4 (-12.7%), -14 (-36.8%)` | **Off** (DOM) | [navbar.tsx:51-72](file:///Users/danyl/main-website/src/app/navbar.tsx#L51-L72) | Render `90×38` `rounded-full` pill with pink gradient, border, outer glow, and `"Home"` Title Case |
| **N5a** | `737, 58, 42, 15` | DOM `682.5, 56, 86.6, 24`<br>Text pixels `699, 63, 51, 9` | Text: `-38, +5, +9 (+21.4%), -6 (-40.0%)` | **Off** (DOM + pixels) | [navbar.tsx:51-60](file:///Users/danyl/main-website/src/app/navbar.tsx#L51-L60) | Remove `uppercase`, `tracking-[0.22em]`, `◆` separators; use ~`15px` Title Case at `x=737, y=58` |
| **N5b** | `834, 58, 53, 15` | DOM `798.8, 56, 107.2, 24`<br>Text pixels `816, 63, 71, 9` | Text: `-18, +5, +18 (+34.0%), -6 (-40.0%)` | **Off** (DOM + pixels) | [navbar.tsx:51-60](file:///Users/danyl/main-website/src/app/navbar.tsx#L51-L60) | Same as `N5a`, positioned at `x=834, y=58` |
| **N5c** | `943, 58, 55, 15` | DOM `935.8, 56, 107.6, 24`<br>Text pixels `953, 63, 71, 9` | Text: `+10, +5, +16 (+29.1%), -6 (-40.0%)` | **Off** (DOM + pixels) | [navbar.tsx:51-60](file:///Users/danyl/main-website/src/app/navbar.tsx#L51-L60) | Same as `N5a`, positioned at `x=943, y=58` |
| **N6** | `1309, 46, 36, 36` | — *(empty `w-14` div on desktop)* | Not built on desktop | **Missing** (DOM) | [navbar.tsx:88](file:///Users/danyl/main-website/src/app/navbar.tsx#L88) | Replace right spacer with `36×36` `rounded-full` button with 3 centered `16px` lines at `x=1309, y=46` |
| **CL** | `384, 97, 859, 287` | `367, 15, 844, 390` (pixels `>25`) | `-17, -82, -15 (-1.7%), +103 (+35.9%)` | **Off** (pixels) | [page.tsx:13-16, 423-491](file:///Users/danyl/main-website/src/app/page.tsx#L423-L491) | Replace/reshape petals into lower, wider turbulent wing clouds (`y=97..384`), composite beam streaks over center |
| **BM** | `674, 0, 254, 785` | `691, 0, 209, 725` (mid-beam `>25`; spine `x=805`) | `+17, 0, -45 (-17.7%), -60 (-7.6%)` | **Off** (pixels + shader) | [page.tsx:358-421](file:///Users/danyl/main-website/src/app/page.tsx#L358-L421) | Lower `poolY` to `y≈785`, widen core streak column to `254px`, offset brightest spine to `x≈832`, remove dust dots |
| **RF** | `778, 620, 102, 132` | `725, 540, 150, 175` (pixels `>55`) | `-53, -80, +48 (+47.1%), +43 (+32.6%)` | **Off** (pixels + visual) | [page.tsx:384-393](file:///Users/danyl/main-website/src/app/page.tsx#L384-L393) | Shift smoke puff down to `y=620..752`, tighten width to `~102px`, sculpt sharper inverted cloud silhouette |
| **E1** | `508, 421, 135, 132` | Core `476.1, 335.4, 140.1, 182.8`<br>(with glow: `464.8, 326.8, 151.4, 191.7`) | Core: `-31.9, -85.6, +5.1 (+3.8%), +50.8 (+38.5%)` | **Off** (DOM + asset alpha) | [page.tsx:754-768](file:///Users/danyl/main-website/src/app/page.tsx#L754-L768) | Move/scale `text.png` container down & slightly smaller (`w≈636px`, `top≈54.5%`) to align `E1`–`L` |
| **X** | `658, 444, 128, 124` | Core `616.2, 389.8, 145.6, 124.9` | `-41.8, -54.2, +17.6 (+13.7%), +0.9 (+0.7%)` | **Off** (DOM + asset alpha) | [page.tsx:754-768](file:///Users/danyl/main-website/src/app/page.tsx#L754-L768) | Same hero `<Image>` scale & vertical offset fix |
| **C** | `785, 473, 104, 86` | Core `761.8, 422.5, 125.3, 106.0` | `-23.2, -50.5, +21.3 (+20.5%), +20.0 (+23.3%)` | **Off** (DOM + asset alpha) | [page.tsx:754-768](file:///Users/danyl/main-website/src/app/page.tsx#L754-L768) | Same hero `<Image>` scale & vertical offset fix |
| **E2** | `900, 443, 103, 128` | Core `887.1, 383.6, 121.8, 130.8` | `-12.9, -59.4, +18.8 (+18.3%), +2.8 (+2.2%)` | **Off** (DOM + asset alpha) | [page.tsx:754-768](file:///Users/danyl/main-website/src/app/page.tsx#L754-L768) | Same hero `<Image>` scale & vertical offset fix |
| **L** | `1018, 498, 95, 92` | Core `1008.9, 429.7, 130.8, 126.0` | `-9.1, -68.3, +35.8 (+37.7%), +34.0 (+37.0%)` | **Off** (DOM + asset alpha) | [page.tsx:754-768](file:///Users/danyl/main-website/src/app/page.tsx#L754-L768) | Same hero `<Image>` scale & vertical offset fix (`text.png` `L` is also taller than mockup) |
| **C1** | `99, 132, 102, 108` | — | Not built | **Missing** (visual) | — | Add crystal asset/mesh + vertical cord at `x=157` |
| **C2** | `304, 204, 42, 42` | — | Not built | **Missing** (visual) | — | Add crystal asset/mesh + vertical cord at `x=329` |
| **C3** | `244, 356, 35, 37` | — | Not built | **Missing** (visual) | — | Add crystal asset/mesh + vertical cord at `x=261` |
| **C4** | `1386, 236, 94, 103` | — | Not built | **Missing** (visual) | — | Add crystal asset/mesh + vertical cord at `x=1435` |
| **C5** | `1280, 378, 42, 46` | — | Not built | **Missing** (visual) | — | Add crystal asset/mesh + vertical cord at `x=1300` |
| **RG** | `674, 771, 254, 27` | `676, 714, 249, 23` (pixels `>200`; math `678.5, 715.4, 243, 21`) | `+2, -57, -5 (-2.0%), -4 (-14.8%)` | **Off** (pixels + shader) | [page.tsx:8-9, 310-316](file:///Users/danyl/main-website/src/app/page.tsx#L310-L316) | Lower `horizon` / `cameraHeight` so `poolY` lands at `y=784` (`(1 - 784/900) = 0.129`) |
| **SH** | `470, 792, 720, 70` | `353, 730, 1047, 39` (projected mask `alpha>=60`) | `-117, -62, +327 (+45.4%), -31 (-44.3%)` | **Off** (pixels + shader) | [page.tsx:331-347](file:///Users/danyl/main-website/src/app/page.tsx#L331-L347) | Reduce `txScale` (`0.80 -> ~0.48`), increase vertical depth range (`0.34 -> ~0.55`), shift below `y=792` |
| **FL** | `0, 750, 1600, 150` | `0, 705, 1600, 195` (pixels `>15`; `uHorizon` at `y=648`) | `0, -45, 0 (0.0%), +45 (+30.0%)` | **Off** (pixels + shader) | [page.tsx:8-9, 243-355](file:///Users/danyl/main-website/src/app/page.tsx#L243-L355) | Lower `uHorizon` (`0.28 -> ~0.18`), restore concentric floor `ring()` grooves, boost cyan side veins & gloss |

*Note on `E1`–`L` layout & DOM box:* The `hero-excel-img` DOM container is `440, 320.59, 720, 258.81` (`cx=800, cy=450`); inside it, `text.png` preserves the separated, tilted letter baseline dropping toward the right (`E1` `cy=426.8` down to `L` `cy=492.7`), closely matching the mockup's letter shapes and tilt angles, just shifted up and scaled ~11% wider (`664px` core span vs `605px` in mockup).

---

## 4. Style Differences per Element

*(Hex values sampled directly from `design/mockup.png` and `audit/built-1600x900.png` — median lit pixel / peak.)*

| Element | Target Mockup Style | Built Style | Key Differences |
|---|---|---|---|
| **Background** | Pure/near-pure black `#000000`–`#010101` | `#000000` (`main` + shader `vec3(0.0)`) | **Matches** (near-zero difference; `#020103` faint haze just above floor). |
| **N1 (Navbar container)** | `border-radius: 9999px` pill, dark translucent `#050306` (`#110a11` peak), thin `1px` border `#231c23`, frosted `backdrop-filter` blur letting beam show through | Octagonal `clip-path: polygon(12px 0%, ...)` center-only box (`border-radius: 0px`), `backdrop-filter: blur(12px)`, gradient `#0a040e`–`#1c0a20` (`#413544` over beam), inset top/bottom box-shadow, no side border | Full-width rounded capsule replaced by small polygonal center box; beam does not blur behind logo/menu because they sit outside the box. |
| **N2 (Icon)** | White-to-pale-pink (`#af99ac` / `#fff4f8`) 4-point concave star | Multi-color 3D infinity ribbon `logo.png` (`#3b1334` / `#f16549` orange-pink) with tiny unreadable `"EXCEL 2026"` text | Completely different brand mark/asset. |
| **N3 (Wordmark)** | Thin uppercase sans `"EXCEL"`, `~0.3em` tracking, light grey (`#5c5c5c` AA / `#ededed` peak) | Not present as DOM text | Missing. |
| **N4 (Active Home)** | Pink gradient pill (`#7d3655` -> `#ffdcf0`), bright pink border, soft outer glow, `"Home"` Title Case white text (`~15px`) | `"HOME"` `12px` `weight: 500` `letter-spacing: 2.64px` (`0.22em`), `Arial, Helvetica, sans-serif`, `#ffffff`, no fill/border/pill — only a `1px` bottom underline (`#f58cc3` gradient, `8px` pink shadow) | Missing pill background, border, and glow; wrong font, size, casing, and tracking. |
| **N5a–N5c (Nav links)** | `"About"`, `"Explore"`, `"Contact"`, `~15px` light sans, Title Case, `#ead6e2` peak, no dividers | `"ABOUT"`, `"EXPLORE"`, `"CONTACT"`, `12px` `weight: 400` `letter-spacing: 2.64px`, `Arial`, `oklab(1 0 0 / 0.55)` (`#9b919c` peak), separated by `8px` `◆` glyphs | Wrong casing (`uppercase`), smaller font (`12px` vs `~15px`), wider tracking (`0.22em`), wrong font family (`Arial` vs clean geometric/Geist), extra `◆` dividers. |
| **N6 (Menu button)** | `36×36` thin circular ring with 3 centered `~16px` lines | Missing on desktop; mobile uses `36×36` **diamond** `clip-path` with 2 lines (`14px` and `10px`) | Missing on desktop; wrong shape & line count on mobile. |
| **CL (Clouds / Petals)** | Turbulent layered ridge sheets: blue-violet left (`#17122f` / `#a088ac`), crimson-pink center (`#3d0b27` / `#ea70a1`), white-violet right (`#573055` / `#ffd7eb`) | 9 smooth botanical `petal()` blades with jade/cyan (`#141c3e`), crimson (`#5c1c45` / `#d47ab7`), indigo-ice (`#392c57` / `#c7c6e5`) rims; lower jade tone injected (`cJade`) | Smooth leaf silhouettes instead of smoky cloud sheets; extra teal/jade color on left; petals occlude beam instead of beam cutting through. |
| **BM (Light beam)** | Dense crisp streaks, core offset right at `x≈832` (`#a36583` / `#f8d0db`), outer violet-magenta streaks (`#2b1122` / `#925277`) | Symmetric centered spine `x≈800` (`#673354` / `#d392c7`), softer diffused curtain (`#702554` / `#fbf9fa` top) + static dot particles | Centered instead of offset right; softer/dimmer core; extra point-dot grid noise. |
| **RF (Cloud in beam)** | Crisp translucent pale-pink inverted cloud (`#985876` / `#ffdcea`) at `y=620..752` | Softer billowing noise smoke (`#653b5e` / `#b699b0`) higher up (`y=540..715`) | Higher, wider, fuzzier, and duller purple-grey. |
| **E1, X, C, E2, L (Hero)** | Chrome/pink metallic (`#60395a` / `#fff7ff`), blade serifs, bright white-pink lens sparkles at left tips; `L` redder (`#5c202e` / `#ffbdda`) with detached tilted base | `text.png` renders the exact same chrome/pink metallic & sparkle style (`#592b50` / `#fdfafb`, `L` `#682a4e` / `#fdfbfc`) | Material & sparkles match closely, though `text.png` `L` is slightly taller/wider and whole wordmark is positioned too high and ~11% too wide. |
| **RG (Base ring)** | Crisp bright white-pink ellipse (`#f1cadc` / `#ffe7fe`), strong specular pool | Softer magenta-white ring (`#d896cd` / `#fefbfd`) | Sits `57px` too high; softer outer rim glow. |
| **FL (Floor) & SH (Shadow)** | Concentric carved rings, glossy reflections, strong cyan/teal veins (`#73c4d9` left, `#ff87c5`+cyan right), bright magenta center (`#c37198` / `#fffbfc`); shadow `SH` crisp & proportional (`720×70`) | Matte nebula marble without outer rings (`#2c0f27` left, `#5f182f` right — cyan veins nearly invisible in static `uTime=12.0` frame; center `#341531` / `#f3d1ee`); shadow `SH` overly wide (`1047px`) & squashed (`39px`) | Missing concentric rings, weak/absent cyan edge veins, darker glossy floor center, distorted shadow aspect ratio. |

---

## 5. Missing vs. Extra Elements

### Missing (in Mockup, Not Built)
1. **5 hanging faceted crystals + top-edge cords (`C1`–`C5`):** All 5 purple/pink polyhedrons (`x=99, 304, 244, 1386, 1280`) and their vertical cords from `y=0`.
2. **Navbar unified rounded glass capsule (`N1`):** Full-width (`1142×62`) pill border/blur enclosing logo, links, and menu button.
3. **Navbar 4-point star (`N2`) & `"EXCEL"` wordmark (`N3`):** Replaced by `logo.png`.
4. **Active `"Home"` glowing pink pill (`N4`):** Replaced by a `1px` underline.
5. **Desktop circular 3-line menu button (`N6`):** Replaced by an empty `56px` `div`.
6. **4 of the 8 logo hanging strings:** Mockup has 8 thin strings (`x≈528, 586, 620, 852, 893, 1012, 1040, 1069`); `C` and `E2` have zero strings in the build.
7. **Concentric engraved floor rings (`FL`):** Explicitly removed in shader (`page.tsx:309`).

### Extra (Built, Not in Mockup)
1. **`logo.png` 3D infinity-ribbon emblem + `"EXCEL 2026 / INSPIRE | INNOVATE | ENGINEER"` subtext** ([navbar.tsx:27](file:///Users/danyl/main-website/src/app/navbar.tsx#L27)).
2. **Chamfered hexagonal polygon nav bar + `◆` diamond separators + `1px` active underline** ([navbar.tsx:38-79](file:///Users/danyl/main-website/src/app/navbar.tsx#L38-L79)).
3. **Two short "snapped/broken" glowing strands** above `E1` (`x≈573`) and `L` (`x≈1041`) ([page.tsx:539-562](file:///Users/danyl/main-website/src/app/page.tsx#L539-L562)).
4. **Static circular dust particles** inside the lower beam ([page.tsx:396-406](file:///Users/danyl/main-website/src/app/page.tsx#L396-L406)).
5. **Continuous idle animation** (swaying petals, shimmering beam, swaying strands) — mockup is static, though subtle ambient motion is normal if intended.
6. **Next.js DevTools `N` badge** in bottom-left (`dev` mode artifact only; disappears in `next build` production export).

---

## 6. Responsiveness (`1920×1080`, `1366×768`, `390×844`)

- **`1920×1080`** ([built-1920x1080.png](file:///Users/danyl/main-website/audit/built-1920x1080.png)):
  - **Proportion mismatch (clamping):** `hero-excel-img` hits `max-w-[720px]` (`600, 410.59, 720, 258.81`), shrinking to `37.5%` of viewport width instead of `48%` (`921.6px`), while the shader petals (`uLeafWidth: 0.54`) scale to `54%` of the wider canvas. Similarly, `header` caps at `1280px` (`x=320..1600`, `66.7%` width), leaving wide `320px` side margins. No clipping or overlap, though `logo.png` (`73.6×80`) subtext remains tiny (`~4px`).
- **`1366×768`** ([built-1366x768.png](file:///Users/danyl/main-website/audit/built-1366x768.png)):
  - **Vertical overlap / tight crowding:** `hero-excel-img` (`355.16, 266.16, 655.67, 235.69`) extends up to `y=266`, and `E1`/`C`/`E2` touch/overlap the bottom of the lowest pink petal (`~41%` of `768` = `y≈315`). Near the top, the outer blue petal tips (`y≈13..75`) pass directly behind the chamfered edges of `desktop-nav-pill-box` (`429.17, 46, 525.22, 44`), while `header` (`1280px`) spans `93.7%` of the viewport width.
- **`390×844`** ([built-390x844.png](file:///Users/danyl/main-website/audit/built-390x844.png)):
  - **Horizontal clipping on floor & shadow:** Narrow aspect (`0.462`) sets `ax = 0.964`, cropping both the outer left/right edges of the `EXCEL` floor shadow (`SH`) and pushing the outer floor veins (`FL`) off-screen at `x=0` and `x=390`.
  - **Strand-to-petal disconnect:** Because `EXCEL` (`31.2, 363.13, 327.59, 117.75`) stays vertically centered while the petals sit higher (`y≈150..300`), a `~60px` gap opens up; the left long hanging strand (`x≈66`) fades in barely touching/below the curled outer blue petal tip rather than emerging from inside the crown.
  - **Illegible mobile logo text:** `logo.png` shrinks to `40.44×44` (`x=31.7, y=24`), making the baked-in `"EXCEL 2026 / INSPIRE | INNOVATE | ENGINEER"` text `~2px` tall and unreadable.

---

## 7. Verdict per Component

| Component | Verdict | Reason |
|---|---|---|
| `RootLayout` & `globals.css` | **Adjust values** | `body { font-family: Arial, ... }` prevents `Geist` from loading/rendering; metadata still says `"Create Next App"`. |
| `Navbar` (`navbar.tsx`) | **Rebuild** | Layout, shape (chamfered box vs full-width rounded glass capsule), active pill (`N4`), typography/casing (`N5`), missing wordmark (`N3`), missing desktop menu button (`N6`), and `logo.png` (`N2`) all diverge from the target. |
| `logo.png` | **Replace asset** | Wrong logo for the mockup's 4-point star (`N2`), 50% horizontal transparent padding, and contains tiny baked-in text illegible at navbar sizes. |
| `text.png` (`E1`–`L`) | **Keep asset, adjust placement/scale** (or trim `L` slightly) | Chrome/pink material, bevels, tilted baseline, and sparkles closely match the mockup; only its DOM vertical center (`50%` -> `~54.5%`) and width (`720px` -> `~636px` at 1600w, proportional `vw` without `720px` cap) need adjustment. |
| Shader: Background & Floor (`FL`, `RG`, `SH`) | **Adjust values + restore rings** | Lower `CONFIG.horizon` / `cameraHeight`, restore concentric floor `ring()` lines, increase cyan/magenta contrast, and tune shadow projection `txScale`/depth so `SH` matches `720×70`. |
| Shader: Beam & Smoke (`BM`, `RF`) | **Adjust values** | Offset core spine slightly right (`x≈832`), sharpen vertical streak density, remove extra point-dot particles, and lower/sculpt `RF` smoke to `y=620..752`. |
| Shader: Clouds / Petals (`CL`) | **Rebuild** (or replace with layered transparent PNG/WebP + shader composite) | Symmetrical botanical petals read as a lotus flower rather than the mockup's organic smoky cloud sheets, extend behind the navbar (`y=15`), and improperly occlude the beam. |
| Shader: Hanging Strands | **Adjust values** | Replace 4 strands (including 2 broken ones) with 8 thin vertical strings aligned to `x≈528, 586, 620, 852, 893, 1012, 1040, 1069` from `y≈330`. |
| Floating Crystals (`C1`–`C5`) | **Rebuild (Add missing)** | Five faceted polyhedrons + top-edge cords do not exist in the codebase. |

---

## 8. Fix Plan (Ordered by Visual Impact)

1. **Rebuild `Navbar` (`N1`–`N6`) & replace `logo.png` with star SVG — Effort: Small–Medium (2–4 hrs)**
   - Replace `navbar.tsx` desktop layout with a centered `w-[71.4%] max-w-[1142px] h-[62px] top-[35px] rounded-full` frosted glass capsule (`backdrop-blur`, subtle border, dark translucent fill).
   - Add inline SVG 4-point star (`N2`, `33×32`), `"EXCEL"` wordmark (`N3`, `tracking-[0.3em]`), pink glowing `"Home"` pill (`N4`, `90×38`), Title-Case links (`N5a`–`N5c`, `~15px`, no `◆`), and circular 3-line menu button (`N6`, `36×36`). Fix `globals.css` so `Geist` (`--font-geist-sans`) actually applies.
2. **Re-align Hero `EXCEL` (`E1`–`L`) & Floor Horizon (`FL`, `RG`, `SH`, `BM`, `RF`) — Effort: Small (1–2 hrs)**
   - Adjust `CONFIG.horizon` and `CONFIG.cameraHeight` in `page.tsx` so `RG` lands at `y=784` (`-57px` -> down `59px`) and `FL` starts near `y=750`.
   - Move `hero-excel-img` down (`top ~54.5%`) and scale smoothly (`~39.8vw` without the `720px` cap on `1920×1080`) so `E1`–`L` match `x=508..1113, y=421..590` and scale consistently across `1366×768` and `1920×1080`.
   - Fix `SH` perspective constants (`txScale`, `-p.y` depth range) so the floor shadow matches `720×70` at `y=792..862`, and lower/sharpen `RF` smoke + offset `BM` core (`x≈832`) + remove static dot particles.
3. **Add the 5 Floating Crystals & Cords (`C1`–`C5`) — Effort: Medium (3–5 hrs)**
   - Render 5 faceted polyhedron crystals (high-res transparent PNG/WebP sprites or Three.js/canvas polygons with subtle float) + `1px` top-edge cords at `x=157, 329, 261, 1435, 1300` behind the navbar (`z` below `N1`).
4. **Replace/Rebuild Cloud Sheets (`CL`) & Fix Layer Compositing + Hanging Strings — Effort: Medium–Large (4–8 hrs)**
   - Replace the 9 botanical `petal()` shapes with layered turbulent cloud sheets (custom shader noise sheets or pre-rendered transparent cloud layers) confined to `y=97..384`, and composite central `BM` beam streaks **over** the cloud core instead of letting clouds mask 82% of the beam.
   - Update hanging strands to 8 crisp `1px` strings dropping from `y≈330` to `E1`, `C`, `E2`, and `L` at `x≈528, 586, 620, 852, 893, 1012, 1040, 1069`.
5. **Restore Concentric Floor Rings & Cyan/Magenta Polish (`FL`) + Mobile/Responsive Tuning — Effort: Small–Medium (2–3 hrs)**
   - Re-enable outer concentric `ring()` grooves on the floor, boost left/right cyan veins and glossy center contrast, and adjust mobile `ax` / `uLeafWidth` / `EXCEL` vertical placement at `390×844` so the shadow isn't clipped horizontally and the gap between crown and `EXCEL` stays proportional.
