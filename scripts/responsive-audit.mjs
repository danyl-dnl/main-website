#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out", "responsive");
const REPORT = path.join(ROOT, "out", "responsive-report.md");
const BASE_URL = process.env.VISUAL_BASE_URL ?? "http://127.0.0.1:4173";
const VIEWPORTS = [
  [360, 640], [360, 740], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932],
  [600, 960], [735, 840], [768, 1024], [820, 1180], [834, 1112], [1024, 768],
  [1024, 1366], [1280, 720], [1366, 768], [1440, 900], [1600, 900], [1920, 1080],
  [2560, 1440], [3440, 1440],
];
const SWEEP_HEIGHTS = [640, 900, 1440];
const FREEZE_STYLE = `*,*::before,*::after{animation-play-state:paused!important;transition:none!important;scroll-behavior:auto!important}`;
const CANVAS_ONLY_STYLE = `.scene-stage,.navbar-wide-header,.navbar-compact-header,section,.nextjs-portal{visibility:hidden!important}`;
const failures = { console: [], page: [], requests: [], statuses: [], shaderWarnings: [] };

await fs.mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on("console", (message) => {
  const entry = `${message.type()}: ${message.text()}`;
  if (message.type() === "error") failures.console.push(entry);
  if ((message.type() === "warning" || message.type() === "error") && /(shader.{0,30}(compile|link)|(compile|link).{0,30}shader)/i.test(message.text())) {
    failures.shaderWarnings.push(entry);
  }
});
page.on("pageerror", (error) => failures.page.push(error.stack || error.message));
page.on("requestfailed", (request) => failures.requests.push(`${request.method()} ${request.url()} — ${request.failure()?.errorText || "failed"}`));
page.on("response", (response) => {
  if (response.status() >= 400) failures.statuses.push(`${response.status()} ${response.request().method()} ${response.url()}`);
});

const pauseAndWait = async () => {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const animation of document.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 0;
    }
    const images = Array.from(document.images).filter((image) => {
      const style = getComputedStyle(image);
      const rect = image.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0
        && rect.right > 0 && rect.bottom > 0 && rect.left < innerWidth && rect.top < innerHeight;
    });
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.waitForTimeout(70);
};

const setNoOverlay = async (hidden) => {
  await page.evaluate((css) => {
    let style = document.getElementById("responsive-canvas-only");
    if (!style) {
      style = document.createElement("style");
      style.id = "responsive-canvas-only";
      document.head.append(style);
    }
    style.textContent = css;
  }, hidden ? CANVAS_ONLY_STYLE : "");
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
};

const toggleDebugParam = async (name, enabled) => {
  await page.evaluate(({ name, enabled }) => {
    const url = new URL(window.location.href);
    if (enabled) url.searchParams.set(name, "1");
    else url.searchParams.delete(name);
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event("resize"));
  }, { name, enabled });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
};

