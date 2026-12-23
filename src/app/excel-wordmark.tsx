"use client";

import { useEffect, useRef } from "react";

const LETTERS = [
  { id: "E1", char: "E" },
  { id: "X", char: "X" },
  { id: "C", char: "C" },
  { id: "E2", char: "E" },
  { id: "L", char: "L" },
] as const;

/**
 * Editorial metallic EXCEL wordmark resting flat in 3D perspective directly atop
 * the center of the swirling cosmic rings/vortex on the left side.
 */
export default function ExcelWordmark() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const letterEls = Array.from(
      root.querySelectorAll<HTMLElement>("[data-letter]"),
    );

    const resetLetters = () => {
      for (const el of letterEls) {
        el.style.setProperty("--lprox", "0");
        el.style.setProperty("--lx", "0");
        el.style.setProperty("--ly", "0");
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (reduced || event.pointerType === "touch") return;
      for (const el of letterEls) {
        const rect = el.getBoundingClientRect();
        if (rect.width < 1) continue;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = event.clientX - cx;
        const dy = event.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const radius = Math.max(rect.width * 2.1, 145);
        const prox = Math.max(0, 1 - dist / radius);
        const nx = Math.max(-1, Math.min(1, dx / radius));
        const ny = Math.max(-1, Math.min(1, dy / radius));
        el.style.setProperty("--lprox", (prox * prox).toFixed(3));
        el.style.setProperty("--lx", (nx * prox).toFixed(3));
        el.style.setProperty("--ly", (ny * prox).toFixed(3));
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", resetLetters);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", resetLetters);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-label="EXCEL"
      className="scene-wordmark pointer-events-none relative flex flex-col items-center justify-center select-none z-20"
    >
      {/* Flat 3D perspective plane matching the tilted spiral vortex disc */}
      <div
        style={{
          transform: "perspective(680px) rotateX(48deg) rotateZ(-16deg)",
          transformStyle: "preserve-3d",
        }}
      >
        <h2
          aria-label="EXCEL"
          className="relative z-[2] m-0 flex items-baseline justify-center gap-[0.05em] leading-none"
          style={{
            fontFamily: "var(--font-bodoni-moda), Georgia, serif",
            fontSize: "clamp(58px, 12.2vw, 136px)",
            fontWeight: 500,
            fontStyle: "italic",
            letterSpacing: "0.09em",
            filter:
              "drop-shadow(0 12px 24px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 28px rgba(242, 77, 204, 0.38)) drop-shadow(0 0 46px rgba(99, 102, 241, 0.28))",
          }}
        >
          {LETTERS.map(({ id, char }, idx) => (
            <span
              key={id}
              data-letter={id}
              className="wordmark-letter-motion inline-block bg-clip-text text-transparent"
              style={
                {
                  backgroundImage:
                    idx === 0
                      ? "linear-gradient(160deg, #ffffff 8%, #ffdeee 44%, #f24dcc 78%, #a5b4fc 100%)"
                      : "linear-gradient(168deg, #ffffff 10%, #ffdeee 46%, #d98ab4 76%, #818cf8 100%)",
                  "--letter-float-dur": `${4.2 + idx * 0.42}s`,
                  "--letter-float-delay": `${-idx * 0.82}s`,
                } as React.CSSProperties
              }
            >
              {char}
            </span>
          ))}
        </h2>
      </div>
    </div>
  );
}
