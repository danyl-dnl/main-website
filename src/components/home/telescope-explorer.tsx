"use client";

import Image from "next/image";
import kidVrRobotRockImg from "@/app/assets/home/kid-vr-robot-rock.png";

/**
 * Grounded explorer perched on the dark bottom-right rock silhouette (#000000 side).
 * Uses `kid-vr-robot-rock.png` flipped horizontally to face left toward the multiverse,
 * exposing `data-visor-anchor` so the WebGL2 projection rays fire from his VR specs.
 */
export default function TelescopeExplorer({
  active,
  entering = false,
}: {
  active: boolean;
  entering?: boolean;
}) {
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
        className="relative translate-x-[18%] select-none sm:translate-x-[16%]"
        style={{
          aspectRatio: "1214 / 640",
          height: "clamp(240px, min(52svh, 70vw), 540px)",
          width: "auto",
        }}
      >
        <div className="relative h-full w-full -scale-x-100">
          {/* Exact DOM coordinate marker on the VR visor glass read by WebGL2 shader */}
          <span
            data-visor-anchor="true"
            aria-hidden="true"
            className="pointer-events-none absolute h-px w-px"
            style={{ left: "39.9%", top: "7.2%" }}
          />

          {/* Subtle optical flare right over the VR visor glass */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1214 640"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            fill="none"
            style={{ zIndex: 2 }}
          >
            <defs>
              <radialGradient id="visor-lens-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="28%" stopColor="#ff9cd8" stopOpacity="0.68" />
                <stop offset="65%" stopColor="#818cf8" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
              </radialGradient>
            </defs>

            <circle cx="484" cy="46" r="24" fill="url(#visor-lens-glow)" />
          </svg>

          {/* Grounded cutout illustration on pure-black background */}
          <div className="relative block h-full w-full">
            <Image
              src={kidVrRobotRockImg}
              alt="Explorer standing on a rocky outcrop wearing VR specs and looking out across the EXCEL multiverse"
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
        </div>
      </div>
    </div>
  );
}