const measureLayout = async () => page.evaluate(() => {
  const box = (element) => {
    if (!element) return null;
    const r = element.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left };
  };
  const visible = (element) => {
    if (!element) return false;
    const style = getComputedStyle(element);
    const r = element.getBoundingClientRect();
    return style.display !== "none" && style.visibility !== "hidden" && r.width > 0 && r.height > 0;
  };
  const intersects = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
  const width = window.innerWidth;
  const height = document.documentElement.clientHeight;
  const aspect = width / Math.max(height, 1);
  const layout = document.querySelector(".scene-stage")?.dataset.layout || "unknown";
  const expectedLayout = aspect > 1.9 ? "ultrawide" : aspect > 1.45 ? "desktop" : aspect >= 0.75 ? "tablet" : "mobile";
  let cloud;
  let floorStart;
  if (aspect <= 1.45) {
    const fit = Math.pow(Math.min(1, aspect / 1.78), 0.55);
    const ax = aspect / fit;
    const progress = Math.max(0, Math.min(1, (aspect - 0.75) / 0.70));
    const cloudT = Math.max(0, Math.min(1, (aspect - 0.75) / 0.05));
    let cloudRatio = 0.96 - 0.06 * cloudT * cloudT * (3 - 2 * cloudT);
    if (aspect >= 0.80) cloudRatio = 0.90;
    const taperProgress = Math.max(0, Math.min(1, (aspect - 1.35) / 0.10));
    const taper = taperProgress * taperProgress * (3 - 2 * taperProgress);
    cloudRatio += ((859 / 1600) - cloudRatio) * taper;
    const centerTop = 0.30 + 0.0101 * progress;
    const cloudH = cloudRatio * (287 / 859) * aspect;
    const centerX = width * (0.5 + 0.015 / ax);
    cloud = { left: centerX - cloudRatio * width / 2, right: centerX + cloudRatio * width / 2, top: (centerTop - cloudH / 2) * height, bottom: (centerTop + cloudH / 2) * height };
    const floorT = Math.max(0, Math.min(1, (aspect - 1.30) / 0.15));
    floorStart = 0.68 + 0.0901 * floorT * floorT * (3 - 2 * floorT);
    if (aspect >= 0.75) {
      let wordmarkWidth = 0.63;
      let wordmarkCenter = 0.392 + 0.11733333 * aspect;
      if (aspect < 0.80) wordmarkWidth = Math.max(0.63, Math.min(0.78, 1.8 / aspect - 1.62));
      else if (aspect >= 1.35) wordmarkWidth = Math.max(0.378125, Math.min(0.63, 4.93425 / aspect - 3.025));
      floorStart = Math.max(floorStart, Math.min(0.88, wordmarkCenter + (wordmarkWidth * aspect * (169 / 605)) / 2 + 0.015));
    }
  } else {
    const stageScale = Math.min(width / 1600, height / 900);
    const stageTop = (height - 900 * stageScale) / 2;
    const cloudCx = 0.015;
    const cloudW = 0.9544444;
    const cloudCy = 1 - (stageTop + 240.5 * stageScale) / height;
    const cloudH = 287 * stageScale / height;
    const cloudAx = width / (900 * stageScale);
    cloud = {
      left: ((cloudCx - cloudW / 2) / cloudAx + 0.5) * width,
      right: ((cloudCx + cloudW / 2) / cloudAx + 0.5) * width,
      top: (1 - cloudCy - cloudH / 2) * height,
      bottom: (1 - cloudCy + cloudH / 2) * height,
    };
    floorStart = 1 - 0.2295;
  }

  const wordmark = document.querySelector(".scene-wordmark");
  const wordmarkBox = box(wordmark);
  const letters = Array.from(document.querySelectorAll("img[data-letter]")).filter(visible).map((image) => ({ id: image.dataset.letter, rect: box(image) }));
  const letterLeft = letters.length ? Math.min(...letters.map((letter) => letter.rect.left)) : Infinity;
  const letterRight = letters.length ? Math.max(...letters.map((letter) => letter.rect.right)) : -Infinity;
  const navHeader = [document.querySelector(".navbar-wide-header"), document.querySelector(".navbar-compact-header")].find(visible);
  const nav = navHeader?.querySelector("nav");
  const navBox = box(nav);
  const targets = Array.from(navHeader?.querySelectorAll("a,button") || []).filter(visible).map((target) => {
    const r = box(target);
    return { width: r.width, height: r.height, shortSide: Math.min(r.width, r.height) };
  });
  const crystals = Array.from(document.querySelectorAll("img[data-crystal]"))
    .filter(visible)
    .map((image) => ({ id: image.dataset.crystal, rect: box(image) }));
  const crystalNavOverlap = crystals.filter((item) => intersects(item.rect, navBox)).map((item) => item.id);
  const crystalCloudOverlap = crystals.filter((item) => intersects(item.rect, cloud)).map((item) => item.id);
  const crystalWordmarkOverlap = crystals.filter((item) => intersects(item.rect, wordmarkBox)).map((item) => item.id);
  const clippedLetters = letters.filter(({ rect }) => rect.left < -0.5 || rect.top < -0.5 || rect.right > width + 0.5 || rect.bottom > height + 0.5).map(({ id }) => id);
  const homeBox = box(document.querySelector("#home"));
  const canvasBox = box(document.querySelector("canvas"));
  return {
    viewport: { width, height, aspect },
    layout,
    expectedLayout,
    stage: box(document.querySelector(".scene-stage")),
    cloud,
    wordmark: wordmarkBox,
    letterWidth: letterRight - letterLeft,
    nav: navBox,
    letters,
    clippedLetters,
    crystals,
    crystalNavOverlap,
    crystalCloudOverlap,
    crystalWordmarkOverlap,
    touchTargets: targets,
    minTouchTarget: targets.length ? Math.min(...targets.map((target) => target.shortSide)) : 0,
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    home: homeBox,
    canvas: canvasBox,
    renderDpr: canvasBox?.width ? document.querySelector("canvas").width / canvasBox.width : 0,
    floorStart,
    devBadgePresent: Boolean(document.querySelector("nextjs-portal, [data-nextjs-dialog], #nextjs-portal")),
  };
});

const imageRaw = async (buffer) => {
  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
};

const lumaAt = (raw, x, y) => {
  const offset = (Math.max(0, Math.min(raw.height - 1, y)) * raw.width + Math.max(0, Math.min(raw.width - 1, x))) * raw.channels;
  return raw.data[offset] * 0.2126 + raw.data[offset + 1] * 0.7152 + raw.data[offset + 2] * 0.0722;
};

