"use client";

import { useEffect, useRef, useState } from "react";
import manifest from "../../public/sequence/manifest.json";
import { scrollProgress } from "./scroll-progress";

/** Switch to false to restore the existing live WebGL hero. */
export const USE_SEQUENCE = true;
const BITMAP_LIMIT = 16;
type SequenceSet = "desktop" | "mobile";
type DecodedFrame = ImageBitmap | HTMLImageElement;
type ConnectionNavigator = Navigator & {
  connection?: { saveData?: boolean; effectiveType?: string };
};

function frameUrl(set: SequenceSet, index: number) {
  return `/sequence/${set}/frame-${String(index + 1).padStart(4, "0")}.webp`;
}

function loadingOrder(count: number) {
  const result = [0];
  if (count > 1) result.push(count - 1);
  const ranges: [number, number][] = [[0, count - 1]];
  for (let i = 0; i < ranges.length; i++) {
    const [left, right] = ranges[i];
    if (right - left < 2) continue;
    const middle = Math.floor((left + right) / 2);
    result.push(middle);
    ranges.push([left, middle], [middle, right]);
  }
  return result;
}

async function decodeFrame(blob: Blob): Promise<DecodedFrame> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      // Some browsers support ImageBitmap but cannot decode this format.
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function release(frame: DecodedFrame) {
  if ("close" in frame) frame.close();
}

