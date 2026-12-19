# EXCEL Landing Page UI Audit

**Audit date:** 2026-12-11<br>
**Reference:** design/mockup.png and design/mockup-measured.png, both 1600×900<br>
**Audited build:** current working tree on branch mobile-fix-pass<br>
**Scope:** read-only code and visual audit. This task added this report only; application code was not changed.

## 1. Project summary

The landing page is a single-screen Next.js App Router page. It combines a full-screen WebGL2 canvas for the beam, cloud composite, floor, ring, smoke, and reflection with React components for navigation, crystals, and five transparent letter images.

| Area | Implementation |
|---|---|
| Framework | Next.js 16.4.6, React 19.3.0, TypeScript |
| Styling | Tailwind CSS 4.3.3 plus inline styles and a few component-level CSS animations |
| Graphics | Custom GLSL ES 3.00 WebGL2 fragment shader in src/app/page.tsx; no Three.js, GSAP, Framer Motion, or other animation library |
| Routes | Only the root landing page was found. Navbar items are currently stateful buttons, not links to sections or routes. |
| Static output | next.config.ts sets output: export and images.unoptimized: true. |
| Main files | Page and shader: src/app/page.tsx; navbar: src/app/navbar.tsx; crystals and cords: src/app/crystals.tsx; letters and eight strings: src/app/excel-wordmark.tsx; root fonts and metadata: src/app/layout.tsx; global styling: src/app/globals.css |

The older audit/REPORT.md and audit/built-*.png files are from an earlier build. They describe a missing navbar, crystals, and other features that exist in the current code, so they were not used as current-build evidence.

## 2. Overall match score

**Estimated visual match at 1600×900: 84%.** The main desktop composition now closely follows the measured layout: the navbar box, sparkle, active pill, menu control, cloud region, crystal placements, letter centers, ring, and reflection are all present. The highest remaining visual gaps are the slightly over-wide navbar wordmark, per-letter widths that do not use their declared target widths, the floor’s less specific rune detail, and a portrait-tablet layout that moves the desktop navbar into the artwork.

This is a reviewer estimate, not a normalized pixel-difference score. CSS and DOM boxes were measured in the browser; shader extents are derived from the current GLSL coordinate mapping and visually checked against the mockup. The shader animates, so a frame-to-frame pixel diff would vary.

## 3. Element-by-element comparison

Status legend: ✅ Match means the element exists and its principal geometry/style aligns with the reference. ⚠️ Partial means it exists but has a measurable or functional gap. ❌ Missing means no implementation was found.

Implementation map: N1–N6 are in src/app/navbar.tsx; CL, BM, RF, RG, FL, and SH are composited in the GLSL shader in src/app/page.tsx; C1–C5 and their cords are in src/app/crystals.tsx; E1, X, C, E2, L and their eight strings are in src/app/excel-wordmark.tsx.

