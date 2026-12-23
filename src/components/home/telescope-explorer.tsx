"use client";

import type { MutableRefObject } from "react";
import { useEffect, useRef } from "react";
import Image from "next/image";
import rockRobotBaseImg from "@/app/assets/home/rock-robot-base.png";
import kidPoseRightImg from "@/app/assets/home/kid-pose-right.png";
import kidExplorerOnlyImg from "@/app/assets/home/kid-explorer-only.png";

export type ExplorerGazePhase = "look-right" | "turning" | "discovered";

const POSES = [
  { id: "right", src: kidPoseRightImg, vx: 33.4, vy: 7.4, alt: "Explorer facing right" },
  { id: "left", src: kidExplorerOnlyImg, vx: 40.2, vy: 7.6, alt: "Explorer facing left toward EXCEL" },
] as const;

/**
 * Grounded explorer wearing a headlamp standing beside a small robot on the bottom-right outcrop.
 * Rock and robot stay anchored while the child pivots cleanly in 3D perspective between strictly
 * two directions: initial right-world gaze and final left-world gaze (synced at 60fps via `turnRef`).
 */
export default function TelescopeExplorer({
  active,
  phase = "discovered",
  turnRef,
  entering = false,
}: {
  active: boolean;
  phase?: ExplorerGazePhase;
  turnRef?: MutableRefObject<number>;
  entering?: boolean;
}) {
  const poseRefs = useRef<Array<HTMLDivElement | null>>([]);
  const visorRef = useRef<HTMLSpanElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let alive = true;

    const applyProgress = (rawT: number) => {
      const t = Math.min(1, Math.max(0, rawT));

      // Smooth raised-cosine cross-blend strictly between initial right pose (0) and final left pose (1)
      const wRight = 0.5 * (1 + Math.cos(Math.PI * t));
      const wLeft = 1 - wRight;
      const weights = [wRight, wLeft];

      // Subtle cohesive 3D pivot (keeping ~90% horizontal width so the silhouette never squashes flat)
      // Outgoing right pose pivots inward (-26deg); incoming left pose settles smoothly (+26deg -> 0deg)
      const angles = [-26 * t, 26 * (1 - t)];
      const depthZ = -10 * Math.sin(t * Math.PI);
      const weightDip = 1.4 * Math.sin(t * Math.PI);

      for (let i = 0; i < POSES.length; i++) {
        const el = poseRefs.current[i];
        if (el) {
          el.style.opacity = weights[i].toFixed(4);
          el.style.transform = `translate3d(0, ${weightDip.toFixed(2)}px, ${depthZ.toFixed(2)}px) rotateY(${angles[i].toFixed(2)}deg)`;
        }
      }

      const vx = POSES[0].vx * wRight + POSES[1].vx * wLeft;
      const vy = POSES[0].vy * wRight + POSES[1].vy * wLeft;
      if (visorRef.current) {
        visorRef.current.style.left = `${vx.toFixed(2)}%`;
        visorRef.current.style.top = `${vy.toFixed(2)}%`;
      }
      if (glowRef.current) {
        glowRef.current.style.left = `${vx.toFixed(2)}%`;
        glowRef.current.style.top = `${vy.toFixed(2)}%`;
      }
    };

    const tick = () => {
      if (!alive) return;
      const fallbackT = phase === "look-right" ? 0 : 1;
      applyProgress(turnRef ? turnRef.current : fallbackT);
      rafId = requestAnimationFrame(tick);
    };

    applyProgress(turnRef ? turnRef.current : phase === "look-right" ? 0 : 1);
    rafId = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, [active, phase, turnRef]);

  if (!active) return null;

  return (
    <div
      className={`pointer-events-none fixed -bottom-3 -right-3 z-[7] overflow-visible transition-all duration-1000 ease-in ${
        entering
          ? "translate-x-[22%] translate-y-[10%] scale-125 opacity-0"
          : "opacity-100"
      }`}
      style={{
        translate: "calc(var(--px, 0) * -12px) calc(var(--py, 0) * -7px)",
        willChange: "translate",
      }}
    >
      <div
        className="relative translate-x-[6%] select-none sm:translate-x-[4%]"
        style={{
          aspectRatio: "1214 / 640",
          height: "clamp(240px, min(52svh, 70vw), 540px)",
          width: "auto",
        }}
      >
        <div
          className="relative h-full w-full -scale-x-100"
          style={{ perspective: "950px" }}
        >
          {/* 1. STATIC LAYER: Rocky outcrop & companion robot stay firmly planted */}
          <div className="absolute inset-0">
            <Image
              src={rockRobotBaseImg}
              alt="Rocky outcrop with small companion robot"
              fill
              priority
              sizes="(max-width: 768px) 62vw, 38vw"
              className="object-contain object-bottom"
              style={{
                filter:
                  "contrast(1.06) brightness(0.95) drop-shadow(-8px -6px 24px rgba(168, 85, 247, 0.16))",
              }}
            />
          </div>

          {/* 2. TWO-DIRECTION 3D PIVOT STACK (Initial Right World -> Final Left EXCEL World) */}
          {POSES.map((pose, idx) => (
            <div
              key={pose.id}
              ref={(el) => {
                poseRefs.current[idx] = el;
              }}
              className="absolute inset-0"
              style={{
                opacity: idx === (phase === "look-right" ? 0 : 1) ? 1 : 0,
                transformOrigin: "36.1% 64%",
                transformStyle: "preserve-3d",
                willChange: "opacity, transform",
                zIndex: 2,
              }}
            >
              <Image
                src={pose.src}
                alt={pose.alt}
                fill
                priority
                sizes="(max-width: 768px) 62vw, 38vw"
                className="object-contain object-bottom"
                style={{
                  filter:
                    "contrast(1.06) brightness(0.95) drop-shadow(-8px -6px 24px rgba(168, 85, 247, 0.16))",
                }}
              />
            </div>
          ))}

          {/* Dynamic headlamp anchor & soft optical glow tracking the visor across both directions */}
          <span
            ref={visorRef}
            data-visor-anchor="true"
            aria-hidden="true"
            className="pointer-events-none absolute h-px w-px"
            style={{ left: "33.4%", top: "7.4%", zIndex: 4 }}
          />
          <div
            ref={glowRef}
            aria-hidden="true"
            className="pointer-events-none absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: "33.4%",
              top: "7.4%",
              background:
                "radial-gradient(circle, rgba(255,255,255,0.72) 0%, rgba(255,222,238,0.36) 34%, rgba(129,140,248,0.14) 68%, transparent 100%)",
              zIndex: 4,
            }}
          />
        </div>
      </div>
    </div>
  );
}
