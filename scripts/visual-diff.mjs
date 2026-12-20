#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { deflateSync, inflateSync } from "node:zlib";
import { chromium } from "playwright";
import sharp from "sharp";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..");
const OUT = path.join(ROOT, "out");
const REFERENCE = path.join(ROOT, "design", "mockup.png");
const BASELINE_JSON = path.join(SCRIPT_DIR, "visual-diff-baseline.json");
const BASELINE_PNG = path.join(SCRIPT_DIR, "visual-diff-baseline.png");
const WIDTH = 1600;
const HEIGHT = 900;
const BASE_URL = process.env.VISUAL_BASE_URL ?? "http://localhost:3000";
const args = process.argv.slice(2);
const recordBaseline = args.includes("--record-baseline");
const forceBaseline = args.includes("--force-baseline");
const cropArg = args.find((arg) => arg.startsWith("--crops="));
const requestedCrops = cropArg
  ? cropArg.slice("--crops=".length).split(",").map((value) => value.trim().toUpperCase())
  : [];

// These bounds are the green boxes in design/mockup-measured.png.
const REGIONS = [
  { id: "N1", label: "Navbar", x: 230, y: 35, w: 1142, h: 62 },
  { id: "CL", label: "Cloud", x: 384, y: 97, w: 859, h: 287 },
  { id: "BM", label: "Beam", x: 674, y: 0, w: 254, h: 798 },
  { id: "C1", label: "Crystal C1", x: 99, y: 132, w: 102, h: 108 },
  { id: "C2", label: "Crystal C2", x: 304, y: 204, w: 42, h: 42 },
  { id: "C3", label: "Crystal C3", x: 244, y: 356, w: 35, h: 37 },
  { id: "C4", label: "Crystal C4", x: 1386, y: 236, w: 94, h: 103 },
  { id: "C5", label: "Crystal C5", x: 1280, y: 378, w: 42, h: 46 },
  { id: "E1", label: "Letter E1", x: 508, y: 421, w: 135, h: 132 },
  { id: "X", label: "Letter X", x: 658, y: 444, w: 128, h: 124 },
  { id: "C", label: "Letter C", x: 785, y: 473, w: 104, h: 86 },
  { id: "E2", label: "Letter E2", x: 900, y: 443, w: 103, h: 128 },
  { id: "L", label: "Letter L", x: 1018, y: 498, w: 95, h: 92 },
  { id: "RF", label: "Reflected wisp", x: 778, y: 620, w: 102, h: 132 },
  { id: "RG", label: "Beam ring", x: 674, y: 771, w: 254, h: 27 },
  { id: "FL", label: "Floor", x: 0, y: 750, w: 1600, h: 150 },
  { id: "SH", label: "Wordmark reflection", x: 470, y: 792, w: 720, h: 70 },
];

const runtime = {
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  httpErrors: [],
  shaderMessages: [],
};

function parsePng(buffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buffer.subarray(0, 8).equals(signature)) throw new Error("Expected a PNG image.");

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const compressed = [];
  for (let offset = 8; offset < buffer.length;) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (type === "IHDR") {
      width = buffer.readUInt32BE(dataStart);
      height = buffer.readUInt32BE(dataStart + 4);
      bitDepth = buffer[dataStart + 8];
      colorType = buffer[dataStart + 9];
    } else if (type === "IDAT") {
      compressed.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4;
  }
  if (bitDepth !== 8 || ![2, 6].includes(colorType)) {
    throw new Error(`Unsupported PNG format (bit depth ${bitDepth}, color type ${colorType}).`);
  }

  const channels = colorType === 6 ? 4 : 3;
  const rowBytes = width * channels;
  const filtered = inflateSync(Buffer.concat(compressed));
  const pixels = Buffer.alloc(width * height * 4);
  const prior = Buffer.alloc(rowBytes);
  let sourceOffset = 0;
  for (let y = 0; y < height; y++) {
    const filter = filtered[sourceOffset++];
    const row = Buffer.from(filtered.subarray(sourceOffset, sourceOffset + rowBytes));
    sourceOffset += rowBytes;
    for (let i = 0; i < rowBytes; i++) {
      const left = i >= channels ? row[i - channels] : 0;
      const above = prior[i];
      const upperLeft = i >= channels ? prior[i - channels] : 0;
      if (filter === 1) row[i] = (row[i] + left) & 255;
      else if (filter === 2) row[i] = (row[i] + above) & 255;
      else if (filter === 3) row[i] = (row[i] + Math.floor((left + above) / 2)) & 255;
      else if (filter === 4) row[i] = (row[i] + paeth(left, above, upperLeft)) & 255;
      else if (filter !== 0) throw new Error(`Unsupported PNG filter ${filter}.`);
    }
    for (let x = 0; x < width; x++) {
      const source = x * channels;
      const target = (y * width + x) * 4;
      pixels[target] = row[source];
      pixels[target + 1] = row[source + 1];
      pixels[target + 2] = row[source + 2];
      pixels[target + 3] = channels === 4 ? row[source + 3] : 255;
    }
    row.copy(prior);
  }
  return { width, height, pixels };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let value = n;
    for (let k = 0; k < 8; k++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[n] = value >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  typeBytes.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 8 + data.length);
  return chunk;
}