| ID | Element | Status | Expected at 1600×900 | Actual at 1600×900 | Fix needed |
|---|---|---|---|---|---|
| N1 | Floating glass navbar | ✅ Match | x=230, y=35, 1142×62; centered rounded capsule | Browser DOM: x=230, y=35, 1142×62. Uses 14px backdrop blur, translucent dark gradient, inset border and shadow. Δ=0px. | None for desktop geometry. Keep the 16:9 stage behavior in sync with the artwork on portrait tablets. |
| N2 | Star icon | ✅ Match | x=265, y=50, 33×32 | Inline SVG maps to x=265, y=50, 33×32. White/pale-pink gradient and soft drop shadow. Δ=0px by CSS geometry. | None. |
| N3 | EXCEL navbar wordmark | ⚠️ Partial | x=322, y=59, about 71×14; wide tracking | Browser span box: x=322, y=58.5, 76.75×15. Font is Geist Light, 15px, 6.3px tracking. Δ≈0, −0.5, +5.75, +1px against the measured box. | Reduce tracking from 0.42em toward 0.32em, then recheck the glyph pixels against the reference. |
| N4 | Active Home pill | ✅ Match | x=616, y=46, 90×38; pink fill, border and glow | Browser DOM: x=616, y=46, 90×38. 15px Geist, rounded pink gradient, inset edge and outer pink glow. Δ=0px by box. | None for appearance. |
| N5 | About / Explore / Contact | ⚠️ Partial | About text x=737, Explore x=834, Contact x=943; about 15px high | Text span boxes: About 737.87,57.5,40.27×15; Explore 834.77,57.5,51.45×15; Contact 943.73,57.5,53.53×15. Each is within about 2px of the measured text box. They are buttons that only set local active state; none has an href or destination. | Keep the visual sizing. Add real section/route destinations and current-page semantics if these are intended as navigation links. |
| N6 | Round 3-line menu button | ✅ Match | x=1309, y=46, 36×36; three centered lines | Browser DOM: x=1309, y=46, 36×36; three 16×1.5px lines. Menu opens and exposes Home, About, Explore, Contact on mobile. Δ=0px by box. | Add aria-controls and visible keyboard focus styling; see accessibility findings. |
| CL | Cloud / ribbon formation | ✅ Match | x=384, y=97, 859×287 target artwork box | Shader maps the texture into x=384..1243 and y=97..384 at 1600×900. Slow float and warp can move its texture edge by a few pixels. Current screenshot has the same layered pink, violet, and blue ribbon language. | No major geometry fix. Check edge keying and contrast in a final pixel capture. |
| BM | Vertical beam | ⚠️ Partial | Main measured corridor x=674..928, y=0..785; brightest spine near x=832 | Shader centers its broad curtain near x=801 and its brightest core at x=832. The floor mask can continue the ray to about y=802, around 17px below the measured box. Faint outer rays extend past the bright corridor. | Trim the lower beam mask to the ring edge and compare ray width/contrast at a fixed animation frame. |
| C1 | Large left crystal and cord | ✅ Match | Visible facet box about 99,132,102×108; cord x≈157 from top | Present in crystals.tsx, with a 1px cord aligned to x=157 and the C1 source crop placed from the measured stage coordinates. The DOM image box includes black glow padding, so its raw rectangle is larger than the green facet box. | No major fix. Use the visible facet, not the raw image rectangle, for future measurement. |
| C2 | Upper-left small crystal and cord | ✅ Match | Visible facet box about 304,204,42×42; cord x≈329 | Present; source crop and cord use the measured x/y anchor. | None. |
| C3 | Lower-left small crystal and cord | ✅ Match | Visible facet box about 244,356,35×37; cord x≈261 | Present; source crop and cord use the measured x/y anchor. | None. |
| C4 | Large right crystal and cord | ✅ Match | Visible facet box about 1386,236,94×103; cord x≈1435 | Present; source crop and cord use the measured x/y anchor. | None. |
| C5 | Lower-right small crystal and cord | ✅ Match | Visible facet box about 1280,378,42×46; cord x≈1300 | Present; source crop and cord use the measured x/y anchor. | None. |
| E1 | First E | ⚠️ Partial | Core box 508,421,135×132 | Derived from current DOM image box and source core crop: about 510.2,421,130.7×132. Center and height align; width is about 4.3px short and left edge about 2.2px right. | Apply a per-letter horizontal correction; target.w is not used to calculate rendered width. |
| X | X | ⚠️ Partial | Core box 658,444,128×124 | Derived core box: about 652.5,444,139×124. Center and height align; width is about 11px too wide, placing its left edge about 5.5px left. | Increase this letter’s target width accuracy by setting its horizontal scale from target.w/core width. |
| C | C | ⚠️ Partial | Core box 785,473,104×86 | Derived core box: about 786.3,473,101.4×86. Center and height align; width is about 2.6px short. | Slightly widen the C core. |
| E2 | Second E | ⚠️ Partial | Core box 900,443,103×128 | Derived core box: about 898.3,443,106.4×128. Center and height align; width is about 3.4px too wide. | Slightly reduce the E2 horizontal scale. |
| L | L | ⚠️ Partial | Core box 1018,498,95×92 | Derived core box: about 1021,498,88.9×92. Center and height align; width is about 6.1px short. | Widen the L core while keeping its center fixed. |
| RF | Smoky wisp in the beam | ⚠️ Partial | About 778,620,102×132 | Shader center is about x=829, y=686; support is roughly x=784..874, y=623..749, about 90×126. Estimated gap is 6px on each horizontal side and 3px vertically. | Widen by about 12px and extend the soft bounds by about 6px; compare silhouette and opacity to the mockup. |
| RG | Beam/floor ring | ✅ Match | About 674,771,254×27 | From the current ring radius and horizon mapping: about 673..927, y=772..798, 254×26. Δ≈−1,+1,0,−1px. | None for placement. Slightly brighten/sharpen the rim only if a pixel check confirms it is too soft. |
| FL | Reflective floor and magic circle | ⚠️ Partial | Full width from about y=750 to 900, cyan-to-pink reflection and engraved circle/runes | Full-width shader floor is present. Its faint fade begins around y=734 and reaches full strength near y=761. The current shader has analytic concentric rings and color veins, but no distinct rune glyph asset/mesh; the reference has more specific engraved detail. | Add a rune/engraving layer and tune its perspective and contrast. |
| SH | EXCEL floor reflection | ⚠️ Partial | About 470,792,720×70 | Simulated from the current GLSL projection and text.png alpha at a visible-mask threshold of 0.2: about 461..1182, y=792..860, 722×69. This is close in size, but about 9px left-shifted and 2px short at the lower edge. | Shift the projection about 9px right and extend its lower edge about 2px, then verify against a captured frame. |

