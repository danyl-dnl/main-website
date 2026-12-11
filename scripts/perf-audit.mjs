#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out");
const BASE_URL = process.env.VISUAL_BASE_URL ?? "http://localhost:3000";
const CASES = [
  { name: "Desktop 1920×1080", viewport: { width: 1920, height: 1080 }, cpuRate: 1, dpr: 1, mobile: false, threshold: 50 },
  { name: "Mobile 390×844 at 4× CPU", viewport: { width: 390, height: 844 }, cpuRate: 4, dpr: 2, mobile: true, threshold: 30 },
];

await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: process.platform === "darwin" ? ["--use-gl=angle", "--use-angle=metal", "--enable-gpu"] : [],
});
const results = [];

try {
  for (const scenario of CASES) {
    const context = await browser.newContext({
      viewport: scenario.viewport,
      deviceScaleFactor: scenario.dpr,
      isMobile: scenario.mobile,
      hasTouch: scenario.mobile,
    });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: scenario.cpuRate });
    const diagnostics = { consoleErrors: [], pageErrors: [], failedRequests: [], httpErrors: [] };
    page.on("console", (message) => { if (message.type() === "error") diagnostics.consoleErrors.push(message.text()); });
    page.on("pageerror", (error) => diagnostics.pageErrors.push(error.stack ?? error.message));
    page.on("requestfailed", (request) => diagnostics.failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? "unknown" }));
    page.on("response", (response) => { if (response.status() >= 400) diagnostics.httpErrors.push({ status: response.status(), url: response.url() }); });

    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 60000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined)));
    });
    await page.waitForTimeout(1000);
    const sample = await page.evaluate(() => new Promise((resolve) => {
      const frames = [];
      const startedAt = performance.now();
      const targetMs = 5000;
      const tick = (time) => {
        frames.push(time);
        if (time - startedAt >= targetMs) resolve(frames);
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }));
    const intervals = sample.slice(1).map((time, index) => time - sample[index]).sort((a, b) => a - b);
    const elapsedMs = sample[sample.length - 1] - sample[0];
    const averageFps = (sample.length - 1) / (elapsedMs / 1000);
    const percentile = (p) => intervals[Math.min(intervals.length - 1, Math.floor(intervals.length * p))] ?? 0;
    const canvas = await page.locator("canvas").evaluate((element) => ({
      cssWidth: element.clientWidth,
      cssHeight: element.clientHeight,
      bufferWidth: element.width,
      bufferHeight: element.height,
      devicePixelRatio,
      renderer: (() => {
        const gl = element.getContext("webgl2");
        const debug = gl?.getExtension("WEBGL_debug_renderer_info");
        return gl?.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) ?? "unavailable";
      })(),
    }));
    const result = {
      name: scenario.name,
      viewport: scenario.viewport,
      cpuRate: scenario.cpuRate,
      averageFps: Number(averageFps.toFixed(1)),
      medianFrameMs: Number(percentile(0.5).toFixed(2)),
      p95FrameMs: Number(percentile(0.95).toFixed(2)),
      canvas,
      diagnostics,
    };
    results.push({ ...result, threshold: scenario.threshold, passed: averageFps >= scenario.threshold });
    await context.close();
  }
} finally {
  await browser.close();
}

const lines = [
  "# EXCEL Render Performance Audit",
  "",
  `- Captured: ${new Date().toISOString()}`,
  `- URL: ${BASE_URL}`,
  "- Each result is a 5-second requestAnimationFrame sample after a 1-second warmup.",
  "",
  "| Scenario | Average FPS | Median frame | P95 frame | Threshold | Result | Canvas buffer |",
  "|---|---:|---:|---:|---:|---|---:|",
  ...results.map((result) => `| ${result.name} | ${result.averageFps} | ${result.medianFrameMs}ms | ${result.p95FrameMs}ms | ${result.threshold}fps | ${result.passed ? "pass" : "FAIL"} | ${result.canvas.bufferWidth}×${result.canvas.bufferHeight} |`),
  "",
  "## Raw measurements",
  "",
  "```json",
  JSON.stringify(results, null, 2),
  "```",
  "",
];
await fs.writeFile(path.join(OUT, "perf-report.md"), lines.join("\n"));
console.log(lines.slice(0, 11).join("\n"));
if (results.some((result) => !result.passed || Object.values(result.diagnostics).some((items) => items.length))) process.exitCode = 2;
