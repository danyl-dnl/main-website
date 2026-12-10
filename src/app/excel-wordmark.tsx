import Image, { type StaticImageData } from "next/image";
import e1Img from "./assets/letters/E1.png";
import xImg from "./assets/letters/X.png";
import cImg from "./assets/letters/C.png";
import e2Img from "./assets/letters/E2.png";
import lImg from "./assets/letters/L.png";

const BOX_X = 508;
const BOX_Y = 421;
const BOX_W = 605; // 508..1113 on 1600x900 stage (31.75%..69.5625%)
const BOX_H = 169; // 421..590 on 1600x900 stage (46.7778%..65.5556%)
const STRING_TOP_Y = 330;

interface StringAnchor {
  id: string;
  /** Target x on the 1600x900 stage (and top anchor x at y=330). */
  x: number;
  /** Y on the 1600x900 stage where the string meets this letter. */
  attachY: number;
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
    src: e1Img,
    core: { x: 77, y: 51, w: 401, h: 405 },
    target: { x: 508, y: 421, w: 135, h: 132 },
    strings: [
      { id: "S1", x: 528, attachY: 439.4 },
      { id: "S2", x: 586, attachY: 431.4 },
      { id: "S3", x: 620, attachY: 427.4 },
    ],
  },
  {
    id: "X",
    src: xImg,
    core: { x: 168, y: 182, w: 492, h: 373 },
    target: { x: 658, y: 444, w: 128, h: 124 },
    scaleX: 0.85,
  },
  {
    id: "C",
    src: cImg,
    core: { x: 58, y: 211, w: 363, h: 308 },
    target: { x: 785, y: 473, w: 104, h: 86 },
    strings: [{ id: "S4", x: 852, attachY: 474.1 }],
  },
  {
    id: "E2",
    src: e2Img,
    core: { x: 85, y: 166, w: 351, h: 380 },
    target: { x: 900, y: 443, w: 103, h: 128 },
    scaleX: 0.9,
    strings: [
      { id: "S5", x: 893, attachY: 466.0 },
      { id: "S6", x: 1012, attachY: 445.0 },
    ],
  },
  {
    id: "L",
    src: lImg,
    core: { x: 4, y: 199, w: 349, h: 361 },
    target: { x: 1018, y: 498, w: 95, h: 92 },
    strings: [
      { id: "S7", x: 1040, attachY: 499.3 },
      { id: "S8", x: 1069, attachY: 570.3 },
    ],
  },
];

/** Renders the five separated EXCEL letters and their 8 attached 1px hanging strings. */
export default function ExcelWordmark() {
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

    // Express string attachments in letter-relative coordinates so they follow any letter move
    const strings = (spec.strings ?? []).map((st) => {
      const localX = (st.x - dx - pngLeft) / pngW;
      const localY = (st.attachY - dy - pngTop) / pngH;
      return {
        id: st.id,
        topX: st.x - BOX_X,
        topY: STRING_TOP_Y - BOX_Y,
        endX: pngLeft + localX * pngW - BOX_X,
        endY: pngTop + localY * pngH - BOX_Y,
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
      role="img"
      aria-label="EXCEL"
      className="pointer-events-none select-none z-20 fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[82vw] min-w-[280px] aspect-[605/169] md:absolute md:left-[31.75%] md:top-[46.7778%] md:w-[37.8125%] md:h-[18.7778%] md:translate-x-0 md:translate-y-0 md:min-w-0 md:aspect-auto"
    >
      {/* 8 thin 1px hanging strings anchored to each letter's attachment point */}
      <svg
        aria-hidden="true"
        viewBox={`0 ${STRING_TOP_Y - BOX_Y} ${BOX_W} ${BOX_H + (BOX_Y - STRING_TOP_Y)}`}
        preserveAspectRatio="none"
        className="pointer-events-none select-none overflow-visible"
        style={{
          position: "absolute",
          left: 0,
          top: `${((STRING_TOP_Y - BOX_Y) / BOX_H) * 100}%`,
          width: "100%",
          height: `${((BOX_H + (BOX_Y - STRING_TOP_Y)) / BOX_H) * 100}%`,
        }}
      >
        <defs>
          <linearGradient id="excel-string-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f5c6e0" stopOpacity="0" />
            <stop offset="18%" stopColor="#f2c4df" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#fae0ef" stopOpacity="0.68" />
          </linearGradient>
        </defs>
        {allStrings.map((s) => (
          <line
            key={s.id}
            data-string={s.id}
            x1={s.topX}
            y1={s.topY}
            x2={s.endX}
            y2={s.endY}
            stroke="url(#excel-string-grad)"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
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
          }}
        />
      ))}
    </div>
  );
}