The letter-core calculations use the live browser DOM rectangles for each PNG plus the source crop/core coordinates in src/app/excel-wordmark.tsx. Raw PNG element rectangles include transparent margins and should not be compared directly with the green letter boxes.

## 4. Detailed findings

### Layout and positioning

- At 1600×900 the desktop header and the wordmark stage use a 16:9 reference stage. N1, N2, N4, and N6 map directly to the measured coordinates.
- Cloud coordinates are defined in page.tsx as a 0.9544444-wide by 0.3174046-high box centered at the reference cloud coordinates. At 1600×900 this is the measured 859×287 region.
- The letters have correct target centers and y/height positions, but the target width values are not used for scale. The width differences in the table come from this calculation in excel-wordmark.tsx: scale is based on target.h/core.h; scaleX is optional and defaults to 1.
- The floor ring and shadow are formula-based. RG is within about 1px of the measured box. SH is close in simulated bounds, but should be tuned using a real captured frame because its screen footprint depends on texture filtering and mask threshold.
- Major responsive defect: at 768×1024, the md desktop header and artwork stage are a centered 768×432 16:9 rectangle whose top is y=296. The navbar appears at x=110.4, y=312.8, about 548×30, over the cloud. The WebGL canvas still fills the full 768×1024 viewport, so its composition and the HTML stage no longer share the same vertical origin. The mobile breakpoint also ends at 768px, so a 768px-wide portrait tablet gets the desktop header.

### Colors, gradients, glow, and layering

