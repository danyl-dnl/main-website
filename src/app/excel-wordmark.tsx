"use client";

import { useEffect, useMemo, useRef } from "react";
import Image, { type StaticImageData } from "next/image";
import letterELeftImage from "./assets/letters/letter-e-left.png";
import letterXImage from "./assets/letters/letter-x.png";
import letterCImage from "./assets/letters/letter-c.png";
import letterERightImage from "./assets/letters/letter-e-right.png";
import letterLImage from "./assets/letters/letter-l.png";
import { emitHeroPulse, getHeroIntroElapsed, heroPointer } from "./hero-bus";

const BOX_X = 508;
const BOX_Y = 421;
const BOX_W = 605;
const BOX_H = 169;
const STRING_TOP_Y = 330;
const MOBILE_STRING_TOP_Y = 235;

interface StringAnchor {
  id: string;
  x: number;
  attachY: number;
  cloudEdgeY: number;
}

interface GlintPoint {
  /** Normalized position within the letter target box [0..1] */
  rx: number;
  ry: number;
  size: number;
  phase: number;
}

interface LetterSpec {
  id: "E1" | "X" | "C" | "E2" | "L";
  src: StaticImageData;
  core: { x: number; y: number; w: number; h: number };
  target: { x: number; y: number; w: number; h: number };
  scaleX?: number;
  offsetX?: number;
  offsetY?: number;
  introDelay: number;
  strings?: StringAnchor[];
  glints: GlintPoint[];
}

const LETTERS: LetterSpec[] = [
  {
    id: "E1",
    src: letterELeftImage,
    core: { x: 77, y: 51, w: 401, h: 405 },
    target: { x: 508, y: 421, w: 135, h: 132 },
    scaleX: 1.033,
    offsetX: -7,
    offsetY: 3,
    introDelay: 1.62,
    strings: [
      { id: "S1", x: 528, attachY: 438, cloudEdgeY: 330 },
      { id: "S2", x: 586, attachY: 435, cloudEdgeY: 330 },
      { id: "S3", x: 620, attachY: 430.5, cloudEdgeY: 335 },
    ],
    glints: [
      { rx: 0.16, ry: 0.18, size: 22, phase: 0.2 },
      { rx: 0.12, ry: 0.84, size: 26, phase: 1.9 },
    ],
  },
  {
    id: "X",
    src: letterXImage,
    core: { x: 168, y: 182, w: 492, h: 373 },
    target: { x: 658, y: 444, w: 128, h: 124 },
    scaleX: 0.782,
    introDelay: 1.74,
    glints: [
      { rx: 0.50, ry: 0.48, size: 30, phase: 0.9 },
      { rx: 0.86, ry: 0.86, size: 20, phase: 3.1 },
    ],
  },
  {
    id: "C",
    src: letterCImage,
    core: { x: 58, y: 211, w: 363, h: 308 },
    target: { x: 785, y: 473, w: 104, h: 86 },
    scaleX: 1.026,
    introDelay: 1.86,
    strings: [{ id: "S4", x: 852, attachY: 475, cloudEdgeY: 376 }],
    glints: [{ rx: 0.14, ry: 0.45, size: 22, phase: 2.4 }],
  },
  {
    id: "E2",
    src: letterERightImage,
    core: { x: 85, y: 166, w: 351, h: 380 },
    target: { x: 900, y: 443, w: 103, h: 128 },
    scaleX: 0.871,
    offsetX: 4,
    offsetY: 4,
    introDelay: 1.98,
    strings: [
      { id: "S5", x: 914, attachY: 463.5, cloudEdgeY: 374 },
      { id: "S6", x: 985, attachY: 449, cloudEdgeY: 379 },
    ],
    glints: [
      { rx: 0.82, ry: 0.14, size: 20, phase: 1.3 },
      { rx: 0.20, ry: 0.82, size: 18, phase: 4.0 },
    ],
  },
  {
    id: "L",
    src: letterLImage,
    core: { x: 4, y: 199, w: 349, h: 361 },
    target: { x: 1018, y: 498, w: 95, h: 92 },
    scaleX: 1.068,
    offsetX: 11,
    introDelay: 2.10,
    strings: [
      { id: "S7", x: 1040, attachY: 501, cloudEdgeY: 366 },
      { id: "S8", x: 1069, attachY: 567.5, cloudEdgeY: 348 },
    ],
    glints: [{ rx: 0.88, ry: 0.86, size: 24, phase: 2.8 }],
  },
];

