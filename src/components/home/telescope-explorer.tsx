"use client";

import Image from "next/image";
import rockRobotBaseImg from "@/app/assets/home/rock-robot-base.png";
import kidExplorerOnlyImg from "@/app/assets/home/kid-explorer-only.png";

export type ExplorerGazePhase = "look-right" | "turning" | "discovered";

const UPPER_WAIST_MASK =
  "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 38%, rgba(0,0,0,0) 42%)";
const LOWER_WAIST_MASK =
  "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,1) 41%, rgba(0,0,0,1) 100%)";

function KidHeadlampGlow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1214 640"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      fill="none"
      style={{ zIndex: 3 }}
    >
      <defs>
        <radialGradient id="visor-lens-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="32%" stopColor="#ffdeee" stopOpacity="0.38" />
          <stop offset="66%" stopColor="#818cf8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="490" cy="48" r="24" fill="url(#visor-lens-glow)" />
    </svg>
  );
}

/**
 * Grounded explorer wearing a headlamp standing beside a small robot on the bottom-right outcrop.
 * Rock and robot remain planted while the child executes a fluid upper-leads-lower 3D turn
 * (shoulders & head anticipate, weight shifts naturally onto the boots, zero edge-on flattening).
 */
export default function TelescopeExplorer({
  active,
  phase = "discovered",
  entering = false,
}: {
  active: boolean;
  phase?: ExplorerGazePhase;
  entering?: boolean;
}) {
  if (!active) return null;

  const isLookingRight = phase === "look-right";
  const isTurning = phase === "turning";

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

          {/* 2A. RIGHT-FACING LOWER BODY (hips & boots follow upper body cleanly during turn) */}
          {(isLookingRight || isTurning) && (
            <div
              className={`absolute inset-0 ${isTurning ? "kid-turn-right-out-lower" : ""}`}
              style={{
                transformOrigin: "36.0% 63.5%",
                transform: isTurning ? undefined : "rotateY(180deg)",
                transformStyle: "preserve-3d",
                maskImage: LOWER_WAIST_MASK,
                WebkitMaskImage: LOWER_WAIST_MASK,
                zIndex: 2,
              }}
            >
              <Image
                src={kidExplorerOnlyImg}
                alt=""
                aria-hidden="true"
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
          )}

          {/* 2B. RIGHT-FACING UPPER TORSO & HEAD (leads turn slightly ahead of hips) */}
          {(isLookingRight || isTurning) && (
            <div
              className={`absolute inset-0 ${isTurning ? "kid-turn-right-out-upper" : ""}`}
              style={{
                transformOrigin: "36.0% 63.5%",
                transform: isTurning ? undefined : "rotateY(180deg)",
                transformStyle: "preserve-3d",
                maskImage: UPPER_WAIST_MASK,
                WebkitMaskImage: UPPER_WAIST_MASK,
                zIndex: 3,
              }}
            >
              <span
                data-visor-right="true"
                aria-hidden="true"
                className="pointer-events-none absolute h-px w-px"
                style={{ left: "40.4%", top: "7.6%" }}
              />
              <KidHeadlampGlow />
              <Image
                src={kidExplorerOnlyImg}
                alt={isLookingRight ? "Explorer looking right with a headlamp" : ""}
                aria-hidden={!isLookingRight}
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
          )}

          {/* 3A. LEFT-FACING LOWER BODY (hips & boots settle cleanly onto rock) */}
          {!isLookingRight && (
            <div
              className={`absolute inset-0 ${isTurning ? "kid-turn-left-in-lower" : ""}`}
              style={{
                transformOrigin: "36.0% 63.5%",
                transform: isTurning ? undefined : "rotateY(0deg)",
                transformStyle: "preserve-3d",
                maskImage: LOWER_WAIST_MASK,
                WebkitMaskImage: LOWER_WAIST_MASK,
                zIndex: 2,
              }}
            >
              <Image
                src={kidExplorerOnlyImg}
                alt=""
                aria-hidden="true"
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
          )}

          {/* 3B. LEFT-FACING UPPER TORSO & HEAD (shoulders & headlamp complete smooth left settle) */}
          {!isLookingRight && (
            <div
              className={`absolute inset-0 ${isTurning ? "kid-turn-left-in-upper" : ""}`}
              style={{
                transformOrigin: "36.0% 63.5%",
                transform: isTurning ? undefined : "rotateY(0deg)",
                transformStyle: "preserve-3d",
                maskImage: UPPER_WAIST_MASK,
                WebkitMaskImage: UPPER_WAIST_MASK,
                zIndex: 3,
              }}
            >
              <span
                data-visor-left="true"
                aria-hidden="true"
                className="pointer-events-none absolute h-px w-px"
                style={{ left: "40.4%", top: "7.6%" }}
              />
              <KidHeadlampGlow />
              <Image
                src={kidExplorerOnlyImg}
                alt="Explorer wearing a headlamp facing the illuminated EXCEL universe"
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
          )}

          {/* Mid-turn cinematic headlamp lens flare as the child turns past center */}
          {isTurning && (
            <div
              aria-hidden="true"
              className="headlamp-sweep-flare pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{
                left: "36.0%",
                top: "7.6%",
                width: "240px",
                height: "84px",
                animationDelay: "900ms",
                background:
                  "radial-gradient(ellipse 55% 45% at 50% 50%, rgba(255,255,255,0.82), rgba(255,156,216,0.36) 38%, rgba(129,140,248,0.14) 68%, transparent 100%)",
                filter: "blur(4px)",
                zIndex: 5,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
