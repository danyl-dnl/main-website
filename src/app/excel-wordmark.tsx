"use client";
import { useEffect, useRef } from "react";
import Image, { type StaticImageData } from "next/image";
import letterELeftImage from "./assets/letters/letter-e-left.png";
import letterXImage from "./assets/letters/letter-x.png";
import letterCImage from "./assets/letters/letter-c.png";
import letterERightImage from "./assets/letters/letter-e-right.png";
import letterLImage from "./assets/letters/letter-l.png";

const BOX_X = 508;
const BOX_Y = 421;
const BOX_W = 605; // 508..1113 on 1600x900 stage (31.75%..69.5625%)
const BOX_H = 169; // 421..590 on 1600x900 stage (46.7778%..65.5556%)
const STRING_TOP_Y = 330;
const MOBILE_STRING_TOP_Y = 235;

interface StringAnchor {
  id: string;
  /** Target x on the 1600x900 stage (and top anchor x at y=330). */
  x: number;
  /** Y on the 1600x900 stage where the string meets this letter. */
  attachY: number;
  /** Y on the 1600x900 stage where the string emerges from behind the clouds. */
  cloudEdgeY: number;
}

interface LetterSpec {
  id: "E1" | "X" | "C" | "E2" | "L";
  src: StaticImageData;
  core: { x: number; y: number; w: number; h: number };
  target: { x: number; y: number; w: number; h: number };
  scaleX?: number;
  offsetX?: number;
  offsetY?: number;
  strings?: StringAnchor[];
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
    strings: [
      { id: "S1", x: 528, attachY: 438, cloudEdgeY: 330 },
      { id: "S2", x: 586, attachY: 435, cloudEdgeY: 330 },
      { id: "S3", x: 620, attachY: 430.5, cloudEdgeY: 335 },
    ],
  },
  {
    id: "X",
    src: letterXImage,
    core: { x: 168, y: 182, w: 492, h: 373 },
    target: { x: 658, y: 444, w: 128, h: 124 },
    scaleX: 0.782,
  },
  {
    id: "C",
    src: letterCImage,
    core: { x: 58, y: 211, w: 363, h: 308 },
    target: { x: 785, y: 473, w: 104, h: 86 },
    scaleX: 1.026,
    strings: [{ id: "S4", x: 852, attachY: 475, cloudEdgeY: 376 }],
  },
  {
    id: "E2",
    src: letterERightImage,
    core: { x: 85, y: 166, w: 351, h: 380 },
    target: { x: 900, y: 443, w: 103, h: 128 },
    scaleX: 0.871,
    offsetX: 4,
    offsetY: 4,
    strings: [
      { id: "S5", x: 914, attachY: 463.5, cloudEdgeY: 374 },
      { id: "S6", x: 985, attachY: 449, cloudEdgeY: 379 },
    ],
  },
  {
    id: "L",
    src: letterLImage,
    core: { x: 4, y: 199, w: 349, h: 361 },
    target: { x: 1018, y: 498, w: 95, h: 92 },
    scaleX: 1.068,
    offsetX: 11,
    strings: [
      { id: "S7", x: 1040, attachY: 501, cloudEdgeY: 366 },
      { id: "S8", x: 1069, attachY: 567.5, cloudEdgeY: 348 },
    ],
  },
];

/**
 * Lower edge of the cloud artwork, measured from clouds.webp, for 97 evenly spaced columns
 * across the artwork (left to right). 0 = top of the artwork, 1 = bottom of the artwork.
 * Used on phones so each string stays hidden behind the clouds and only appears below them.
 */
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

/** Opacity of the 3 fade-in segments and the main segment of each phone string. */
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

/**
 * Compact (phone/tablet) layouts: the cloud artwork is drawn by the page shader, so the strings
 * cannot be hidden behind it with z-index. Instead, work out where the cloud's lower edge sits above
 * each string (same maths as the shader) and make the string invisible down to that point.
 */
export function layoutCompactStrings(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>(".wordmark-strings-compact");
  const main = root.closest("main");
  if (!svg || !main) return;
  const rect = svg.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return; // hidden on desktop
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
  const xScale = vb.width / rect.width; // SVG units per CSS px
  const yScale = vb.height / rect.height;

  const ids = new Set<string>();
  svg.querySelectorAll<SVGLineElement>("[data-mobile-string]").forEach((l) => ids.add(l.getAttribute("data-mobile-string") ?? ""));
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
    const edgeUser = vb.y + (edgeCssY + 5 - rect.top) * yScale; // 5px margin below the cloud
    const fade = 16 * yScale;
    // never start closer to the letter than the fade length + 4px, and never above the original top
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

/** Renders the five separated EXCEL letters and their 8 attached 1px hanging strings. */
export default function ExcelWordmark() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const apply = () => layoutCompactStrings(root);
    apply();
    const frame = requestAnimationFrame(apply);
    const observer = new ResizeObserver(apply);
    observer.observe(root);
    const main = root.closest("main");
    if (main) observer.observe(main);
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", apply);
      window.removeEventListener("orientationchange", apply);
    };
  }, []);

  const computedLetters = LETTERS.map((spec) => {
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

    // Strings are vertical; attachY is where each one meets solid letter metal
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
        topX: st.x - BOX_X,
        topY,
        mobTopY,
        endX: st.x - BOX_X, // same x as the top, so the string hangs straight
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

  const allStrings = computedLetters.flatMap((l) => l.strings);

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="EXCEL"
      className="scene-wordmark pointer-events-none select-none z-20"
    >
      {/* Desktop: 8 thin 1px hanging strings */}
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
              <stop offset="100%" stopColor="#fdebf5" stopOpacity="0.8" />
            </linearGradient>
          ))}
        </defs>
        {allStrings.map((s) => (
          <line
            key={s.id}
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

      {/* Mobile (< md): extended strings so tops stay behind the clouds */}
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
          // Plain lines instead of a gradient stroke: gradients on non-scaling strokes render as a flat
          // bright line in iOS/WebKit. A short stepped fade (3 faint segments) gives the same soft emergence.
          const fade = 16;
          const y0 = s.mobTopY + (s.mobEmergeT * (s.endY - s.mobTopY));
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

      {computedLetters.map(({ id, src, pngLeft, pngTop, pngW, pngH }) => (
        <Image
          key={id}
          src={src}
          alt=""
          aria-hidden
          priority
          data-letter={id}
          className="max-w-none select-none pointer-events-none"
          style={{
            position: "absolute",
            left: `${((pngLeft - BOX_X) / BOX_W) * 100}%`,
            top: `${((pngTop - BOX_Y) / BOX_H) * 100}%`,
            width: `${(pngW / BOX_W) * 100}%`,
            height: `${(pngH / BOX_H) * 100}%`,
            filter: id === "L"
              ? "saturate(0.95) brightness(1.22) hue-rotate(8deg)"
              : "saturate(0.72) brightness(1.28) hue-rotate(-10deg)",
          }}
        />
      ))}
    </div>
  );
}
