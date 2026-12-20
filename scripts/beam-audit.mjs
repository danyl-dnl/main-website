#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out", "beam-audit");
const LABEL = process.argv[2] ?? "current";
const REFERENCE = process.env.BEAM_REFERENCE_PATH ?? path.join(ROOT, "design", "mockup.png");
const BASE_URL = process.env.BEAM_BASE_URL ?? "http://localhost:3001";
const WIDTH = 1600;
const HEIGHT = 900;
const ROWS = [20, 60, 150, 450, 600, 650, 700, 740, 770, 780, 790];
const BODY_LUMA_THRESHOLD = Number(process.env.BEAM_BODY_LUMA_THRESHOLD ?? 8);
const BEAM_BOX = { left: 600, top: 0, width: 400, height: 900 };
const WISP_BOX = { left: 779, top: 620, width: 102, height: 132 };

await fs.mkdir(OUT, { recursive: true });

const runtime = { consoleErrors: [], pageErrors: [], failedRequests: [], httpErrors: [], shaderLogs: [] };
const browser = await chromium.launch({
  headless: true,
  args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

let screenshotPath;
try {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await context.addInitScript(() => {
    window.__beamAuditShaderLogs = [];
    const gl = window.WebGL2RenderingContext?.prototype;
    if (!gl) return;
    for (const [method, getLog, getStatus] of [
      ["compileShader", gl.getShaderInfoLog, function (item) { return this.getShaderParameter(item, this.COMPILE_STATUS); }],
      ["linkProgram", gl.getProgramInfoLog, function (item) { return this.getProgramParameter(item, this.LINK_STATUS); }],
    ]) {
      const original = gl[method];
      gl[method] = function (item) {
        const result = original.call(this, item);
        const message = getLog.call(this, item) || "";
        if (message.trim()) window.__beamAuditShaderLogs.push({ method, ok: Boolean(getStatus.call(this, item)), message: message.trim() });
        return result;
      };
    }
  });

  const page = await context.newPage();
  page.on("console", (message) => { if (message.type() === "error") runtime.consoleErrors.push(message.text()); });
  page.on("pageerror", (error) => runtime.pageErrors.push(error.stack ?? error.message));
  page.on("requestfailed", (request) => runtime.failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? "unknown" }));
  page.on("response", (response) => { if (response.status() >= 400) runtime.httpErrors.push({ status: response.status(), url: response.url() }); });

  const url = new URL("/", BASE_URL);
  url.searchParams.set("freeze", "1");
  await page.goto(url.toString(), { waitUntil: "networkidle", timeout: 60000 });
  await page.addStyleTag({ content: "*,*::before,*::after{animation-play-state:paused!important;transition:none!important;scroll-behavior:auto!important}nextjs-portal{display:none!important}" });
  await page.evaluate(() => {
    for (const animation of document.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 0;
    }
  });
  await page.waitForFunction(() => {
    const canvas = document.querySelector("canvas");
    return canvas?.width === 1600 && canvas?.height === 900;
  }, undefined, { timeout: 30000 });
  await page.waitForFunction(() => [...document.images].every((image) => {
    const bounds = image.getBoundingClientRect();
    return bounds.width === 0 || bounds.height === 0 || (image.complete && image.naturalWidth > 0);
  }), undefined, { timeout: 30000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  runtime.shaderLogs = await page.evaluate(() => window.__beamAuditShaderLogs ?? []);

  screenshotPath = path.join(OUT, `${LABEL}.png`);
  await page.screenshot({ path: screenshotPath, type: "png" });
  await context.close();
} finally {
  await browser.close();
}

const [referenceData, currentData] = await Promise.all([
  sharp(REFERENCE).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
  sharp(screenshotPath).removeAlpha().raw().toBuffer({ resolveWithObject: true }),
]);
for (const [name, info] of [["mockup", referenceData.info], ["current", currentData.info]]) {
  if (info.width !== WIDTH || info.height !== HEIGHT) throw new Error(`${name} image is ${info.width}×${info.height}; expected 1600×900.`);
}

function pixel(image, x, y) {
  const index = (y * WIDTH + x) * 3;
  const r = image.data[index];
  const g = image.data[index + 1];
  const b = image.data[index + 2];
  return { r, g, b, luma: 0.2126 * r + 0.7152 * g + 0.0722 * b };
}

function segmentAtPeak(image, y, threshold) {
  const scanLeft = 600;
  const scanRight = 1000;
  const coreScanLeft = 700;
  const coreScanRight = 900;
  const sideStart = 746;
  const sideEnd = 766;
  let peakX = 600;
  let peak = -1;
  for (let x = 810; x <= 860; x++) {
    const value = pixel(image, x, y).luma;
    if (value > peak) { peak = value; peakX = x; }
  }
  const bodyPixels = [];
  const corePixels = [];
  const coreThreshold = peak * 0.60;
  for (let x = scanLeft; x < scanRight; x++) {
    const value = pixel(image, x, y).luma;
    if (value >= threshold) bodyPixels.push(x);
    if (x >= coreScanLeft && x < coreScanRight && value >= coreThreshold) corePixels.push(x);
  }

  let sideR = 0, sideG = 0, sideB = 0, stripePeak = -1, stripeX = sideStart;
  for (let x = sideStart; x <= sideEnd; x++) {
    const p = pixel(image, x, y);
    sideR += p.r; sideG += p.g; sideB += p.b;
    if (p.luma > stripePeak) { stripePeak = p.luma; stripeX = x; }
  }
  const sideCount = sideEnd - sideStart + 1;
  const p = pixel(image, peakX, y);
  return {
    bodyLeft: bodyPixels[0] ?? null, bodyRight: bodyPixels.at(-1) ?? null,
    bodyWidth: bodyPixels.length ? bodyPixels.at(-1) - bodyPixels[0] + 1 : 0,
    coreLeft: corePixels[0] ?? null, coreRight: corePixels.at(-1) ?? null,
    coreWidth: corePixels.length ? corePixels.at(-1) - corePixels[0] + 1 : 0,
    peakX, peakLuma: +peak.toFixed(1), peakRgb: `(${p.r},${p.g},${p.b})`,
    sideWindow: `${sideStart}..${sideEnd}`,
    sideMeanRgb: `(${Math.round(sideR / sideCount)},${Math.round(sideG / sideCount)},${Math.round(sideB / sideCount)})`,
    sidePeakRgb: (() => { const s = pixel(image, stripeX, y); return `x${stripeX} (${s.r},${s.g},${s.b})`; })(),
  };
}

const TARGETS = {
  20: "body x665–920; broad core reference x748–884",
  150: "core reference x790–882",
  600: "body x674–928; core x822–859; peak 164–194",
  650: "body x674–928; core x822–859; peak 164–194",
  700: "body x674–928; peak ≈230; side stripe near RGB(87,40,70)",
  740: "body x674–928",
  770: "body x674–928; merge into RG",
  780: "body x674–928; peak ≈253",
  790: "body x674–928; merge into RG",
};
const rows = ROWS.map((y) => ({
  y,
  target: TARGETS[y] ?? (y >= 60 && y <= 520 ? "sanity only: cloud/navbar overlap" : "sanity row"),
  mockup: segmentAtPeak(referenceData, y, BODY_LUMA_THRESHOLD),
  current: segmentAtPeak(currentData, y, BODY_LUMA_THRESHOLD),
}));

const csv = [
  "y,target,mock_body_left,mock_body_right,mock_core_left,mock_core_right,mock_peak_x,mock_peak_luma,mock_peak_rgb,mock_side_mean_rgb,mock_side_peak,current_body_left,current_body_right,current_core_left,current_core_right,current_peak_x,current_peak_luma,current_peak_rgb,current_side_mean_rgb,current_side_peak",
  ...rows.map(({ y, target, mockup, current }) => [
    y, JSON.stringify(target), mockup.bodyLeft, mockup.bodyRight, mockup.coreLeft, mockup.coreRight, mockup.peakX, mockup.peakLuma, mockup.peakRgb, mockup.sideMeanRgb, mockup.sidePeakRgb,
    current.bodyLeft, current.bodyRight, current.coreLeft, current.coreRight, current.peakX, current.peakLuma, current.peakRgb, current.sideMeanRgb, current.sidePeakRgb,
  ].join(",")),
].join("\n");
await fs.writeFile(path.join(OUT, `${LABEL}-rows.csv`), `${csv}\n`);

const md = [
  `# Beam row audit — ${LABEL}`,
  "",
  `- Current screenshot: \`${path.relative(ROOT, screenshotPath)}\` (1600×900, DPR 1, \`?freeze=1\`).`,
  `- Comparison reference: \`${REFERENCE}\`. Body edges are the first and last pixels within x=600..999 with sRGB luma ≥ ${BODY_LUMA_THRESHOLD}; core edges are the outermost pixels from x=700..899 ≥60% of the peak measured within x=810..860, including separated striation gaps. Side RGB uses the fixed 21px window x=746..766, about 70–90px left of the target core at x=836.`,
  "- Rows 60–520 are sanity checks because navbar/cloud art can overlap the beam.",
  "",
  "| y | target | reference body | current body | reference core | current core | reference peak (x, luma, RGB) | current peak (x, luma, RGB) | side mean / peak RGB reference | side mean / peak RGB current |",
  "|---:|---|---:|---:|---:|---:|---|---|---|---|",
  ...rows.map(({ y, target, mockup: m, current: c }) =>
    `| ${y} | ${target} | ${m.bodyLeft}–${m.bodyRight} (${m.bodyWidth}) | ${c.bodyLeft}–${c.bodyRight} (${c.bodyWidth}) | ${m.coreLeft}–${m.coreRight} (${m.coreWidth}) | ${c.coreLeft}–${c.coreRight} (${c.coreWidth}) | x${m.peakX}, ${m.peakLuma}, ${m.peakRgb} | x${c.peakX}, ${c.peakLuma}, ${c.peakRgb} | ${m.sideMeanRgb} / ${m.sidePeakRgb} | ${c.sideMeanRgb} / ${c.sidePeakRgb} |`,
  ),
  "",
  "## Runtime and shader diagnostics",
  "",
  `\`consoleErrors\`: ${JSON.stringify(runtime.consoleErrors)}`,
  `\`pageErrors\`: ${JSON.stringify(runtime.pageErrors)}`,
  `\`failedRequests\`: ${JSON.stringify(runtime.failedRequests)}`,
  `\`httpErrors\`: ${JSON.stringify(runtime.httpErrors)}`,
  `\`shaderLogs\`: ${JSON.stringify(runtime.shaderLogs)}`,
].join("\n");
await fs.writeFile(path.join(OUT, `${LABEL}-report.md`), `${md}\n`);
console.log(md);

const problems = [
  ...runtime.consoleErrors.map((message) => `console error: ${message}`),
  ...runtime.pageErrors.map((message) => `page error: ${message}`),
  ...runtime.failedRequests.map((item) => `failed request: ${item.url} (${item.error})`),
  ...runtime.httpErrors.map((item) => `HTTP ${item.status}: ${item.url}`),
  ...runtime.shaderLogs.map((item) => `shader ${item.method} ${item.ok ? "warning" : "failure"}: ${item.message}`),
];
if (problems.length) throw new Error(`Visual audit failed with runtime diagnostics:\n${problems.join("\n")}`);

if (LABEL === "after") {
  const beforePath = path.join(OUT, "before.png");
  const panel = async (file, left, top, width, height) => sharp(file).extract({ left, top, width, height }).png().toBuffer();
  const mainPanels = await Promise.all([
    panel(beforePath, BEAM_BOX.left, BEAM_BOX.top, BEAM_BOX.width, BEAM_BOX.height),
    panel(screenshotPath, BEAM_BOX.left, BEAM_BOX.top, BEAM_BOX.width, BEAM_BOX.height),
  ]);
  await sharp({ create: { width: BEAM_BOX.width * 2, height: HEIGHT, channels: 3, background: "#000" } })
    .composite(mainPanels.map((input, index) => ({ input, left: index * BEAM_BOX.width, top: 0 })))
    .png().toFile(path.join(OUT, "beam-before-after.png"));
  const wispPanels = await Promise.all([
    panel(beforePath, WISP_BOX.left, WISP_BOX.top, WISP_BOX.width, WISP_BOX.height),
    panel(screenshotPath, WISP_BOX.left, WISP_BOX.top, WISP_BOX.width, WISP_BOX.height),
  ]);
  await sharp({ create: { width: WISP_BOX.width * 2, height: WISP_BOX.height, channels: 3, background: "#000" } })
    .composite(wispPanels.map((input, index) => ({ input, left: index * WISP_BOX.width, top: 0 })))
    .png().toFile(path.join(OUT, "wisp-before-after.png"));
}
