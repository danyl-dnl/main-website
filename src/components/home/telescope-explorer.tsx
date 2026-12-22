"use client";

import { useState } from "react";
import Image from "next/image";
import kidVrRobotRockImg from "@/app/assets/home/kid-vr-robot-rock.png";

/**
 * Foreground rocky lookout fused to the bottom-left border of the Home page:
 * an explorer wearing a glowing VR/AR visor spec and holding his mini companion robot,
 * looking up-right into the EXCEL multiverse seen through the glass.
 */
export default function TelescopeExplorer({ active }: { active: boolean }) {
  const [pulseKey, setPulseKey] = useState(0);
  const [hovered, setHovered] = useState(false);

  if (!active) return null;

  return (
    <div
      className="pointer-events-none fixed -bottom-3 left-0 z-[7] overflow-visible"
      style={{
        translate: "calc(var(--px, 0) * -14px) calc(var(--py, 0) * -8px)",
        willChange: "translate",
      }}
    >
      <div
        className="relative -translate-x-[10%] select-none sm:-translate-x-[7%]"
        style={{
          aspectRatio: "1214 / 640",
          height: "clamp(270px, min(58svh, 88vw), 660px)",
          width: "auto",
        }}
      >
        {/* Subtle optical VR glass gleam, holographic sightline & robot signal pulse */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1214 640"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          fill="none"
        >
          <defs>
            <linearGradient id="vr-sight-grad" x1="484" y1="46" x2="860" y2="-240" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ff9cd8" stopOpacity="0.42" />
              <stop offset="52%" stopColor="#818cf8" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="vr-visor-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffdeee" stopOpacity="0.88" />
              <stop offset="42%" stopColor="#f24dcc" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="robot-signal-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#a5b4fc" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#6366f1" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft glow right on the VR glass visor (484, 46) */}
          <circle
            cx="484"
            cy="46"
            r={hovered ? "28" : "20"}
            fill="url(#vr-visor-glow)"
            className="transition-all duration-300"
          />

          {/* Soft hologram ambient glow above the mini robot's antenna (578, 217) */}
          <circle
            cx="578"
            cy="217"
            r={hovered ? "34" : "24"}
            fill="url(#robot-signal-glow)"
            className="transition-all duration-300"
          />

          {/* Whisper-thin multiverse gaze trajectory from VR glass diagonally up-right toward EXCEL */}
          <line
            x1="484"
            y1="46"
            x2="860"
            y2="-240"
            stroke="url(#vr-sight-grad)"
            strokeWidth="1.2"
            strokeDasharray="4 8"
            opacity={hovered ? "0.75" : "0.28"}
          />

          {/* Interactive pulse rings emitted from both the VR visor glass and robot beacon on click */}
          {pulseKey > 0 && (
            <>
              <circle
                key={`visor-${pulseKey}`}
                cx="484"
                cy="46"
                r="18"
                stroke="#ff9cd8"
                strokeWidth="2.2"
                className="multiverse-planet-pulse"
              />
              <circle
                key={`bot-${pulseKey}`}
                cx="578"
                cy="217"
                r="16"
                stroke="#818cf8"
                strokeWidth="2"
                className="multiverse-planet-pulse"
              />
            </>
          )}
        </svg>

        {/* Grounded cutout illustration (background removed) */}
        <button
          type="button"
          tabIndex={-1}
          aria-label="Activate multiverse VR vision"
          onClick={() => setPulseKey((k) => k + 1)}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="pointer-events-auto relative block h-full w-full cursor-pointer border-0 bg-transparent p-0 focus:outline-none"
        >
          <Image
            src={kidVrRobotRockImg}
            alt="Explorer wearing a VR visor spec and holding a mini robot on a rocky cosmic cliff looking up into the EXCEL multiverse"
            priority
            fill
            sizes="(max-width: 768px) 150vw, 1250px"
            className="object-contain object-bottom drop-shadow-[0_-14px_34px_rgba(242,77,204,0.12)]"
          />
        </button>

        {/* Seamless pure-black bottom edge feather */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[7%]"
          style={{
            background: "linear-gradient(to top, #000000 18%, rgba(0,0,0,0) 100%)",
          }}
        />
      </div>
    </div>
  );
}
