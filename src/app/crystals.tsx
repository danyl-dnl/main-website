import Image, { type StaticImageData } from "next/image";
import crystal1Image from "./assets/crystals/crystal-1-transparent.webp";
import crystal2Image from "./assets/crystals/crystal-2-transparent.webp";
import crystal3Image from "./assets/crystals/crystal-3-transparent.webp";
import crystal4Image from "./assets/crystals/crystal-4-transparent.webp";
import crystal5Image from "./assets/crystals/crystal-5-transparent.webp";
import crystal1MobileImage from "./assets/crystals/mobile/crystal-1.png";
import crystal2MobileImage from "./assets/crystals/mobile/crystal-2.png";
import crystal3MobileImage from "./assets/crystals/mobile/crystal-3.png";
import crystal4MobileImage from "./assets/crystals/mobile/crystal-4.png";
import crystal5MobileImage from "./assets/crystals/mobile/crystal-5.png";

const STAGE_W = 1600;
const SHOW_CRYSTALS = false;
const PX_TO_CQW = 100 / STAGE_W; // 0.0625cqw per 1600x900 reference pixel

interface CrystalSpec {
  id: "C1" | "C2" | "C3" | "C4" | "C5";
  src: StaticImageData;
  mobileSrc: StaticImageData;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  cordX: number;
  apexY: number;
  swayDeg: string;
  swayDur: string;
  swayDelay: string;
}

const CRYSTALS: CrystalSpec[] = [
  {
    id: "C1",
    src: crystal1Image,
    mobileSrc: crystal1MobileImage,
    cropX: 86,
    cropY: 122,
    cropW: 130,
    cropH: 128,
    cordX: 157,
    apexY: 132,
    swayDeg: "0.75deg",
    swayDur: "9.4s",
    swayDelay: "-1.2s",
  },
  {
    id: "C2",
    src: crystal2Image,
    mobileSrc: crystal2MobileImage,
    cropX: 299,
    cropY: 196,
    cropW: 58,
    cropH: 56,
    cordX: 329,
    apexY: 204,
    swayDeg: "0.95deg",
    swayDur: "7.8s",
    swayDelay: "-4.5s",
  },
  {
    id: "C3",
    src: crystal3Image,
    mobileSrc: crystal3MobileImage,
    cropX: 236,
    cropY: 348,
    cropW: 52,
    cropH: 52,
    cordX: 261,
    apexY: 356,
    swayDeg: "0.65deg",
    swayDur: "10.6s",
    swayDelay: "-2.8s",
  },
  {
    id: "C4",
    src: crystal4Image,
    mobileSrc: crystal4MobileImage,
    cropX: 1370,
    cropY: 226,
    cropW: 118,
    cropH: 122,
    cordX: 1435,
    apexY: 236,
    swayDeg: "0.70deg",
    swayDur: "11.2s",
    swayDelay: "-6.1s",
  },
  {
    id: "C5",
    src: crystal5Image,
    mobileSrc: crystal5MobileImage,
    cropX: 1275,
    cropY: 370,
    cropW: 60,
    cropH: 58,
    cordX: 1300,
    apexY: 378,
    swayDeg: "0.85deg",
    swayDur: "8.5s",
    swayDelay: "-3.4s",
  },
];

// Crystal numbers follow the left-to-right hanging order in the compact composition.
const COMPACT_CRYSTALS = [
  { id: "C1", x: 8 },
  { id: "C2", x: 23 },
  { id: "C3", x: 40 },
  { id: "C4", x: 75 },
  { id: "C5", x: 92 },
] as const;