const measureBeam = (raw, layout) => {
  const sampleRatio = layout.viewport.aspect <= 1.45 ? 0.62 : 0.70;
  const y = Math.max(0, Math.min(raw.height - 1, Math.round(raw.height * sampleRatio)));
  const center = raw.width / 2;
  let peak = 0;
  let peakX = center;
  for (let x = Math.floor(center - raw.width * 0.22); x <= center + raw.width * 0.22; x += 1) {
    const value = lumaAt(raw, x, y);
    if (value > peak) {
      peak = value;
      peakX = x;
    }
  }
  const bodyThreshold = Math.max(7, peak * 0.07);
  const bodyPixels = [];
  for (let x = Math.floor(center - raw.width * 0.22); x <= center + raw.width * 0.22; x += 1) {
    if (lumaAt(raw, x, y) >= bodyThreshold) bodyPixels.push(x);
  }
  const coreThreshold = peak * 0.60;
  const corePixels = [];
  for (let x = Math.max(0, Math.floor(peakX - raw.width * 0.12)); x < Math.min(raw.width, peakX + raw.width * 0.12); x += 1) {
    if (lumaAt(raw, x, y) >= coreThreshold) corePixels.push(x);
  }
  const bodyWidth = bodyPixels.length ? bodyPixels.at(-1) - bodyPixels[0] + 1 : 0;
  const coreWidth = corePixels.length ? corePixels.at(-1) - corePixels[0] + 1 : 0;
  return {
    sampleY: y,
    peakLuma: Number(peak.toFixed(2)),
    peakX: Number(peakX.toFixed(1)),
    bodyEdges: bodyPixels.length ? [bodyPixels[0], bodyPixels.at(-1)] : null,
    bodyWidth,
    coreEdges: corePixels.length ? [corePixels[0], corePixels.at(-1)] : null,
    coreWidth,
    bodyCloudRatio: bodyWidth ? Number((bodyWidth / (layout.cloud.right - layout.cloud.left)).toFixed(4)) : 0,
    coreBodyRatio: bodyWidth ? Number((coreWidth / bodyWidth).toFixed(4)) : 0,
  };
};

const meanRowLuma = (raw, y, xStart, xEnd) => {
  let total = 0;
  let count = 0;
  for (let x = Math.ceil(xStart); x < Math.floor(xEnd); x += 4) {
    total += lumaAt(raw, x, y);
    count += 1;
  }
  return count ? total / count : 0;
};

const measureFloor = (raw, floorStart, viewportHeight) => {
  const yStart = Math.max(1, Math.min(raw.height - 24, Math.round(floorStart * raw.height)));
  let maxAdjacentJump = 0;
  let previous = meanRowLuma(raw, yStart - 12, raw.width * 0.12, raw.width * 0.88);
  for (let y = yStart - 11; y <= Math.min(raw.height - 2, yStart + 24); y += 1) {
    const current = meanRowLuma(raw, y, raw.width * 0.12, raw.width * 0.88);
    maxAdjacentJump = Math.max(maxAdjacentJump, Math.abs(current - previous));
    previous = current;
  }
  const aspect = raw.width / viewportHeight;
  const compactProgress = Math.max(0, Math.min(1, (aspect - 0.75) / 0.70));
  const cameraHeight = aspect <= 1.45 ? 0.137 - 0.037 * compactProgress : 0.10;
  const ringCenter = floorStart + cameraHeight / 1.141;
  let ringPeakLuma = 0;
  for (let y = Math.max(0, Math.round((ringCenter - 0.025) * raw.height)); y < Math.min(raw.height, (ringCenter + 0.025) * raw.height); y += 2) {
    for (let x = Math.round(raw.width * 0.35); x < raw.width * 0.65; x += 3) ringPeakLuma = Math.max(ringPeakLuma, lumaAt(raw, x, y));
  }
  return { maxAdjacentJump: Number(maxAdjacentJump.toFixed(2)), ringCenter: Number(ringCenter.toFixed(3)), ringPeakLuma: Number(ringPeakLuma.toFixed(2)) };
};

const getWispBox = (layout) => {
  const { width, height, aspect } = layout.viewport;
  if (aspect <= 1.45) {
    if (aspect <= 0.60) {
      // Portrait smoke follows the rendered wisp position measured in the three phone captures.
      const centerY = height * (0.89 - 0.46 * aspect);
      return { left: width * 0.40, right: width * 0.60, top: centerY - height * 0.06, bottom: centerY + height * 0.06 };
    }
    const progress = Math.max(0, Math.min(1, (aspect - 0.75) / 0.70));
    const cloudT = Math.max(0, Math.min(1, (aspect - 0.75) / 0.05));
    let cloudRatio = 0.96 - 0.06 * cloudT * cloudT * (3 - 2 * cloudT);
    if (aspect >= 0.80) cloudRatio = 0.90;
    const taperProgress = Math.max(0, Math.min(1, (aspect - 1.35) / 0.10));
    const taper = taperProgress * taperProgress * (3 - 2 * taperProgress);
    cloudRatio += ((859 / 1600) - cloudRatio) * taper;
    const scale = cloudRatio * width / 859;
    const wideScale = Math.min(width / 1600, height / 900);
    const wideTop = (height - 900 * wideScale) / 2;
    const centerY = (0.76 + ((wideTop + 686 * wideScale) / height - 0.76) * progress) * height;
    return { left: width / 2 + 29 * scale - 56 * scale, right: width / 2 + 29 * scale + 56 * scale, top: centerY - 70 * scale, bottom: centerY + 70 * scale };
  }
  const scale = Math.min(width / 1600, height / 900);
  const stageTop = (height - 900 * scale) / 2;
  const centerY = stageTop + 686 * scale;
  return { left: width / 2 + 29 * scale - 56 * scale, right: width / 2 + 29 * scale + 56 * scale, top: centerY - 70 * scale, bottom: centerY + 70 * scale };
};

