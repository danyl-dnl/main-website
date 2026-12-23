"use client";

import type { MutableRefObject } from "react";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import rockRobotBaseImg from "@/app/assets/home/rock-robot-base.png";
import kidPoseRightImg from "@/app/assets/home/kid-pose-right.png";
import kidExplorerOnlyImg from "@/app/assets/home/kid-explorer-only.png";
import { COMPACT_QUERY } from "@/app/scene-layout";

export type ExplorerGazePhase = "look-right" | "turning" | "discovered";

export default function TelescopeExplorer({
  active,
  phase = "discovered",
  turnRef,
  aimRef,
  beamRef,
  entering = false,
}: {
  active: boolean;
  phase?: ExplorerGazePhase;
  turnRef: MutableRefObject<number>;
  aimRef?: MutableRefObject<{ x: number; y: number; strength: number }>;
  beamRef?: MutableRefObject<{ x: number; y: number; visibility: number; active: boolean }>;
  entering?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<"loading" | "model" | "fallback">("loading");

  useEffect(() => {
    if (!active || !hostRef.current || !canvasHostRef.current || !anchorRef.current) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const host = hostRef.current;
    const canvasHost = canvasHostRef.current;
    const anchor = anchorRef.current;
    const loadModel = () => {
      import("./explorer-scene").then(({ mountExplorer }) => {
        if (cancelled) return;
        try {
          dispose = mountExplorer(canvasHost, anchor, { turn: turnRef, aim: aimRef, beam: beamRef }, host);
          setMode("model");
        } catch {
          setMode("fallback");
        }
      }).catch(() => { if (!cancelled) setMode("fallback"); });
    };
    // Give the mobile hero and its entry button time to paint first.
    const defer = window.matchMedia(COMPACT_QUERY).matches;
    const idle = defer && typeof window.requestIdleCallback === "function"
      ? window.requestIdleCallback(loadModel, { timeout: 1200 }) : undefined;
    const timer = defer && idle === undefined ? window.setTimeout(loadModel, 300) : undefined;
    if (!defer) loadModel();
    return () => {
      cancelled = true;
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) window.clearTimeout(timer);
      dispose?.();
    };
  }, [active, turnRef, aimRef, beamRef]);

  if (!active) return null;

  return (
    <>
    <div
      className={`pointer-events-none fixed -bottom-3 -right-3 z-[7] overflow-visible transition-all duration-1000 ease-in ${entering ? "translate-x-[22%] translate-y-[10%] scale-125 opacity-0" : "opacity-100"}`}
      style={{ translate: "calc(var(--px, 0) * -12px) calc(var(--py, 0) * -7px)" }}
    >
      <div
        className="relative translate-x-[6%] select-none sm:translate-x-[4%]"
        style={{ aspectRatio: "1214 / 640", height: "clamp(240px, min(52svh, 70vw), 540px)", width: "auto" }}
      >
        <div className="absolute inset-0 -scale-x-100">
          <Image
            src={rockRobotBaseImg}
            alt=""
            fill
            priority
            sizes="(max-width: 768px) 62vw, 38vw"
            className="object-contain object-bottom"
            style={{ filter: "contrast(1.06) brightness(0.95) drop-shadow(-8px -6px 24px rgba(168,85,247,0.16))" }}
          />
          {mode !== "model" && (
            <Image
              src={phase === "look-right" ? kidPoseRightImg : kidExplorerOnlyImg}
              alt=""
              fill
              sizes="(max-width: 768px) 62vw, 38vw"
              className="object-contain object-bottom"
            />
          )}
        </div>
        <div
          ref={hostRef}
          className="absolute touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f24dcc]"
          role={mode === "model" ? "slider" : undefined}
          tabIndex={mode === "model" ? 0 : -1}
          aria-label="Rotate explorer"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={mode === "model" ? 0 : undefined}
          aria-valuetext={undefined}
          aria-hidden={mode !== "model"}
          style={{
            left: "53.4%", top: "0%", width: "19.2%", height: "66%",
            pointerEvents: mode === "model" ? "auto" : "none",
            visibility: mode === "model" ? "visible" : "hidden",
          }}
        >
        </div>
        {mode !== "model" && (
          <span
            data-visor-anchor="true"
            data-active="true"
            aria-hidden="true"
            className="absolute h-px w-px"
            style={{ left: phase === "look-right" ? "66.6%" : "59.8%", top: "7.5%" }}
          />
        )}
      </div>
    </div>
    <div ref={canvasHostRef} className="pointer-events-none fixed inset-0 z-[7]" aria-hidden="true">
      <span ref={anchorRef} data-visor-anchor="true" data-active={mode === "model" ? "true" : "false"}
        className="pointer-events-none absolute h-px w-px" />
    </div>
    </>
  );
}