/** Renders the hanging polyhedron crystals (C1-C5 desktop and compact layouts). */
export default function Crystals() {
  if (!SHOW_CRYSTALS) return null;
  return (
    <>
      <div
        aria-hidden="true"
        data-show-crystals={SHOW_CRYSTALS}
        className="scene-crystals-wide pointer-events-none select-none absolute inset-0 z-10"
        style={{ containerType: "size" }}
      >
        <style>{`
        @keyframes crystal-sway {
          0%, 100% { transform: rotate(calc(var(--sway-deg, 0.8deg) * -1)); }
          50% { transform: rotate(var(--sway-deg, 0.8deg)); }
        }
        .crystal-sway {
          animation: crystal-sway var(--sway-dur, 9s) ease-in-out var(--sway-delay, 0s) infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .crystal-sway {
            animation: none;
            transform: none;
          }
        }
        `}</style>

        {CRYSTALS.map((c) => {
          const bottomY = c.cropY + c.cropH;
          return (
            <div
              key={c.id}
              data-crystal-group={c.id}
              className="crystal-sway absolute top-0 w-0"
              style={
                {
                  left: `${(c.cordX / STAGE_W) * 100}%`,
                  height: `${bottomY * PX_TO_CQW}cqw`,
                  transformOrigin: "top center",
                  "--sway-deg": c.swayDeg,
                  "--sway-dur": c.swayDur,
                  "--sway-delay": c.swayDelay,
                } as React.CSSProperties
              }
            >
              <div
                data-crystal-parallax
                style={{ position: "absolute", left: 0, top: 0, width: 0, height: "100%" }}
              >
              {/* 1px hanging cord from top edge */}
              <div
                data-cord={c.id}
                style={{
                  position: "absolute",
                  left: "-0.5px",
                  top: 0,
                  width: "1px",
                  height: `${(c.apexY + 2) * PX_TO_CQW}cqw`,
                  background:
                    "linear-gradient(180deg, rgba(215, 190, 225, 0.22) 0%, rgba(232, 200, 232, 0.44) 85%, rgba(248, 218, 240, 0.56) 100%)",
                }}
              />
              <Image
                src={c.src}
                alt=""
                data-crystal={c.id}
                className="max-w-none select-none pointer-events-none"
                style={{
                  position: "absolute",
                  left: `${(c.cropX - c.cordX) * PX_TO_CQW}cqw`,
                  top: `${c.cropY * PX_TO_CQW}cqw`,
                  width: `${c.cropW * PX_TO_CQW}cqw`,
                  height: `${c.cropH * PX_TO_CQW}cqw`,
                }}
              />
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact layouts keep all five crystals in the safe band above the cloud. */}
      <div
        aria-hidden="true"
        data-show-crystals={SHOW_CRYSTALS}
        className="scene-crystals-compact pointer-events-none select-none absolute inset-0 z-10"
        style={{ containerType: "size" }}
      >
        {COMPACT_CRYSTALS.map(({ id, x }) => {
          const crystal = CRYSTALS.find((item) => item.id === id)!;
          const width = crystal.cropW * PX_TO_CQW;
          const height = crystal.cropH * PX_TO_CQW;
          const halfHeight = height / 2;
          const imageStyle: React.CSSProperties = {
            position: "absolute",
            left: "var(--compact-crystal-image-left, 50%)",
            top: `var(--compact-crystal-top, calc(var(--compact-crystal-center-y, clamp(11%, calc(30svh - 20vw), 15%)) - min(${halfHeight}cqw, 27px, var(--compact-crystal-half, 27px))))`,
            width: `var(--compact-crystal-width, min(${width}cqw, 54px, var(--compact-crystal-max, 54px)))`,
            height: `var(--compact-crystal-height, min(${height}cqw, 54px, var(--compact-crystal-max, 54px)))`,
            transform: "translateX(-50%)",
            mixBlendMode: "screen",
          };
          return (
          <div
            key={id}
            data-crystal-group={id}
            data-compact-x={x}
            className="crystal-sway compact-crystal-sway absolute top-0 w-0"
            style={
              {
                left: `var(--compact-crystal-left, ${x}%)`,
                height: "100%",
                transformOrigin: "top center",
                mixBlendMode: "screen",
                "--sway-deg": crystal.swayDeg,
                "--sway-dur": crystal.swayDur,
                "--sway-delay": crystal.swayDelay,
              } as React.CSSProperties & {
                "--sway-deg": string;
                "--sway-dur": string;
                "--sway-delay": string;
              }
            }
          >
            <div
              data-crystal-parallax
              style={{ position: "absolute", left: 0, top: 0, width: 0, height: "100%" }}
            >
            <div
              style={{
                position: "absolute",
                left: "var(--compact-crystal-cord-left, -0.5px)",
                top: 0,
                width: "1px",
                height: `var(--compact-crystal-cord-height, calc(var(--compact-crystal-center-y, clamp(11%, calc(30svh - 20vw), 15%)) - min(${halfHeight}cqw, 27px, var(--compact-crystal-half, 27px))))`,
                background:
                  "linear-gradient(180deg, rgba(215, 190, 225, 0.18) 0%, rgba(232, 200, 232, 0.42) 85%, rgba(248, 218, 240, 0.54) 100%)",
              }}
            />
            <Image
              src={crystal.src}
              alt=""
              data-crystal={id}
              className="compact-crystal-asset compact-crystal-asset-wide max-w-none select-none pointer-events-none"
              style={imageStyle}
            />
            <Image
              src={crystal.mobileSrc}
              alt=""
              data-crystal-mobile={id}
              className="compact-crystal-asset compact-crystal-asset-mobile max-w-none select-none pointer-events-none"
              style={imageStyle}
            />
            </div>
          </div>
          );
        })}
      </div>
    </>
  );
}