- N1 uses a translucent near-black plum gradient, 14px backdrop blur, a fine inset border, and a soft black shadow. N4 uses a pale pink border and outer pink glow. N2 uses a white-to-pale-rose SVG gradient.
- Exact current CSS colors: N1 background rgba(16,10,18,0.52) to rgba(7,4,10,0.62), inset edge rgba(255,222,238,0.14), and top highlight rgba(255,236,246,0.08). N2 gradient stops are #FFFFFF, #F3D4E5, #A7789D. N4 uses rgba(226,98,150,0.44), rgba(162,56,110,0.48), and rgba(212,88,140,0.56), with an rgba(255,192,222,0.82) edge and rgba(242,98,162,0.48) outer glow.
- Shader palette constants include MAGENTA #F24DCC, PINK #FF66A8, PURPLE #7F2BBD, VIOLET #7338E0, INDIGO #3840E0, CYAN #40CCFF, RED #F2293D, and EMBER #FF6B42. The beam core is vec3(1.00,0.92,0.97), with pink/violet side rays. These are source values; the rendered floor/cloud pixels vary with the shader blend and exposure.
- The cloud texture is RGB rather than RGBA. page.tsx removes near-black pixels with a luminance threshold and composites the remaining pixels over the shader. This works visually, but can produce a dark fringe if the asset edge contains near-black antialiasing.
- Crystal assets are also RGB with black backgrounds. They rely on screen blending rather than alpha transparency. The facet PNGs are small and intentionally surrounded by dark glow/padding.
- Layer order is controlled partly by shader composition and partly by DOM z-index: the broad beam is drawn before the cloud, the narrow beam core is drawn in front, crystals sit at z-10, letters at z-20, and the navbar at z-50. This reproduces the reference’s central beam crossing the cloud and the navbar sitting over hanging cords.
- The floor shader includes analytic ring grooves and a cyan/magenta palette. The missing part is specific engraved/rune shapes; concentric rings alone do not reproduce those motifs.

### Typography

- Geist and Geist Mono are configured in layout.tsx. The live browser reports Geist as the computed navbar font and document.fonts as loaded; the old report’s claim that the page uses Arial is stale.
- N3 is 15px Geist Light with 6.3px letter spacing (0.42em), producing a 76.75px DOM span versus the measured 71px target box. A tracking value near 0.32em is a reasonable next measurement, not a pixel-verified final value.
- N5 uses 15px Geist and light weights; measured text boxes are within roughly 2px of the target labels.
- layout.tsx still exposes the starter title “Create Next App” and description “Generated by create next app”.

### Animation and interaction

- The cloud texture has low-amplitude float and warp. The beam uses five noise bands and changes with elapsed time. The floor pattern time is pinned to CONFIG.seed=12, so its procedural marble is static while the beam and cloud animate.
- Crystal CSS rotation cycles are 7.8–11.2s on desktop and stop under prefers-reduced-motion.
- The WebGL render loop runs continuously via requestAnimationFrame. prefers-reduced-motion freezes cloud movement but uMotion still advances the beam, and the render loop continues. Reduced-motion support is therefore incomplete.
- Desktop nav buttons transition their active styling over 200ms when clicked, but have no distinct hover treatment. The mobile dropdown adds a subtle hover background; its selected row uses the same pink gradient language as Home.
- The hamburger exposes aria-expanded, and the tested mobile menu opened with all four items visible. Items are buttons that update local active state and close the menu; they do not navigate to sections or pages.
- Focus outlines are explicitly removed from navbar controls without a replacement focus-visible ring. The menu has no aria-controls reference or Escape-key close behavior.

### Responsiveness

| Viewport | Horizontal scroll | Visual result |
|---|---|---|
| 1600×900 | None; scrollWidth=1600 | Reference stage fills viewport. Desktop navbar and letters align to the measured stage. |
| 1920×1080 | None; scrollWidth=1920 | Stage scales proportionally and fills viewport. |
| 1366×768 | None; scrollWidth=1366 | 16:9 stage nearly fills viewport; minor fractional centering only. |
| 768×1024 | None; scrollWidth=768 | Desktop layout is selected at md; 296px top/bottom stage bands place the navbar over the cloud. |
| 390×844 | None; scrollWidth=390 | Mobile header is x=16..374, y=16..68. Three small edge crystals render. The tested open menu displays all four items. |

All five requested viewport sizes were captured in the visible browser and reviewed. At mobile width, the wordmark is placed at 65% height and the cloud moves lower; its layout is responsive and did not overflow horizontally. The open dropdown does cover the upper cloud while expanded.