const CLOUD_BOTTOM_QY = [
  0.670, 0.672, 0.667, 0.665, 0.670, 0.675, 0.670, 0.670, 0.680, 0.713, 0.743, 0.748,
  0.772, 0.787, 0.802, 0.810, 0.815, 0.820, 0.820, 0.815, 0.802, 0.802, 0.782, 0.775,
  0.777, 0.795, 0.830, 0.840, 0.868, 0.877, 0.880, 0.880, 0.877, 0.880, 0.865, 0.853,
  0.858, 0.877, 0.887, 0.915, 0.925, 0.932, 0.963, 0.980, 0.980, 0.985, 0.985, 0.983,
  0.973, 0.955, 0.945, 0.930, 0.932, 0.950, 0.955, 0.950, 0.950, 0.945, 0.925, 0.915,
  0.910, 0.910, 0.915, 0.925, 0.938, 0.963, 0.980, 0.993, 0.998, 1.000, 1.000, 0.990,
  0.980, 0.963, 0.938, 0.915, 0.882, 0.877, 0.890, 0.897, 0.900, 0.900, 0.897, 0.890,
  0.877, 0.865, 0.850, 0.823, 0.792, 0.762, 0.752, 0.745, 0.730, 0.725, 0.723, 0.102,
  0.095,
];

const STRING_SEGMENTS = [0.14, 0.32, 0.5, 0.7];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function cloudBottomQy(qx: number) {
  const last = CLOUD_BOTTOM_QY.length - 1;
  const f = clamp01(qx) * last;
  const i = Math.min(Math.floor(f), last - 1);
  return mixN(CLOUD_BOTTOM_QY[i], CLOUD_BOTTOM_QY[i + 1], f - i);
}

export function layoutCompactStrings(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>(".wordmark-strings-compact");
  const main = root.closest("main");
  if (!svg || !main) return;
  const rect = svg.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  const view = main.getBoundingClientRect();
  const W = view.width;
  const H = view.height;
  if (W < 1 || H < 1) return;

  const aspect = W / H;
  const fit = Math.pow(Math.min(1, aspect / 1.78), 0.55);
  const ax = aspect / fit;
  const progress = clamp01((aspect - 0.75) / 0.7);
  let ratio = mixN(0.96, 0.9, smoothstep(0.75, 0.8, aspect));
  ratio = mixN(ratio, 859 / 1600, smoothstep(1.35, 1.45, aspect));
  const topFrac = mixN(0.3, 0.3101, progress) + (W < 768 ? 0.08 : 0);
  const cloudW = ratio * ax;
  const cloudH = ratio * (287 / 859) * aspect;

  const vb = svg.viewBox.baseVal;
  const xScale = vb.width / rect.width;
  const yScale = vb.height / rect.height;

  const ids = new Set<string>();
  svg.querySelectorAll<SVGLineElement>("[data-mobile-string]").forEach((l) => {
    ids.add(l.getAttribute("data-mobile-string") ?? "");
  });
  ids.forEach((id) => {
    const segs = Array.from(svg.querySelectorAll<SVGLineElement>(`[data-mobile-string="${id}"]`)).sort(
      (p, q) => Number(p.getAttribute("data-seg")) - Number(q.getAttribute("data-seg")),
    );
    if (!id || segs.length < 4) return;
    const x = segs[0].x1.baseVal.value;
    const yEnd = segs[3].y2.baseVal.value;
    const xCss = rect.left - view.left + (x - vb.x) / xScale;
    const qx = ((xCss / W - 0.5) * ax - 0.015) / cloudW + 0.5;
    const edgeCssY = view.top + (topFrac + (cloudBottomQy(qx) - 0.5) * cloudH) * H;
    const edgeUser = vb.y + (edgeCssY + 5 - rect.top) * yScale;
    const fade = 16 * yScale;
    const start = Math.min(Math.max(edgeUser, vb.y), yEnd - fade - 4 * yScale);
    const unit = fade / 3;
    segs.forEach((seg, k) => {
      const from = k < 3 ? start + unit * k : start + fade;
      const to = k < 3 ? start + unit * (k + 1) : yEnd;
      seg.setAttribute("y1", from.toFixed(2));
      seg.setAttribute("y2", Math.max(to, from).toFixed(2));
    });
  });
}