const compareRegion = async (enabledBuffer, disabledBuffer, rect, threshold = 2) => {
  const on = await imageRaw(enabledBuffer);
  const off = await imageRaw(disabledBuffer);
  const left = Math.max(0, Math.floor(rect.left));
  const right = Math.min(on.width, Math.ceil(rect.right));
  const top = Math.max(0, Math.floor(rect.top));
  const bottom = Math.min(on.height, Math.ceil(rect.bottom));
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  const mask = new Uint8Array(width * height);
  let changed = 0;
  let maxDelta = 0;
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const a = (y + top) * on.width + x + left;
      const b = (y + top) * off.width + x + left;
      const oa = a * on.channels;
      const ob = b * off.channels;
      const delta = Math.abs(on.data[oa] - off.data[ob]) + Math.abs(on.data[oa + 1] - off.data[ob + 1]) + Math.abs(on.data[oa + 2] - off.data[ob + 2]);
      if (delta > maxDelta) maxDelta = delta;
      if (delta >= threshold) {
        mask[y * width + x] = 1;
        changed += 1;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }

  const seen = new Uint8Array(mask.length);
  const queue = new Int32Array(mask.length);
  const componentAreas = [];
  for (let index = 0; index < mask.length; index += 1) {
    if (!mask[index] || seen[index]) continue;
    let head = 0;
    let tail = 0;
    let area = 0;
    seen[index] = 1;
    queue[tail++] = index;
    while (head < tail) {
      const current = queue[head++];
      area += 1;
      const cx = current % width;
      const cy = Math.floor(current / width);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const next = ny * width + nx;
          if (mask[next] && !seen[next]) {
            seen[next] = 1;
            queue[tail++] = next;
          }
        }
      }
    }
    if (area >= 12) componentAreas.push(area);
  }
  const bounds = maxX < 0 ? null : { left: left + minX, right: left + maxX, top: top + minY, bottom: top + maxY, width: maxX - minX + 1, height: maxY - minY + 1 };
  return { changedPixels: changed, components: componentAreas.length, componentAreas, bounds, maxRgbDelta: maxDelta };
};

const diagnostics = [];
const rows = [];
let hiddenStyleInstalled = false;

