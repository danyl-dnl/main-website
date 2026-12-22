"use client";
import { useEffect, useRef } from "react";
import Image, { type StaticImageData } from "next/image";
import { WordmarkOrbitRings } from "@/components/home/multiverse-elements";
import letterELeftImage from "./assets/letters/letter-e-left.png";
import letterXImage from "./assets/letters/letter-x.png";
import letterCImage from "./assets/letters/letter-c.png";
import letterERightImage from "./assets/letters/letter-e-right.png";
import letterLImage from "./assets/letters/letter-l.png";

const BOX_X = 508;
const BOX_Y = 421;
const BOX_W = 605; // 508..1113 on 1600x900 stage (31.75%..69.5625%)
const BOX_H = 169; // 421..590 on 1600x900 stage (46.7778%..65.5556%)

interface LetterSpec {
  id: "E1" | "X" | "C" | "E2" | "L";
  src: StaticImageData;
  core: { x: number; y: number; w: number; h: number };
  target: { x: number; y: number; w: number; h: number };
  scaleX?: number;
  offsetX?: number;
  offsetY?: number;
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
  },
  {
    id: "E2",
    src: letterERightImage,
    core: { x: 85, y: 166, w: 351, h: 380 },
    target: { x: 900, y: 443, w: 103, h: 128 },
    scaleX: 0.871,
    offsetX: 4,
    offsetY: 4,
  },
  {
    id: "L",
    src: letterLImage,
    core: { x: 4, y: 199, w: 349, h: 361 },
    target: { x: 1018, y: 498, w: 95, h: 92 },
    scaleX: 1.068,
    offsetX: 11,
  },
];

/** Renders the five floating chrome EXCEL letters inside interwoven double orbital rings. */
export default function ExcelWordmark() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const letterImages = Array.from(
      root.querySelectorAll<HTMLElement>("[data-letter]"),
    );

    const resetLetters = () => {
      for (const el of letterImages) {
        el.style.setProperty("--lprox", "0");
        el.style.setProperty("--lx", "0");
        el.style.setProperty("--ly", "0");
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (reduced || event.pointerType === "touch") return;
      for (const img of letterImages) {
        const rect = img.getBoundingClientRect();
        if (rect.width < 1) continue;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = event.clientX - cx;
        const dy = event.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const radius = Math.max(rect.width * 1.65, 145);
        const prox = Math.max(0, 1 - dist / radius);
        const nx = Math.max(-1, Math.min(1, dx / radius));
        const ny = Math.max(-1, Math.min(1, dy / radius));
        img.style.setProperty("--lprox", (prox * prox).toFixed(3));
        img.style.setProperty("--lx", (nx * prox).toFixed(3));
        img.style.setProperty("--ly", (ny * prox).toFixed(3));
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", resetLetters);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", resetLetters);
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

    return {
      ...spec,
      pngLeft,
      pngTop,
      pngW,
      pngH,
    };
  });

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="EXCEL"
      className="scene-wordmark pointer-events-none select-none z-20"
    >
      <WordmarkOrbitRings layer="back" />

      {computedLetters.map(({ id, src, pngLeft, pngTop, pngW, pngH }, idx) => (
        <Image
          key={id}
          src={src}
          alt=""
          aria-hidden
          priority
          data-letter={id}
          className="wordmark-letter-motion max-w-none select-none pointer-events-none"
          style={
            {
              position: "absolute",
              left: `${((pngLeft - BOX_X) / BOX_W) * 100}%`,
              top: `${((pngTop - BOX_Y) / BOX_H) * 100}%`,
              width: `${(pngW / BOX_W) * 100}%`,
              height: `${(pngH / BOX_H) * 100}%`,
              zIndex: 2,
              filter: id === "L"
                ? "saturate(0.95) brightness(1.24) hue-rotate(8deg) drop-shadow(0 0 18px rgba(242, 77, 204, 0.34)) drop-shadow(0 0 38px rgba(129, 140, 248, 0.22))"
                : "saturate(0.76) brightness(1.30) hue-rotate(-10deg) drop-shadow(0 0 18px rgba(255, 190, 232, 0.34)) drop-shadow(0 0 36px rgba(129, 140, 248, 0.20))",
              "--letter-float-dur": `${4.2 + idx * 0.4}s`,
              "--letter-float-delay": `${-idx * 0.85}s`,
            } as React.CSSProperties
          }
        />
      ))}

      <WordmarkOrbitRings layer="front" />
    </div>
  );
}