### Assets

| Asset group | Source dimensions / total size | Notes |
|---|---:|---|
| clouds.png | 2048×768, 1,272,500 bytes, RGB | Downsampled into the 859×287 desktop cloud region; black is keyed in the shader. |
| text.png | 2092×752, 867,538 bytes, RGBA | Composite wordmark texture sampled by the floor reflection. |
| Letter PNGs | E1 557×648 (225,652 B); X 771×733 (309,007 B); C 452×643 (131,632 B); E2 552×693 (233,530 B); L 417×623 (118,874 B) | Separate RGBA artwork for the on-screen letters; together about 1.02 MB. |
| Crystal PNGs | C1 130×128 (21,662 B); C2 58×56 (4,396 B); C3 52×52 (3,700 B); C4 118×122 (17,629 B); C5 60×58 (4,964 B) | RGB, not transparent; screen blend removes the black ground visually. |
| logo.png | 479×521, 105,102 bytes, RGBA | No current src/app reference found. The current navbar star is inline SVG; this file appears unused. |

The currently referenced visual assets total about 3.21 MB before browser/runtime overhead, excluding the unused logo.png. next.config.ts sets images.unoptimized=true, so the PNGs are served without Next image-format optimization. Both responsive crystal wrappers exist in the DOM; CSS hides one, while its image elements are still marked priority. Consider reducing the number of eager image requests and converting large raster layers after visual review.

### Performance

- The page draws a full-screen fragment shader every animation frame. At 1920×1080 and devicePixelRatio 1.5, the canvas can reach 2880×1620, about 4.67 million fragments per frame, before the multiple noise/fBm calls and texture samples.
- The code requests a high-performance WebGL context and caps DPR at 1.5, which is a useful limit but still expensive on mobile and high-density displays.
- The cloud and text textures total about 2.14 MB; all letter PNGs add about 1.02 MB. No Lighthouse score, FPS trace, GPU profile, or throttled-network measurement was run, so these are source-level risk findings rather than measured frame-rate claims.
- All DOM img elements checked in the browser were complete with nonzero naturalWidth. The visible canvas rendered. The browser automation surface used for this audit did not expose a console log or complete network-status panel, so console errors and every non-image 404 could not be conclusively ruled out.
- No layout-shift metric was collected. The fixed full-screen main and stage should avoid ordinary document-flow shifts, but late shader texture uploads can still change the rendered frame after first paint.

### Accessibility

- Positive: the document declares lang=en; navs have accessible labels; the hamburger has a name and aria-expanded; decorative crystals and the canvas are hidden from assistive technology; the wordmark wrapper has role=img and aria-label=EXCEL.
- Gaps: navbar destinations are not links; nav buttons do not announce current selection; focus outlines are removed; the hamburger lacks aria-controls; there is no explicit h1 for the fest/landing-page title.
- Add a visible focus-visible style, real hrefs or section links, aria-current/aria-pressed as appropriate, and a semantic page heading. Support Escape and focus return when closing the dropdown.

## 5. Prioritized fix list

### P0 — blocks a faithful responsive match

1. **Align portrait tablet layout.** In src/app/navbar.tsx:18-21 and src/app/page.tsx:639-642, the desktop HTML stage is vertically letterboxed at 768×1024 while the canvas remains viewport-sized. Add a portrait-tablet layout rule: use the mobile/portrait composition or put the canvas and all HTML elements in one shared 16:9 stage. Verify that the navbar returns to the top and no longer covers CL.
2. **Restore the floor’s rune detail.** In src/app/page.tsx:199-230, the shader draws rings and color veins but no distinct glyph/rune artwork. Add a transparent rune layer or a small atlas texture aligned to the existing floor projection. The corresponding source asset is listed under Missing assets.

### P1 — visible and functional differences