function encodePng(width, height, rgba) {
  const rowBytes = width * 4;
  const filtered = Buffer.alloc(height * (rowBytes + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (rowBytes + 1);
    filtered[rowStart] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * rowBytes, rowBytes).copy(filtered, rowStart + 1);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(filtered)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function luminance(data, index) {
  return 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2];
}

function linearize(channel) {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function rgbToLab(r, g, b) {
  const red = linearize(r);
  const green = linearize(g);
  const blue = linearize(b);
  const x = (red * 0.4124564 + green * 0.3575761 + blue * 0.1804375) / 0.95047;
  const y = red * 0.2126729 + green * 0.7151522 + blue * 0.072175;
  const z = (red * 0.0193339 + green * 0.119192 + blue * 0.9503041) / 1.08883;
  const f = (value) => value > 0.0088564517 ? Math.cbrt(value) : 7.787037 * value + 16 / 116;
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function analyzeRegion(reference, current, region) {
  const { x, y, w, h } = region;
  const blockSize = 8;
  let weightedSsim = 0;
  let windowWeight = 0;
  let deltaE = 0;
  let count = 0;
  const c1 = (0.01 * 255) ** 2;
  const c2 = (0.03 * 255) ** 2;

  for (let by = y; by < y + h; by += blockSize) {
    for (let bx = x; bx < x + w; bx += blockSize) {
      const endY = Math.min(by + blockSize, y + h);
      const endX = Math.min(bx + blockSize, x + w);
      let sumRef = 0;
      let sumCur = 0;
      let sumRefSq = 0;
      let sumCurSq = 0;
      let sumProduct = 0;
      let area = 0;

      for (let py = by; py < endY; py++) {
        for (let px = bx; px < endX; px++) {
          const index = (py * WIDTH + px) * 4;
          const refLuma = luminance(reference.pixels, index);
          const curLuma = luminance(current.pixels, index);
          sumRef += refLuma;
          sumCur += curLuma;
          sumRefSq += refLuma * refLuma;
          sumCurSq += curLuma * curLuma;
          sumProduct += refLuma * curLuma;

          const refLab = rgbToLab(reference.pixels[index], reference.pixels[index + 1], reference.pixels[index + 2]);
          const curLab = rgbToLab(current.pixels[index], current.pixels[index + 1], current.pixels[index + 2]);
          const dl = refLab[0] - curLab[0];
          const da = refLab[1] - curLab[1];
          const db = refLab[2] - curLab[2];
          deltaE += Math.sqrt(dl * dl + da * da + db * db);
          area++;
        }
      }

      const meanRef = sumRef / area;
      const meanCur = sumCur / area;
      const varianceRef = Math.max(0, sumRefSq / area - meanRef * meanRef);
      const varianceCur = Math.max(0, sumCurSq / area - meanCur * meanCur);
      const covariance = sumProduct / area - meanRef * meanCur;
      const numerator = (2 * meanRef * meanCur + c1) * (2 * covariance + c2);
      const denominator = (meanRef * meanRef + meanCur * meanCur + c1) * (varianceRef + varianceCur + c2);
      weightedSsim += (numerator / denominator) * area;
      windowWeight += area;
      count += area;
    }
  }

  return {
    id: region.id,
    label: region.label,
    x,
    y,
    w,
    h,
    pixels: count,
    ssim: weightedSsim / windowWeight,
    meanDeltaE: deltaE / count,
  };
}

function createHeatmap(reference, current) {
  const output = Buffer.alloc(WIDTH * HEIGHT * 4);
  for (let i = 0; i < output.length; i += 4) {
    const dr = Math.abs(reference.pixels[i] - current.pixels[i]);
    const dg = Math.abs(reference.pixels[i + 1] - current.pixels[i + 1]);
    const db = Math.abs(reference.pixels[i + 2] - current.pixels[i + 2]);
    const difference = Math.sqrt((dr * dr + dg * dg + db * db) / 3);
    const intensity = Math.min(1, difference / 72);
    output[i] = Math.round(255 * intensity);
    output[i + 1] = Math.round(176 * (1 - intensity));
    output[i + 2] = Math.round(255 * (1 - intensity));
    output[i + 3] = Math.round(255 * Math.min(0.96, intensity * 1.4));
  }
  return output;
}

function createCrop(reference, current, region) {
  const width = region.w * 2;
  const height = region.h;
  const output = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const refStart = ((region.y + y) * WIDTH + region.x) * 4;
    const curStart = refStart;
    const rowBytes = region.w * 4;
    const outputStart = y * width * 4;
    reference.pixels.copy(output, outputStart, refStart, refStart + rowBytes);
    current.pixels.copy(output, outputStart + rowBytes, curStart, curStart + rowBytes);
  }
  return { width, height, output };
}

function formatNumber(value, digits = 4) {
  return Number.isFinite(value) ? value.toFixed(digits) : "—";
}

function formatDelta(current, before, digits = 4) {
  if (!Number.isFinite(before)) return "—";
  const delta = current - before;
  return `${delta >= 0 ? "+" : ""}${delta.toFixed(digits)}`;
}

function renderTable(rows, baselineById, previousById) {
  const table = [
    "| Rank | Region | Measured box | SSIM (0–1) | Mean CIE76 ΔE | vs baseline | vs previous |",
    "|---:|---|---|---:|---:|---|---|",
  ];
  rows.forEach((row, index) => {
    const baseline = baselineById.get(row.id);
    const previous = previousById.get(row.id);
    const baseText = baseline
      ? `${formatDelta(row.ssim, baseline.ssim)} SSIM / ${formatDelta(row.meanDeltaE, baseline.meanDeltaE, 3)} ΔE`
      : "—";
    const previousText = previous
      ? `${formatDelta(row.ssim, previous.ssim)} SSIM / ${formatDelta(row.meanDeltaE, previous.meanDeltaE, 3)} ΔE`
      : "—";
    table.push(
      `| ${index + 1} | ${row.id} ${row.label} | ${row.x},${row.y},${row.w}×${row.h} | ${formatNumber(row.ssim)} | ${formatNumber(row.meanDeltaE, 3)} | ${baseText} | ${previousText} |`,
    );
  });
  return table.join("\n");
}

async function run() {
  await fs.mkdir(OUT, { recursive: true });
  const previousPath = path.join(OUT, "previous-run.json");
  let previous = null;
  try {
    previous = JSON.parse(await fs.readFile(previousPath, "utf8"));
  } catch {}
  let baseline = null;
  try {
    baseline = JSON.parse(await fs.readFile(BASELINE_JSON, "utf8"));
  } catch {}
  if (recordBaseline && baseline && !forceBaseline) {
    throw new Error(`Baseline already exists at ${BASELINE_JSON}; pass --force-baseline to replace it.`);
  }

  const browser = await chromium.launch({
    headless: true,
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
      colorScheme: "dark",
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const audit = {
        pendingImages: new Set(),
        shaderMessages: [],
      };
      window.__excelVisualAudit = audit;

      const NativeImage = window.Image;
      const TrackedImage = new Proxy(NativeImage, {
        construct(target, constructorArgs, newTarget) {
          const image = Reflect.construct(target, constructorArgs, newTarget);
          audit.pendingImages.add(image);
          const finish = () => audit.pendingImages.delete(image);
          image.addEventListener("load", finish, { once: true });
          image.addEventListener("error", finish, { once: true });
          return image;
        },
      });
      window.Image = TrackedImage;

      const captureShaderLog = (prototype, method, getLog, getStatus) => {
        const original = prototype[method];
        prototype[method] = function (resource) {
          const result = original.call(this, resource);
          const message = getLog.call(this, resource) || "";
          if (message.trim()) {
            audit.shaderMessages.push({
              method,
              succeeded: Boolean(getStatus.call(this, resource)),
              message: message.trim(),
            });
          }
          return result;
        };
      };
      if (window.WebGL2RenderingContext) {
        captureShaderLog(
          WebGL2RenderingContext.prototype,
          "compileShader",
          WebGL2RenderingContext.prototype.getShaderInfoLog,
          function (shader) { return this.getShaderParameter(shader, this.COMPILE_STATUS); },
        );
        captureShaderLog(
          WebGL2RenderingContext.prototype,
          "linkProgram",
          WebGL2RenderingContext.prototype.getProgramInfoLog,
          function (program) { return this.getProgramParameter(program, this.LINK_STATUS); },
        );
      }
    });
    page.on("console", (message) => {
      if (message.type() === "error") runtime.consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => runtime.pageErrors.push(error.stack ?? error.message));
    page.on("requestfailed", (request) => {
      runtime.failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? "unknown failure" });
    });
    page.on("response", (response) => {
      if (response.status() >= 400) {
        runtime.httpErrors.push({ status: response.status(), url: response.url() });
      }
    });

    const url = new URL("/", BASE_URL);
    url.searchParams.set("freeze", "1");
    await page.goto(url.toString(), { waitUntil: "networkidle", timeout: 60000 });
    await page.addStyleTag({
      content: "*,*::before,*::after{animation-play-state:paused!important;transition:none!important;scroll-behavior:auto!important}",
    });
    await page.evaluate(() => {
      for (const animation of document.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = 0;
      }
    });
    await page.waitForFunction(() => {
      const canvas = document.querySelector("canvas");
      const audit = window.__excelVisualAudit;
      const visibleImages = Array.from(document.images).filter((image) => {
        const style = getComputedStyle(image);
        return style.display !== "none" && style.visibility !== "hidden" && image.getClientRects().length > 0;
      });
      return Boolean(
        canvas && canvas.width === 1600 && canvas.height === 900 &&
        audit && audit.pendingImages.size === 0 &&
        visibleImages.every((image) => image.complete && image.naturalWidth > 0),
      );
    }, undefined, { timeout: 60000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    runtime.shaderMessages = await page.evaluate(() => window.__excelVisualAudit.shaderMessages);

    const currentPath = path.join(OUT, "current.png");
    const currentBuffer = await page.screenshot({ path: currentPath, type: "png" });
    const referenceBuffer = await sharp(REFERENCE).ensureAlpha().png().toBuffer();
    const reference = parsePng(referenceBuffer);
    const current = parsePng(currentBuffer);
    if (reference.width !== WIDTH || reference.height !== HEIGHT) {
      throw new Error(`Reference image is ${reference.width}×${reference.height}, expected ${WIDTH}×${HEIGHT}.`);
    }
    if (current.width !== WIDTH || current.height !== HEIGHT) {
      throw new Error(`Playwright captured ${current.width}×${current.height}, expected ${WIDTH}×${HEIGHT}.`);
    }

    const metrics = REGIONS.map((region) => analyzeRegion(reference, current, region));
    const ranked = [...metrics].sort((a, b) => a.ssim - b.ssim || b.meanDeltaE - a.meanDeltaE);
    await fs.writeFile(path.join(OUT, "diff.png"), encodePng(WIDTH, HEIGHT, createHeatmap(reference, current)));

    for (const id of requestedCrops) {
      const region = REGIONS.find((entry) => entry.id === id);
      if (!region) throw new Error(`Unknown crop region: ${id}`);
      const crop = createCrop(reference, current, region);
      const cropDir = path.join(OUT, "crops");
      await fs.mkdir(cropDir, { recursive: true });
      await fs.writeFile(path.join(cropDir, `${id.toLowerCase()}-mockup-left-current-right.png`), encodePng(crop.width, crop.height, crop.output));
    }

    if (recordBaseline) {
      baseline = { capturedAt: new Date().toISOString(), viewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 }, metrics };
      await fs.writeFile(BASELINE_JSON, `${JSON.stringify(baseline, null, 2)}\n`);
      await fs.writeFile(BASELINE_PNG, currentBuffer);
    }

    const baselineMetrics = baseline?.metrics ?? [];
    const previousMetrics = previous?.metrics ?? [];
    const baselineById = new Map(baselineMetrics.map((row) => [row.id, row]));
    const previousById = new Map(previousMetrics.map((row) => [row.id, row]));
    const regressions = metrics.flatMap((row) => {
      const before = previousById.get(row.id);
      if (!before) return [];
      const ssimLossPct = before.ssim > 0 ? ((before.ssim - row.ssim) / before.ssim) * 100 : 0;
      const deltaIncreasePct = before.meanDeltaE > 0
        ? ((row.meanDeltaE - before.meanDeltaE) / before.meanDeltaE) * 100
        : 0;
      return ssimLossPct > 1 || deltaIncreasePct > 1
        ? [{ id: row.id, ssimLossPct, deltaIncreasePct }]
        : [];
    });

    const diagnosticIssues =
      runtime.consoleErrors.length || runtime.pageErrors.length || runtime.failedRequests.length ||
      runtime.httpErrors.length || runtime.shaderMessages.length;
    const commitHistory = execFileSync("git", ["log", "--reverse", "--format=%h %s", "02e2f01..HEAD"], {
      cwd: ROOT,
      encoding: "utf8",
    }).trim().split("\n").filter(Boolean);
    const report = [
      "# EXCEL Visual Diff Report",
      "",
      `- Captured: ${new Date().toISOString()}`,
      `- URL: ${url.toString()}`,
      `- Viewport: ${WIDTH}×${HEIGHT} at deviceScaleFactor 1` ,
      "- Animation: shader frozen by `?freeze=1`; CSS animations paused at time zero.",
      "- SSIM uses 8×8 luma windows (higher is better); mean color delta is CIE76 ΔE (lower is better).",
      "- Ranked worst first by SSIM, then by mean color delta.",
      "",
      "## Current region scores",
      "",
      renderTable(ranked, baselineById, previousById),
      "",
      "## Baseline region scores before visual fixes",
      "",
      baselineMetrics.length
        ? renderTable([...baselineMetrics].sort((a, b) => a.ssim - b.ssim || b.meanDeltaE - a.meanDeltaE), new Map(), new Map())
        : "No baseline captured yet. Run with `--record-baseline` before applying visual fixes.",
      "",
      "## Change guardrail",
      "",
      regressions.length
        ? `Regions exceeding 1% regression vs the previous capture: ${regressions.map((item) => `${item.id} (SSIM −${formatNumber(item.ssimLossPct, 2)}%, ΔE +${formatNumber(item.deltaIncreasePct, 2)}%)`).join(", ")}.`
        : previousMetrics.length ? "No region regressed by more than 1% in either metric vs the previous capture." : "No previous capture available for a per-fix regression check.",
      "",
      "## Runtime diagnostics",
      "",
      diagnosticIssues ? "**Audit failed: issues were captured during load.**" : "No console errors, page errors, failed requests, HTTP errors, or shader compiler/linker logs were captured.",
      "",
      "```json",
      JSON.stringify(runtime, null, 2),
      "```",
      "",
      "## Commits",
      "",
      ...(commitHistory.length ? commitHistory.map((commit) => `- ${commit}`) : ["No commits found in the visual pass range."]),
      "",
      "## Remaining known differences",
      "",
      "- L, E1, and E2 remain the lowest-scoring letter regions. Their positions improved, but their highlights, glow and internal shape still differ from the mockup.",
      "- A separate procedural rune layer was tested and removed because it reduced SH and FL scores. The accepted floor work refines only the existing EXCEL reflection; distinct floor glyphs remain unresolved.",
      "- The cloud, beam ring and floor still have visible shader texture and color differences; their current SSIM and ΔE values are listed above and are not described as matches.",
      "",
      "## Asset or input needed",
      "",
      "- To finish the floor glyphs accurately, provide an isolated rune/glyph asset or their exact positions and shapes. The mockup floor crop also contains the beam, ring and EXCEL reflection, so the glyph source cannot be separated reliably from that crop alone.",
      "",
      "## Related audit outputs",
      "",
      "- [Responsive viewport report](./responsive/responsive-report.md)",
      "- [Render performance report](./perf-report.md)",
      "",
    ].join("\n");
    await fs.writeFile(path.join(OUT, "diff-report.md"), report);
    await fs.writeFile(previousPath, `${JSON.stringify({ capturedAt: new Date().toISOString(), metrics }, null, 2)}\n`);

    console.log(report);
    if (diagnosticIssues) {
      throw new Error("Runtime diagnostics were not clean. See out/diff-report.md for captured errors.");
    }
    if (regressions.length) {
      console.error("Guardrail warning: one or more regions regressed by more than 1% vs the previous capture.");
      process.exitCode = 2;
    }
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(`Visual diff failed: ${error.stack ?? error}`);
  process.exitCode = 1;
});