try {
  const url = new URL("/", BASE_URL);
  url.searchParams.set("freeze", "1");
  console.log(`Loading production page ${url.toString()}`);
  await page.goto(url.toString(), { waitUntil: "networkidle", timeout: 60000 });
  console.log("Production page loaded; freezing animation and waiting for visible assets.");
  await page.addStyleTag({ content: FREEZE_STYLE });
  await pauseAndWait();
  for (const [width, height] of VIEWPORTS) {
    console.log(`Capturing ${width}x${height}...`);
    await page.setViewportSize({ width, height });
    await pauseAndWait();
    const layout = await measureLayout();
    const filename = `${width}x${height}.png`;
    await page.screenshot({ path: path.join(OUT, filename), type: "png", animations: "disabled" });

    await setNoOverlay(true);
    hiddenStyleInstalled = true;
    const canvasWithWisp = await page.screenshot({ type: "png", animations: "disabled" });
    await toggleDebugParam("noWisp", true);
    const canvasWithoutWisp = await page.screenshot({ type: "png", animations: "disabled" });
    await toggleDebugParam("noWisp", false);
    await toggleDebugParam("noReflection", true);
    const canvasWithoutReflection = await page.screenshot({ type: "png", animations: "disabled" });
    await toggleDebugParam("noReflection", false);
    await setNoOverlay(false);
    hiddenStyleInstalled = false;

    const canvasRaw = await imageRaw(canvasWithWisp);
    const beam = measureBeam(canvasRaw, layout);
    const floor = measureFloor(canvasRaw, layout.floorStart, height);
    const nav = layout.nav;
    let beamPeakLuma = 0;
    let navbarBeamLuma = 0;
    const beamLeft = Math.max(0, Math.floor(width * 0.30));
    const beamRight = Math.min(width, Math.ceil(width * 0.70));
    const beamBottom = Math.min(height, Math.ceil(layout.floorStart * height));
    for (let y = 0; y < beamBottom; y += 1) {
      for (let x = beamLeft; x < beamRight; x += 1) beamPeakLuma = Math.max(beamPeakLuma, lumaAt(canvasRaw, x, y));
    }
    if (nav && beamPeakLuma > 0) {
      const startY = Math.max(0, Math.floor(nav.top));
      const endY = Math.min(height, Math.ceil(nav.bottom));
      for (let y = startY; y < endY; y += 1) {
        for (let x = beamLeft; x < beamRight; x += 1) navbarBeamLuma = Math.max(navbarBeamLuma, lumaAt(canvasRaw, x, y));
      }
    }
    const navbarBrightnessRatio = beamPeakLuma ? Math.max(0, Math.min(1, navbarBeamLuma / beamPeakLuma)) : 0;
    // Mockup beam/nav overlap is 0.933; +0.05 allows capture and antialiasing variance. Mobile keeps the 0.35 target.
    const navbarBeamLimit = layout.layout === "mobile" ? 0.35 : 0.983;
    const smoke = await compareRegion(canvasWithWisp, canvasWithoutWisp, getWispBox(layout), 2);
    const reflectionRegion = {
      left: width * 0.12,
      right: width * 0.88,
      top: Math.max(0, (floor.ringCenter + 0.012) * height),
      bottom: height * 0.99,
    };
    const reflection = await compareRegion(canvasWithWisp, canvasWithoutReflection, reflectionRegion, 2);

    const allLetterImages = layout.letters.length === 5 && new Set(layout.letters.map((item) => item.id)).size === 5;
    const cloudWidth = layout.cloud.right - layout.cloud.left;
    const letterWidth = layout.letterWidth ?? Infinity;
    const bodyRatioPass = beam.bodyCloudRatio >= 0.27 && beam.bodyCloudRatio <= 0.33;
    const coreRatioPass = beam.coreBodyRatio >= 0.12 && beam.coreBodyRatio <= 0.17;
    const crystalIds = new Set(layout.crystals.map((item) => item.id));
    const fiveCrystals = layout.crystals.length === 5 && ["C1", "C2", "C3", "C4", "C5"].every((id) => crystalIds.has(id));
    const noCrystalOverlaps = layout.crystalNavOverlap.length === 0 && layout.crystalCloudOverlap.length === 0 && layout.crystalWordmarkOverlap.length === 0;
    const noHorizontalScroll = layout.scrollWidth <= width;
    const noClippedLetters = allLetterImages && layout.clippedLetters.length === 0;
    const dprLimit = layout.layout === "tablet" || layout.layout === "mobile" ? 1.25 : 1.5;
    const reflectionBounds = reflection.bounds;
    const reflectionVisible = reflection.changedPixels >= 8 && Boolean(reflectionBounds && reflectionBounds.width >= width * 0.10 && reflectionBounds.height >= height * 0.015);
    const wispIsSingle = smoke.components === 1 && smoke.changedPixels >= 6 && Boolean(smoke.bounds);
    const checks = {
      "Aspect layout": layout.layout === layout.expectedLayout,
      "Letters ≤ 0.9× cloud": allLetterImages && letterWidth <= cloudWidth * 0.90 + 1,
      "Beam body/core proportions": bodyRatioPass && coreRatioPass,
      "Five crystals, no overlap": fiveCrystals && noCrystalOverlaps,
      "Navbar clear": Boolean(nav && nav.bottom <= layout.cloud.top + 1),
      "Navigation target size": layout.minTouchTarget >= (width < 1024 ? 44 : 32),
      "Beam behind navbar within limit": navbarBrightnessRatio <= navbarBeamLimit,
      "No horizontal scroll/clipped letters": noHorizontalScroll && noClippedLetters,
      "Render DPR within cap": layout.renderDpr <= dprLimit + 0.02,
      "Production dev badge hidden": !layout.devBadgePresent,
      "Floor fade and ring": floor.maxAdjacentJump <= 18 && floor.ringPeakLuma >= 18,
      "Full SH reflection visible": reflectionVisible,
      "One soft wisp shape": wispIsSingle,
      "Hero fills first screen": Boolean(layout.home && layout.home.height >= height - 1 && layout.canvas?.width >= width - 1 && layout.canvas?.height >= height - 1),
    };
    const failedChecks = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name);
    rows.push({
      ...layout,
      screenshot: filename,
      cloudWidth: Number(cloudWidth.toFixed(1)),
      letterWidth: Number(letterWidth.toFixed(1)),
      beam,
      floor,
      navbarBrightnessRatio: Number(navbarBrightnessRatio.toFixed(4)),
      navbarBeamLuma: Number(navbarBeamLuma.toFixed(2)),
      reflection,
      smoke,
      checks,
      failedChecks,
    });
    console.log(`${width}x${height} ${failedChecks.length ? `FAIL ${failedChecks.join(", ")}` : "PASS all invariants"}`);
    if (failedChecks.length) {
      console.log(JSON.stringify({
        viewport: `${width}x${height}`,
        layout: layout.layout,
        cloud: layout.cloud,
        wordmark: layout.wordmark,
        nav: layout.nav,
        minTouchTarget: layout.minTouchTarget,
        beam,
        floor,
        navbarBrightnessRatio,
        reflection,
        smoke,
        overlaps: {
          nav: layout.crystalNavOverlap,
          cloud: layout.crystalCloudOverlap,
          letters: layout.crystalWordmarkOverlap,
        },
      }));
    }
  }

  // Verify the compact navigation's dialog, focus trap, target sizes, and Escape handling.
  await page.setViewportSize({ width: 390, height: 844 });
  await pauseAndWait();
  const trigger = page.locator(".navbar-compact-header .excel-menu-toggle");
  let menuChecks = {
    "Menu panel visible": false,
    "Modal semantics": false,
    "Initial focus": false,
    "Shift+Tab trap": false,
    "Tab trap": false,
    "Escape closes": false,
    "Focus restored": false,
  };
  if (await trigger.isVisible().catch(() => false)) {
    await trigger.click();
    await page.waitForFunction(() => document.querySelector("#excel-mobile-navigation-menu")?.getAttribute("aria-hidden") === "false");
    await page.waitForFunction(() => document.activeElement === document.querySelector("#excel-mobile-navigation-menu .excel-mobile-menu-links a[href]"));
    const menuState = await page.evaluate(() => ({
      visible: getComputedStyle(document.querySelector("#excel-mobile-navigation-menu")).visibility === "visible",
      modal: document.querySelector("#excel-mobile-navigation-menu")?.getAttribute("aria-modal") === "true",
    }));
    const initialFocus = await page.evaluate(() => document.activeElement === document.querySelector("#excel-mobile-navigation-menu .excel-mobile-menu-links a[href]"));
    await page.keyboard.press("Shift+Tab");
    const reverseTrap = await page.evaluate(() => {
      const focusables = Array.from(document.querySelectorAll("#excel-mobile-navigation-menu a[href], #excel-mobile-navigation-menu button:not([disabled])"));
      return document.activeElement === focusables.at(-1);
    });
    await page.evaluate(() => {
      const focusables = Array.from(document.querySelectorAll("#excel-mobile-navigation-menu a[href], #excel-mobile-navigation-menu button:not([disabled])"));
      focusables.at(-1)?.focus();
    });
    await page.keyboard.press("Tab");
    const forwardTrap = await page.evaluate(() => document.activeElement === document.querySelector("#excel-mobile-navigation-menu .excel-mobile-menu-links a[href]"));
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("#excel-mobile-navigation-menu")?.getAttribute("aria-hidden") === "true");
    await page.waitForFunction(() => document.activeElement === document.querySelector(".navbar-compact-header .excel-menu-toggle"));
    const escapeClosed = await page.evaluate(() => document.querySelector("#excel-mobile-navigation-menu")?.getAttribute("aria-hidden") === "true");
    const focusRestored = await page.evaluate(() => document.activeElement === document.querySelector(".navbar-compact-header .excel-menu-toggle"));
    menuChecks = { "Menu panel visible": menuState.visible, "Modal semantics": menuState.modal, "Initial focus": initialFocus, "Shift+Tab trap": reverseTrap, "Tab trap": forwardTrap, "Escape closes": escapeClosed, "Focus restored": focusRestored };
  } else {
    console.log("Mobile navigation trigger was not visible at 390x844.");
  }

  // A continuous geometry sweep exercises every 40px width at three heights; images are captured for the representative matrix above.
  const sweepRows = [];
  for (const height of SWEEP_HEIGHTS) {
    for (let width = 320; width <= 2560; width += 40) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(35);
      const metrics = await measureLayout();
      const cloudWidth = metrics.cloud.right - metrics.cloud.left;
      const sweepChecks = {
        "Aspect layout": metrics.layout === metrics.expectedLayout,
        "Letters ≤ 0.9× cloud": Boolean(metrics.letterWidth <= cloudWidth * 0.90 + 1),
        "Five crystals/no overlap": metrics.crystals.length === 5 && metrics.crystalNavOverlap.length === 0 && metrics.crystalCloudOverlap.length === 0 && metrics.crystalWordmarkOverlap.length === 0,
        "Navbar clear": Boolean(metrics.nav && metrics.nav.bottom <= metrics.cloud.top + 1),
        "Navigation target size": metrics.minTouchTarget >= (width < 1024 ? 44 : 32),
        "No horizontal scroll/clipping": metrics.scrollWidth <= width && metrics.clippedLetters.length === 0 && metrics.letters.length === 5,
        "Render DPR within cap": metrics.renderDpr <= (metrics.layout === "tablet" || metrics.layout === "mobile" ? 1.25 : 1.5) + 0.02,
        "Production dev badge hidden": !metrics.devBadgePresent,
      };
      const failed = Object.entries(sweepChecks).filter(([, ok]) => !ok).map(([name]) => name);
      if (failed.length) {
        console.log(JSON.stringify({
          sweep: `${width}x${height}`,
          aspect: metrics.viewport.aspect,
          layout: metrics.layout,
          cloud: metrics.cloud,
          wordmark: metrics.wordmark,
          nav: metrics.nav,
          minTouchTarget: metrics.minTouchTarget,
          crystals: metrics.crystals,
          overlaps: { nav: metrics.crystalNavOverlap, cloud: metrics.crystalCloudOverlap, letters: metrics.crystalWordmarkOverlap },
          scrollWidth: metrics.scrollWidth,
          renderDpr: metrics.renderDpr,
        }));
      }
      sweepRows.push({ width, height, aspect: Number((width / height).toFixed(4)), layout: metrics.layout, failed });
    }
  }

  const boundaries = [];
  for (const [height, widths] of [[800, [599, 600, 601]], [1000, [1449, 1450, 1451]], [1000, [1599, 1600, 1601]], [900, [1599, 1600, 1601]], [1000, [1899, 1900, 1901]]]) {
    const threshold = widthThreshold(widths, height);
    const points = [];
    const missingCrystalIds = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(80);
      const metrics = await measureLayout();
      const screenshot = `breakpoint-${threshold}-${width}.png`;
      await page.screenshot({ path: path.join(OUT, screenshot), type: "png", animations: "disabled" });
      points.push({ width, height, ratio: Number((width / height).toFixed(4)), mode: metrics.layout, expected: metrics.expectedLayout, wordmark: metrics.wordmark, cloud: metrics.cloud, nav: metrics.nav, crystals: metrics.crystals, screenshot });
    }
    const rectMetrics = (rect) => ({
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      width: rect.right - rect.left,
      height: rect.bottom - rect.top,
    });
    let maxBoxDelta = 0;
    let maxBoxChange = "none";
    const recordBoxDelta = (name, delta) => {
      if (delta > maxBoxDelta) {
        maxBoxDelta = delta;
        maxBoxChange = name;
      }
    };
    for (let index = 1; index < points.length; index += 1) {
      for (const key of ["wordmark", "cloud", "nav"]) {
        const before = rectMetrics(points[index - 1][key]);
        const after = rectMetrics(points[index][key]);
        for (const edge of Object.keys(before)) recordBoxDelta(`${key}.${edge}`, Math.abs(after[edge] - before[edge]));
      }
      for (const beforeCrystal of points[index - 1].crystals) {
        const afterCrystal = points[index].crystals.find((crystal) => crystal.id === beforeCrystal.id);
        if (!afterCrystal) {
          missingCrystalIds.push(`${points[index - 1].width}→${points[index].width}:${beforeCrystal.id}`);
          recordBoxDelta(`${beforeCrystal.id}.missing`, Infinity);
          continue;
        }
        const before = rectMetrics(beforeCrystal.rect);
        const after = rectMetrics(afterCrystal.rect);
        for (const edge of Object.keys(before)) recordBoxDelta(`${beforeCrystal.id}.${edge}`, Math.abs(after[edge] - before[edge]));
      }
    }
    boundaries.push({ threshold, points, missingCrystalIds, maxBoxChange, maxBoxDelta: Number(maxBoxDelta.toFixed(2)), noSwapJump: maxBoxDelta <= 4 });
  }

  const errors = Object.entries(failures).flatMap(([kind, items]) => items.map((message) => ({ kind, message })));
  diagnostics.push(...errors);
  const thumbs = await Promise.all(rows.map(async (row) => {
    const input = await fs.readFile(path.join(OUT, row.screenshot));
    const resized = await sharp(input).resize(368, 194, { fit: "contain", background: "#050309" }).png().toBuffer();
    const x = (rows.indexOf(row) % 4) * 400 + 16;
    const y = Math.floor(rows.indexOf(row) / 4) * 240 + 34;
    const label = Buffer.from(`<svg width="400" height="240"><rect width="400" height="240" fill="#09060d"/><text x="16" y="24" fill="#f3d9e8" font-size="14" font-family="Arial">${row.viewport.width}×${row.viewport.height} · ${row.layout}</text></svg>`);
    return [{ input: label, left: x - 16, top: y - 34 }, { input: resized, left: x, top: y }];
  }));
  await sharp({ create: { width: 1600, height: Math.ceil(rows.length / 4) * 240, channels: 4, background: "#09060d" } })
    .composite(thumbs.flat())
    .png()
    .toFile(path.join(OUT, "contact-sheet.png"));

  const allFailed = rows.some((row) => row.failedChecks.length) || sweepRows.some((row) => row.failed.length) || boundaries.some((boundary) => !boundary.noSwapJump) || Object.values(menuChecks).some((value) => !value) || diagnostics.length > 0;
  const checkNames = Object.keys(rows[0].checks);
  const report = [
    "# EXCEL Responsive Production Audit",
    "",
    `- Captured: ${new Date().toISOString()}`,
    `- Build target: static production export served with npm start at ${BASE_URL}.`,
    "- Screenshots: device scale factor 1, shader frozen with ?freeze=1; CSS animations and transitions paused.",
    `- Matrix: ${rows.length} screenshots. Continuous resize sweep: ${sweepRows.length} widths (${SWEEP_HEIGHTS.join(", ")}px heights, 320–2560px in 40px steps).`,
    "- Beam and floor measurements sample the canvas with HTML overlays hidden. Beam ratios use a pre-floor row at 62% in compact layouts and 70% in wide layouts. Navbar brightness is measured in the actual composited screenshot. Wisp and reflection visibility are measured by comparing frozen shader renders with each debug layer disabled.",
    "- Reflection check verifies the projected text layer changes pixels across a broad floor region; it does not judge letterform similarity by OCR.",
    "- Compact mode caps canvas DPR at 1.25 and limits the shader loop to 30 fps; the loop pauses for hidden tabs and reduced-motion preferences. The matrix checks the DPR cap and production dev-badge absence.",
    "",
    "## Viewport matrix",
    "",
    `| Viewport | Mode | ${checkNames.map((name) => name).join(" | ")} | Screenshot |` ,
    `|---:|---|${checkNames.map(() => "---").join("|")}|---|`,
    ...rows.map((row) => `| ${row.viewport.width}×${row.viewport.height} | ${row.layout} | ${checkNames.map((name) => row.checks[name] ? "PASS" : "FAIL").join(" | ")} | [capture](./responsive/${row.screenshot}) |`),
    "",
    "## Measured details",
    "",
    "| Viewport | Cloud / letters | Beam body / cloud | Core / body | Nav beam / peak | DPR | Floor edge jump | Ring peak | Wisp components | Reflection pixels | Overlaps/clipping |",
    "|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|",
    ...rows.map((row) => `| ${row.viewport.width}×${row.viewport.height} | ${(row.letterWidth / row.cloudWidth).toFixed(3)} | ${row.beam.bodyCloudRatio.toFixed(3)} | ${row.beam.coreBodyRatio.toFixed(3)} | ${row.navbarBrightnessRatio.toFixed(3)} | ${row.renderDpr.toFixed(2)} | ${row.floor.maxAdjacentJump.toFixed(2)} | ${row.floor.ringPeakLuma.toFixed(1)} | ${row.smoke.components} (${row.smoke.changedPixels}px) | ${row.reflection.changedPixels}px | crystals ${[row.crystalNavOverlap.length, row.crystalCloudOverlap.length, row.crystalWordmarkOverlap.length].join("/")}; clipped letters ${row.clippedLetters.length}; scroll width ${row.scrollWidth}px |`),
    "",
    "## Touch and menu checks",
    "",
    `- Minimum measured navigation target in the viewport matrix: ${Math.min(...rows.map((row) => row.minTouchTarget)).toFixed(1)}px.`,
    ...Object.entries(menuChecks).map(([name, passed]) => `- ${passed ? "PASS" : "FAIL"}: ${name}.`),
    "",
    "## Resize sweep",
    "",
    `- Geometry sweep: ${sweepRows.length - sweepRows.filter((row) => row.failed.length).length}/${sweepRows.length} points passed the checked geometry invariants. Pixel sampling was performed at the screenshot matrix sizes above, not at every sweep point.`,
    ...boundaries.map((boundary) => `- ${boundary.threshold}: ${boundary.points.map((point) => `[${point.width}×${point.height}](./responsive/${point.screenshot}) ratio ${point.ratio} → ${point.mode}`).join("; ")}. Maximum cloud/wordmark/navbar/crystal box-edge change between adjacent widths: ${boundary.maxBoxDelta}px at ${boundary.maxBoxChange} (${boundary.noSwapJump ? "PASS ≤4px" : `FAIL >4px${boundary.missingCrystalIds.length ? `; missing crystals ${boundary.missingCrystalIds.join(", ")}` : ""}`}).`),
    "",
    "## Contact sheet",
    "",
    "![Responsive viewport captures](./responsive/contact-sheet.png)",
    "",
    "## Diagnostics",
    "",
    diagnostics.length ? "| Type | Diagnostic |\n|---|---|\n" + diagnostics.map((item) => `| ${item.kind} | ${item.message.replaceAll("|", "\\|")} |`).join("\n") : "No console errors, page errors, failed requests, HTTP 4xx/5xx responses, or shader compile warnings were observed.",
    "",
    `- Overall result: **${allFailed ? "FAIL: one or more checks need correction" : "PASS: all recorded checks passed"}**. A viewport is only passing when every listed invariant passes.`,
    "",
  ];
  await fs.writeFile(REPORT, report.join("\n"));
  await fs.writeFile(path.join(OUT, "responsive-report.md"), report.join("\n"));
  console.log(`Responsive report: ${REPORT}`);
  if (diagnostics.length) console.error(`Diagnostics found (${diagnostics.length}); see ${REPORT}`);
  if (allFailed) {
    const failedSummary = rows.flatMap((row) => row.failedChecks.map((name) => `${row.viewport.width}x${row.viewport.height}: ${name}`));
    failedSummary.push(...sweepRows.flatMap((row) => row.failed.map((name) => `sweep ${row.width}x${row.height}: ${name}`)));
    failedSummary.push(...boundaries.filter((boundary) => !boundary.noSwapJump).map((boundary) => `breakpoint ${boundary.threshold}: box jump ${boundary.maxBoxDelta}px`));
    for (const [name, passed] of Object.entries(menuChecks)) if (!passed) failedSummary.push(`mobile menu: ${name}`);
    console.error(failedSummary.slice(0, 70).join("\n"));
    process.exitCode = 2;
  }
} finally {
  if (hiddenStyleInstalled) await setNoOverlay(false).catch(() => undefined);
  await context.close().catch(() => undefined);
  await browser.close().catch(() => undefined);
}

function widthThreshold(widths, height) {
  const ratio = widths[1] / height;
  if (ratio === 0.75) return "0.75";
  if (ratio === 1.45) return "1.45";
  if (ratio === 1.60) return "1.6";
  if (Math.abs(ratio - 16 / 9) < 0.000001) return "16:9";
  return "1.9";
}