1. **Use declared letter widths.** In src/app/excel-wordmark.tsx:36-83 and 87-99, width is determined from height and optional scaleX; target.w is only used to center the letter. Set horizontal corrections near E1=1.033, X=0.921, C=1.026, E2=0.968, L=1.068, then remeasure the visible core boxes.
2. **Tighten N3 tracking.** In src/app/navbar.tsx:68-79, reduce letter spacing from 0.42em toward 0.32em to bring the DOM text box from 76.75px toward the 71px measured target.
3. **Give N5 destinations.** In src/app/navbar.tsx:5-10, 84-110, 167-185, and 272-296, replace the active-state-only nav buttons with anchors to real section IDs or routes. Keep the Home pill visual state and set aria-current for the active destination.
4. **Complete reduced-motion support.** In src/app/page.tsx:522-551 and 596-600, stop advancing beam motion and pause the render loop for reduced-motion users; resume on preference change. Cloud motion already freezes, but uMotion continues into the beam.
5. **Close console and network QA.** Re-run with DevTools console/network or Playwright request/console capture enabled. Confirm shader compilation, texture loads, 404s, and runtime exceptions; the current browser pass verified successful visible image loads but could not inspect the console log.

### P2 — polish and efficiency

1. **Reduce first-load image work.** In src/app/crystals.tsx:133-260 and src/app/excel-wordmark.tsx:241-257, avoid preloading hidden responsive image sets. Reserve priority for the actual above-the-fold content, and test WebP/AVIF variants for clouds.png and text.png.
2. **Tune shader cost by device.** In src/app/page.tsx:9-15 and 581-600, consider a lower mobile DPR cap, 30fps on small screens, and pausing animation when document.visibilityState is hidden. Profile before choosing final values.
3. **Set page metadata.** In src/app/layout.tsx:15-18, replace the starter title and description with EXCEL festival copy.
4. **Restore keyboard focus feedback.** In src/app/navbar.tsx:41, 91, 119, 207, and 241, replace focus:outline-none-only behavior with a visible focus-visible ring. Add aria-controls to the menu button and Escape handling.
5. **Keep the reflection aligned.** In src/app/page.tsx:253-281, the code-derived SH footprint is about 9px left of target and about 2px short at its lower edge. Adjust txOffset/ty mapping only after comparing a fixed captured frame.

## 6. Missing assets list

- **Missing for the reference:** a distinct floor rune/engraving texture or vector layer. The current shader creates rings and veins but does not contain the mockup’s specific rune marks.
- **Already present:** cloud/ribbon texture, all five crystal images, all five individual letters, and a composite text texture for SH.
- **Not required as separate exports:** beam, reflected wisp, RG ring, and floor color are generated in the GLSL shader. N2 is already an inline SVG star.
- **Review for cleanup:** src/app/assets/logo.png is unused by the current app. Keep it until the project confirms it is not needed elsewhere.

## 7. Suggested implementation plan

| Order | Work | Main files | Estimate |
|---:|---|---|---:|
| 1 | Fix portrait-tablet stage so canvas, navbar, clouds, and letters share a coherent coordinate system | src/app/navbar.tsx; src/app/page.tsx; src/app/excel-wordmark.tsx; src/app/crystals.tsx | 2–4 hours |
| 2 | Add the missing floor rune layer and tune it with the existing ring/beam projection | New floor-runes SVG/PNG; src/app/page.tsx | 2–4 hours |
| 3 | Correct per-letter core widths and N3 tracking, then recheck all measured boxes | src/app/excel-wordmark.tsx; src/app/navbar.tsx | 1–2 hours |
| 4 | Make nav destinations real and add keyboard/focus semantics | src/app/navbar.tsx; section/page structure in src/app/page.tsx | 1–3 hours |
| 5 | Finish reduced-motion handling and profile shader/image loading on mobile | src/app/page.tsx; src/app/crystals.tsx; next.config.ts | 2–4 hours |
| 6 | Repeat the five visible-browser viewports, capture console/network logs, check overflow, and compare a fixed shader frame to the reference | QA only | 1–2 hours |
