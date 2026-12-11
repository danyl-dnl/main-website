#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out", "responsive");
const BASE_URL = process.env.VISUAL_BASE_URL ?? "http://localhost:3000";
const VIEWPORTS = [
  [1920, 1080], [1366, 768], [1440, 900], [1280, 720], [1024, 768],
  [1024, 1366], [820, 1180], [768, 1024], [430, 932], [390, 844], [360, 740],
];

await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
const rows = [];

try {
  for (const [width, height] of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const url = new URL("/", BASE_URL);
    url.searchParams.set("freeze", "1");
    await page.goto(url.toString(), { waitUntil: "networkidle", timeout: 60000 });
    await page.addStyleTag({ content: "*,*::before,*::after{animation-play-state:paused!important;transition:none!important}" });
    await page.evaluate(async () => {
      for (const animation of document.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = 0;
      }
      await document.fonts.ready;
      const visibleImages = Array.from(document.images).filter((image) => {
        const style = getComputedStyle(image);
        const box = image.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && box.width > 0 && box.height > 0;
      });
      await Promise.all(visibleImages.map((image) => image.decode().catch(() => undefined)));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });

    const metrics = await page.evaluate(() => {
      const rect = (element) => {
        if (!element) return null;
        const { x, y, width, height, top, right, bottom, left } = element.getBoundingClientRect();
        return { x, y, width, height, top, right, bottom, left };
      };
      const visible = (element) => {
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && box.width > 0 && box.height > 0;
      };
      const width = innerWidth;
      const height = innerHeight;
      const aspect = width / height;
      const fit = Math.pow(Math.min(1, aspect / 1.78), 0.55);
      const ax = aspect / fit;
      const mobile = !matchMedia("(min-width: 48rem) and (orientation: landscape)").matches;
      const stageScale = Math.min(width / 1600, height / 900);
      const stageTop = (height - 900 * stageScale) / 2;
      const cloudCx = 0.015;
      const cloudW = 0.9544444;
      const cloudCy = mobile ? 0.5877778 : 1 - (stageTop + 240.5 * stageScale) / height;
      const cloudH = mobile ? 0.3174046 : 287 * stageScale / height;
      const cloudAx = mobile ? ax : width / (900 * stageScale);
      const cloud = {
        left: ((cloudCx - cloudW / 2) / cloudAx + 0.5) * width,
        right: ((cloudCx + cloudW / 2) / cloudAx + 0.5) * width,
        top: (1 - cloudCy - cloudH / 2) * height,
        bottom: (1 - cloudCy + cloudH / 2) * height,
      };
      const nav = Array.from(document.querySelectorAll('nav[aria-label="Primary"], nav[aria-label="Mobile Primary"]')).find(visible);
      const navBox = rect(nav);
      const navCloudOverlap = Boolean(navBox && navBox.left < cloud.right && navBox.right > cloud.left && navBox.top < cloud.bottom && navBox.bottom > cloud.top);
      const main = document.querySelector("main");
      const canvas = document.querySelector("canvas");
      const wordmark = document.querySelector(".portrait-tablet-wordmark");
      const visibleLetters = Array.from(document.querySelectorAll("img[data-letter]")).filter(visible).map((image) => ({
        id: image.dataset.letter,
        rect: rect(image),
      }));
      const stage = document.querySelector(".portrait-tablet-stage");
      const about = document.querySelector("#about");
      return {
        viewport: { width, height },
        scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        nav: navBox,
        cloud,
        navCloudOverlap,
        main: rect(main),
        canvas: rect(canvas),
        stage: rect(stage),
        wordmark: rect(wordmark),
        visibleLetters,
        aboutStart: about?.getBoundingClientRect().top + scrollY ?? null,
      };
    });

    const filename = `${width}x${height}.png`;
    await page.screenshot({ path: path.join(OUT, filename), type: "png" });
    const noHorizontalScroll = metrics.scrollWidth <= width;
    const heroFillsViewport = metrics.main?.width === width && metrics.main?.height === height;
    const navClearOfCloud = !metrics.navCloudOverlap;
    rows.push({ ...metrics, screenshot: filename, noHorizontalScroll, heroFillsViewport, navClearOfCloud });
    await context.close();
  }
} finally {
  await browser.close();
}

const images = await Promise.all(rows.map(async (row) => ({ input: await fs.readFile(path.join(OUT, row.screenshot)) })));
const columns = 3;
const thumbWidth = 640;
const thumbHeight = 360;
const sheetWidth = columns * thumbWidth;
const sheetHeight = Math.ceil(images.length / columns) * thumbHeight;
const overlays = await Promise.all(images.map(async (image, index) => {
  const x = (index % columns) * thumbWidth;
  const y = Math.floor(index / columns) * thumbHeight;
  return { input: await sharp(image.input).resize(thumbWidth, thumbHeight, { fit: "fill" }).png().toBuffer(), left: x, top: y };
}));
await sharp({ create: { width: sheetWidth, height: sheetHeight, channels: 4, background: "#09070c" } }).composite(overlays).png().toFile(path.join(OUT, "contact-sheet.png"));

const status = (value) => value ? "pass" : "FAIL";
const report = [
  "# EXCEL Responsive Viewport Audit",
  "",
  `- Captured: ${new Date().toISOString()}`,
  `- URL: ${BASE_URL}/?freeze=1` ,
  "- Screenshots use deviceScaleFactor 1 with the shader and CSS animations frozen.",
  "- Cloud bounds are projected from the shader's current cloud center and dimensions.",
  "",
  "| Viewport | Horizontal scroll | Navbar clear of cloud | Hero fills viewport | Screenshot |",
  "|---:|---|---|---|---|",
  ...rows.map((row) => `| ${row.viewport.width}×${row.viewport.height} | ${status(row.noHorizontalScroll)} (${row.scrollWidth}px content) | ${status(row.navClearOfCloud)} | ${status(row.heroFillsViewport)} | [${row.screenshot}](./${row.screenshot}) |`),
  "",
  "## Measured layout bounds",
  "",
  "```json",
  JSON.stringify(rows, null, 2),
  "```",
  "",
];
await fs.writeFile(path.join(OUT, "responsive-report.md"), report.join("\n"));
console.log(report.slice(0, 15).join("\n"));
if (rows.some((row) => !row.noHorizontalScroll || !row.navClearOfCloud || !row.heroFillsViewport)) process.exitCode = 2;