export default function HeroSequence() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [poster, setPoster] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false });
    const connection = (navigator as ConnectionNavigator).connection;
    const set: SequenceSet = window.innerWidth < 768 || connection?.saveData ||
      connection?.effectiveType === "2g" || connection?.effectiveType === "3g" ? "mobile" : "desktop";
    const count = manifest[set].count;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const abort = new AbortController();
    const blobs = new Map<number, Blob>();
    const decoded = new Map<number, DecodedFrame>();
    const decoding = new Set<number>();
    const order = loadingOrder(count);
    const debug = new URLSearchParams(window.location.search).get("debug") === "1";
    let disposed = false, failed = false, raf = 0, next = 0, fetching = 0;
    let position = scrollProgress.current * (count - 1), previousTarget = position, direction = 1;
    let lastTime = 0, lastDraw = -1, dirty = true, drawn = 0, drawMs = 0, peakDecoded = 0;

    function clearDecoded() {
      for (const frame of decoded.values()) release(frame);
      decoded.clear();
    }
    function fallback() {
      if (disposed || failed) return;
      failed = true;
      abort.abort();
      cancelAnimationFrame(raf);
      if (canvas) canvas.style.opacity = "0";
      clearDecoded();
      blobs.clear();
      setPoster(frameUrl(set, 0));
    }
    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(window.innerWidth * dpr));
      const height = Math.max(1, Math.round(window.innerHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        dirty = true;
      }
    }
    function pump() {
      while (!disposed && !failed && fetching < 6 && next < order.length) {
        const index = order[next++];
        fetching++;
        fetch(frameUrl(set, index), { signal: abort.signal })
          .then(response => {
            if (!response.ok) throw new Error("Frame unavailable");
            return response.blob();
          })
          .then(blob => { if (!disposed) blobs.set(index, blob); })
          .catch(fallback)
          .finally(() => { fetching--; pump(); });
      }
    }
    function requestDecode(index: number) {
      const blob = blobs.get(index);
      if (!blob || decoded.has(index) || decoding.has(index) || decoding.size >= 2) return;
      // Reserve a slot before decoding so in-flight bitmaps cannot exceed the cap.
      if (decoded.size + decoding.size >= BITMAP_LIMIT) {
        const center = Math.round(position);
        const oldest = [...decoded.keys()].find(key => Math.abs(key - center) > 4);
        if (oldest === undefined) return;
        const frame = decoded.get(oldest);
        if (frame) release(frame);
        decoded.delete(oldest);
      }
      decoding.add(index);
      decodeFrame(blob).then(frame => {
        if (disposed || failed) { release(frame); return; }
        decoded.set(index, frame);
        peakDecoded = Math.max(peakDecoded, decoded.size);
        dirty = true;
      }).catch(fallback).finally(() => decoding.delete(index));
    }
    function trim(center: number) {
      while (decoded.size > BITMAP_LIMIT) {
        // Evict the least recently used frame outside the prefetch window.
        const keys = [...decoded.keys()];
        const farthest = keys.find(index => Math.abs(index - center) > 8) ??
          keys.find(index => index !== center) ?? keys[0];
        const frame = decoded.get(farthest);
        if (frame) release(frame);
        decoded.delete(farthest);
      }
    }
    function nearest(target: number) {
      let best = -1, distance = Infinity;
      for (const index of decoded.keys()) {
        const d = Math.abs(index - target);
        if (d < distance) { best = index; distance = d; }
      }
      return best;
    }
    function tick(time: number) {
      if (disposed || failed || !canvas || !context) return;
      const target = Math.max(0, Math.min(count - 1, scrollProgress.current * (count - 1)));
      if (target !== previousTarget) direction = target > previousTarget ? 1 : -1;
      const dt = lastTime ? Math.min(50, time - lastTime) : 16;
      lastTime = time;
      previousTarget = target;
      position += (target - position) * (1 - Math.exp(-dt / 75));
      if (Math.abs(target - position) < 0.015) position = target;
      const index = Math.round(position);
      requestDecode(index);
      // Decode in the direction of travel while retaining nearby frames.
      for (let d = 1; d <= 8; d++) {
        const ahead = index + direction * d;
        if (ahead >= 0 && ahead < count) requestDecode(ahead);
      }
      if (!decoded.size && !decoding.size) {
        const available = [...blobs.keys()].sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
        if (available.length) requestDecode(available[0]);
      }
      const available = nearest(index);
      const frame = decoded.get(available);
      if (frame && (dirty || available !== lastDraw)) {
        const start = performance.now();
        const scale = Math.max(canvas.width / frame.width, canvas.height / frame.height);
        const w = frame.width * scale, h = frame.height * scale;
        context.drawImage(frame, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        drawMs += performance.now() - start;
        drawn++;
        canvas.style.opacity = "1";
        if (debug) {
          canvas.dataset.drawMeanMs = (drawMs / drawn).toFixed(3);
          canvas.dataset.drawCount = String(drawn);
          canvas.dataset.peakDecoded = String(peakDecoded);
          canvas.dataset.frame = String(available + 1);
          canvas.dataset.visibleFraction = Math.min(1, canvas.width / w).toFixed(3);
        }
        lastDraw = available;
        dirty = false;
        // Refresh insertion order for the current frame.
        decoded.delete(available);
        decoded.set(available, frame);
      }
      trim(index);
      raf = requestAnimationFrame(tick);
    }

    // Defer the initial update so the server-rendered poster stays visible.
    queueMicrotask(() => {
      if (disposed) return;
      setPoster(frameUrl(set, motion.matches ? count - 1 : 0));
      if (motion.matches || !context) return;
      resize();
      pump();
      raf = requestAnimationFrame(tick);
    });
    const onMotionChange = () => {
      if (motion.matches) {
        failed = true;
        abort.abort();
        cancelAnimationFrame(raf);
        clearDecoded();
        blobs.clear();
        if (canvas) canvas.style.opacity = "0";
        setPoster(frameUrl(set, count - 1));
      } else {
        // Reinitialize the loader when the preference changes.
        window.location.reload();
      }
    };
    window.addEventListener("resize", resize);
    motion.addEventListener("change", onMotionChange);
    return () => {
      disposed = true;
      abort.abort();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      motion.removeEventListener("change", onMotionChange);
      clearDecoded();
      blobs.clear();
    };
  }, []);

  return (
    <div aria-hidden style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#000" }}>
      <picture>
        {/* Start with the small poster so data-saving clients never request
            desktop frames before the connection preference is available. */}
        {!poster && <source media="(prefers-reduced-motion: reduce)" srcSet={frameUrl("mobile", manifest.mobile.count - 1)} />}
        <img src={poster ?? frameUrl("mobile", 0)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
      </picture>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0 }} />
    </div>
  );
}