interface LetterPhysics {
  swing: number;
  swingVel: number;
  bobY: number;
  bobVel: number;
  tiltX: number;
  tiltY: number;
  flare: number;
}

/** Renders the exact EXCEL chrome letters with spring-pendulum physics, live strings, and 4-point star glints. */
export default function ExcelWordmark() {
  const rootRef = useRef<HTMLDivElement>(null);
  const letterWrapRefs = useRef<Array<HTMLDivElement | null>>([]);
  const glintRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const wideLineRefs = useRef<Record<string, SVGLineElement | null>>({});
  const physicsRef = useRef<LetterPhysics[]>(
    LETTERS.map(() => ({ swing: 0, swingVel: 0, bobY: 0, bobVel: 0, tiltX: 0, tiltY: 0, flare: 0 })),
  );

  const computedLetters = useMemo(() => {
    return LETTERS.map((spec) => {
      const scale = spec.target.h / spec.core.h;
      const sx = spec.scaleX ?? 1;
      const dx = spec.offsetX ?? 0;
      const dy = spec.offsetY ?? 0;
      const pngW = spec.src.width * scale * sx;
      const pngH = spec.src.height * scale;
      const scaledCoreW = spec.core.w * scale * sx;
      const targetCx = spec.target.x + spec.target.w / 2 + dx;
      const coreLeft = targetCx - scaledCoreW / 2;
      const pngLeft = coreLeft - spec.core.x * scale * sx;
      const pngTop = spec.target.y + dy - spec.core.y * scale;

      const strings = (spec.strings ?? []).map((st) => {
        const topY = STRING_TOP_Y - BOX_Y;
        const mobTopY = MOBILE_STRING_TOP_Y - BOX_Y;
        const endY = st.attachY - BOX_Y;
        const span = Math.max(endY - topY, 1);
        const mobSpan = Math.max(endY - mobTopY, 1);
        const emergeT = Math.min(Math.max((st.cloudEdgeY - STRING_TOP_Y - 1) / span, 0), 0.72);
        const fadeEndT = Math.min(emergeT + 6 / span, 0.86);
        const mobEmergeT = Math.min(Math.max((st.cloudEdgeY - MOBILE_STRING_TOP_Y + 5) / mobSpan, 0), 0.84);
        const mobFadeEndT = Math.min(mobEmergeT + 24 / mobSpan, 0.94);
        return {
          id: st.id,
          letterId: spec.id,
          topX: st.x - BOX_X,
          topY,
          mobTopY,
          endX: st.x - BOX_X,
          endY,
          emergeT,
          fadeEndT,
          mobEmergeT,
          mobFadeEndT,
        };
      });

      return {
        ...spec,
        pngLeft,
        pngTop,
        pngW,
        pngH,
        strings,
      };
    });
  }, []);

  const allStrings = useMemo(() => computedLetters.flatMap((l) => l.strings), [computedLetters]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const applyStrings = () => layoutCompactStrings(root);
    applyStrings();
    const initFrame = requestAnimationFrame(applyStrings);
    const observer = new ResizeObserver(applyStrings);
    observer.observe(root);
    const main = root.closest("main");
    if (main) observer.observe(main);
    window.addEventListener("resize", applyStrings);
    window.addEventListener("orientationchange", applyStrings);

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = ev.matches;
    };
    reducedMotionQuery.addEventListener("change", onMotionChange);

    let alive = true;
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = 0;
      if (!alive) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (document.hidden || window.scrollY > window.innerHeight * 1.15) {
        rafId = requestAnimationFrame(animate);
        return;
      }

      const introElapsed = getHeroIntroElapsed(now);
      const tSec = now * 0.001;
      const scrollNorm = Math.min(1, window.scrollY / Math.max(window.innerHeight, 1));

      // Global subtle 3D parallax for the wordmark container
      const rootTx = reducedMotion ? 0 : -heroPointer.nx * 10;
      const rootTy = reducedMotion ? 0 : -heroPointer.ny * 6 - scrollNorm * 42;
      root.style.setProperty("--wm-px", `${rootTx.toFixed(2)}px`);
      root.style.setProperty("--wm-py", `${rootTy.toFixed(2)}px`);

      for (let i = 0; i < computedLetters.length; i++) {
        const spec = computedLetters[i];
        const ph = physicsRef.current[i];
        const el = letterWrapRefs.current[i];
        if (!el) continue;

        // Staggered intro drop-in from behind the cloud veil
        const rawP = reducedMotion ? 1 : clamp01((introElapsed - spec.introDelay) / 0.95);
        const dropEase = rawP >= 1
          ? 1
          : 1 + 1.85 * Math.pow(rawP - 1, 3) + 0.85 * Math.pow(rawP - 1, 2);
        const opacity = smoothstep(0.0, 0.28, rawP) * (1 - scrollNorm * 0.85);
        const introY = (1 - dropEase) * -86;

        // Intro glint sweep wave passing left -> right across E X C E L at ~2.35s - 3.15s
        const sweepCenter = (introElapsed - 2.35) * 6.0;
        const sweepBoost = reducedMotion ? 0 : Math.exp(-Math.pow(i - sweepCenter, 2) * 1.8);

        // Spring-damped pendulum + vertical bob physics
        const idleSwing = reducedMotion ? 0 : Math.sin(tSec * (0.75 + i * 0.09) + i * 1.3) * 0.75;
        const idleBob = reducedMotion ? 0 : Math.sin(tSec * (0.95 + i * 0.11) + i * 1.7) * 1.6;

        const swingAcc = -18 * (ph.swing - idleSwing) - 3.8 * ph.swingVel;
        ph.swingVel += swingAcc * dt;
        ph.swing += ph.swingVel * dt;

        const bobAcc = -28 * (ph.bobY - idleBob) - 5.2 * ph.bobVel;
        ph.bobVel += bobAcc * dt;
        ph.bobY += ph.bobVel * dt;

        // Smooth 3D tilt toward cursor when near
        let targetTiltX = 0;
        let targetTiltY = 0;
        if (heroPointer.active && !reducedMotion && rawP > 0.8) {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          const dx = heroPointer.clientX - cx;
          const dy = heroPointer.clientY - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < 260) {
            const w = 1 - dist / 260;
            targetTiltY = Math.max(-18, Math.min(18, (dx / 120) * 16 * w));
            targetTiltX = Math.max(-16, Math.min(16, (-dy / 120) * 14 * w));
            ph.flare = Math.max(ph.flare, w * 0.65);
          }
        }
        ph.tiltX += (targetTiltX - ph.tiltX) * Math.min(1, dt * 10);
        ph.tiltY += (targetTiltY - ph.tiltY) * Math.min(1, dt * 10);
        ph.flare *= Math.exp(-dt * 3.0);

        const totalY = introY + ph.bobY;
        const totalGlow = Math.min(1.5, ph.flare + sweepBoost * 1.15);

        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `perspective(900px) translate3d(0px, ${totalY.toFixed(2)}px, 0px) rotateZ(${ph.swing.toFixed(2)}deg) rotateX(${ph.tiltX.toFixed(2)}deg) rotateY(${ph.tiltY.toFixed(2)}deg)`;

        const bright = (spec.id === "L" ? 1.22 : 1.28) + totalGlow * 0.28;
        const sat = (spec.id === "L" ? 0.95 : 0.72) + totalGlow * 0.35;
        const hue = spec.id === "L" ? 8 : -10;
        el.style.filter = `saturate(${sat.toFixed(2)}) brightness(${bright.toFixed(2)}) hue-rotate(${hue}deg) drop-shadow(0 0 ${(totalGlow * 14).toFixed(1)}px rgba(242, 77, 204, ${(0.25 + totalGlow * 0.45).toFixed(2)}))`;

        // Sync desktop hanging strings to live letter displacement + intro draw-down
        const swingRad = (ph.swing * Math.PI) / 180;
        const letterPivotX = spec.target.x - BOX_X + spec.target.w * 0.5;
        const letterPivotY = spec.target.y - BOX_Y;
        for (const st of spec.strings) {
          const line = wideLineRefs.current[st.id];
          if (!line) continue;
          const strReveal = reducedMotion ? 1 : clamp01((introElapsed - (spec.introDelay - 0.25)) / 0.55);
          const relX = st.endX - letterPivotX;
          const relY = st.endY - letterPivotY;
          const rotDx = relX * Math.cos(swingRad) - relY * Math.sin(swingRad) - relX;
          const liveEndX = st.endX + rotDx;
          const liveEndY = st.topY + (st.endY + totalY - st.topY) * strReveal;
          line.setAttribute("x2", liveEndX.toFixed(2));
          line.setAttribute("y2", liveEndY.toFixed(2));
          line.setAttribute("opacity", (strReveal * (1 - scrollNorm * 0.85)).toFixed(3));
        }

        // Animate 4-point chrome star glints
        spec.glints.forEach((g, gi) => {
          const gEl = glintRefs.current[`${spec.id}-${gi}`];
          if (!gEl) return;
          const twinkle = 0.55 + 0.45 * Math.sin(tSec * 2.1 + g.phase);
          const gScale = (0.65 + 0.45 * twinkle + totalGlow * 0.85) * smoothstep(0.6, 1.0, rawP);
          const gRot = (tSec * 12 + g.phase * 30 + ph.tiltY * 2) % 360;
          gEl.style.opacity = Math.min(1, (0.52 * twinkle + totalGlow * 0.75) * opacity).toFixed(3);
          gEl.style.transform = `translate(-50%, -50%) scale(${gScale.toFixed(3)}) rotate(${gRot.toFixed(1)}deg)`;
        });
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(initFrame);
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", applyStrings);
      window.removeEventListener("orientationchange", applyStrings);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
    };
  }, [computedLetters]);

  const pluckLetter = (index: number, e: React.MouseEvent | React.PointerEvent, strong: boolean) => {
    const ph = physicsRef.current[index];
    if (!ph) return;
    const dir = (index % 2 === 0 ? 1 : -1) * (strong ? 1 : 0.45);
    ph.swingVel += dir * (strong ? 26 : 12);
    ph.bobVel += strong ? 48 : 16;
    ph.flare = strong ? 1.35 : 0.75;

    // Subtle chain reaction to neighboring letters
    const prev = physicsRef.current[index - 1];
    const next = physicsRef.current[index + 1];
    if (prev) prev.swingVel -= dir * (strong ? 9 : 3);
    if (next) next.swingVel -= dir * (strong ? 9 : 3);

    if (strong) {
      emitHeroPulse(e.clientX, e.clientY, 1.25);
    }
  };

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="EXCEL"
      className="scene-wordmark pointer-events-none select-none z-20"
    >
      {/* Desktop: 8 thin 1px live-tracked hanging strings */}
      <svg
        aria-hidden="true"
        viewBox={`0 ${STRING_TOP_Y - BOX_Y} ${BOX_W} ${BOX_H + (BOX_Y - STRING_TOP_Y)}`}
        preserveAspectRatio="none"
        className="wordmark-strings-wide pointer-events-none select-none overflow-visible"
        style={{
          position: "absolute",
          left: 0,
          top: `${((STRING_TOP_Y - BOX_Y) / BOX_H) * 100}%`,
          width: "100%",
          height: `${((BOX_H + (BOX_Y - STRING_TOP_Y)) / BOX_H) * 100}%`,
        }}
      >
        <defs>
          {allStrings.map((s) => (
            <linearGradient
              key={s.id}
              id={`excel-string-grad-${s.id}`}
              gradientUnits="userSpaceOnUse"
              x1={s.topX}
              y1={s.topY}
              x2={s.endX}
              y2={s.endY}
            >
              <stop offset="0%" stopColor="#f6cbe3" stopOpacity="0" />
              <stop offset={`${(s.emergeT * 100).toFixed(1)}%`} stopColor="#f6cbe3" stopOpacity="0" />
              <stop offset={`${(s.fadeEndT * 100).toFixed(1)}%`} stopColor="#f6cbe3" stopOpacity="0.46" />
              <stop offset="90%" stopColor="#f9d8eb" stopOpacity="0.64" />
              <stop offset="100%" stopColor="#fdebf5" stopOpacity="0.82" />
            </linearGradient>
          ))}
        </defs>
        {allStrings.map((s) => (
          <line
            key={s.id}
            ref={(el) => {
              wideLineRefs.current[s.id] = el;
            }}
            data-string={s.id}
            x1={s.topX}
            y1={s.topY}
            x2={s.endX}
            y2={s.endY}
            stroke={`url(#excel-string-grad-${s.id})`}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>

      {/* Mobile (< md): extended strings emerging cleanly below clouds */}
      <svg
        aria-hidden="true"
        viewBox={`0 ${MOBILE_STRING_TOP_Y - BOX_Y} ${BOX_W} ${BOX_H + (BOX_Y - MOBILE_STRING_TOP_Y)}`}
        preserveAspectRatio="none"
        className="wordmark-strings-compact pointer-events-none select-none overflow-visible"
        style={{
          position: "absolute",
          left: 0,
          top: `${((MOBILE_STRING_TOP_Y - BOX_Y) / BOX_H) * 100}%`,
          width: "100%",
          height: `${((BOX_H + (BOX_Y - MOBILE_STRING_TOP_Y)) / BOX_H) * 100}%`,
        }}
      >
        {allStrings.map((s) => {
          const fade = 16;
          const y0 = s.mobTopY + s.mobEmergeT * (s.endY - s.mobTopY);
          const unit = fade / 3;
          return STRING_SEGMENTS.map((seg, k) => {
            const from = k < 3 ? y0 + unit * k : y0 + fade;
            const to = k < 3 ? y0 + unit * (k + 1) : s.endY;
            return (
              <line
                key={`${s.id}-${k}`}
                data-mobile-string={s.id}
                data-seg={k}
                x1={s.topX}
                y1={from}
                x2={s.endX}
                y2={Math.max(to, from)}
                style={{ stroke: "#f9d8eb", strokeOpacity: seg, strokeWidth: 1 }}
                vectorEffect="non-scaling-stroke"
              />
            );
          });
        })}
      </svg>

      {/* Interactive Chrome Letters + Procedural 4-Point Star Glints */}
      {computedLetters.map((letter, idx) => {
        const leftPct = ((letter.pngLeft - BOX_X) / BOX_W) * 100;
        const topPct = ((letter.pngTop - BOX_Y) / BOX_H) * 100;
        const widthPct = (letter.pngW / BOX_W) * 100;
        const heightPct = (letter.pngH / BOX_H) * 100;

        // Tight interactive hit area aligned to the visible letter core
        const hitLeft = ((letter.target.x - letter.pngLeft) / letter.pngW) * 100;
        const hitTop = ((letter.target.y - letter.pngTop) / letter.pngH) * 100;
        const hitW = (letter.target.w / letter.pngW) * 100;
        const hitH = (letter.target.h / letter.pngH) * 100;

        return (
          <div
            key={letter.id}
            ref={(el) => {
              letterWrapRefs.current[idx] = el;
            }}
            data-letter-wrap={letter.id}
            className="pointer-events-none select-none will-change-transform"
            style={{
              position: "absolute",
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${widthPct}%`,
              height: `${heightPct}%`,
              transformOrigin: "50% 8%",
              opacity: 0,
            }}
          >
            <Image
              src={letter.src}
              alt=""
              aria-hidden
              priority
              data-letter={letter.id}
              className="h-full w-full max-w-none select-none pointer-events-none"
            />

            {/* Interactive wind-chime hitbox */}
            <div
              onPointerEnter={(e) => pluckLetter(idx, e, false)}
              onClick={(e) => {
                e.stopPropagation();
                pluckLetter(idx, e, true);
              }}
              className="pointer-events-auto absolute cursor-pointer"
              style={{
                left: `${hitLeft}%`,
                top: `${hitTop}%`,
                width: `${hitW}%`,
                height: `${hitH}%`,
              }}
            />

            {/* Procedural 4-point chrome lens flares */}
            {letter.glints.map((g, gi) => (
              <span
                key={`${letter.id}-g-${gi}`}
                ref={(el) => {
                  glintRefs.current[`${letter.id}-${gi}`] = el;
                }}
                aria-hidden="true"
                className="excel-chrome-glint pointer-events-none absolute"
                style={{
                  left: `${hitLeft + g.rx * hitW}%`,
                  top: `${hitTop + g.ry * hitH}%`,
                  width: `${g.size}px`,
                  height: `${g.size}px`,
                  opacity: 0,
                }}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
