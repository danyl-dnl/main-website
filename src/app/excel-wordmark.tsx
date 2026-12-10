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

interface LetterSpec {
  id: "E1" | "X" | "C" | "E2" | "L";
  src: StaticImageData;
  core: { x: number; y: number; w: number; h: number };
  target: { x: number; y: number; w: number; h: number };
}

const LETTERS: LetterSpec[] = [
  {
    id: "E1",
    src: e1Img,
    core: { x: 77, y: 51, w: 401, h: 405 },
    target: { x: 508, y: 421, w: 135, h: 132 },
  },
  {
    id: "X",
    src: xImg,
    core: { x: 168, y: 182, w: 492, h: 373 },
    target: { x: 658, y: 444, w: 128, h: 124 },
  },
  {
    id: "C",
    src: cImg,
    core: { x: 58, y: 211, w: 363, h: 308 },
    target: { x: 785, y: 473, w: 104, h: 86 },
  },
  {
    id: "E2",
    src: e2Img,
    core: { x: 85, y: 166, w: 351, h: 380 },
    target: { x: 900, y: 443, w: 103, h: 128 },
  },
  {
    id: "L",
    src: lImg,
    core: { x: 4, y: 199, w: 349, h: 361 },
    target: { x: 1018, y: 498, w: 95, h: 92 },
  },
];

/** Renders the five separated EXCEL chrome letters aligned to their 16:9 target boxes. */
export default function ExcelWordmark() {
  return (
    <div
      role="img"
      aria-label="EXCEL"
      className="pointer-events-none select-none z-20 fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[82vw] min-w-[280px] aspect-[605/169] md:absolute md:left-[31.75%] md:top-[46.7778%] md:w-[37.8125%] md:h-[18.7778%] md:translate-x-0 md:translate-y-0 md:min-w-0 md:aspect-auto"
    >
      {LETTERS.map(({ id, src, core, target }) => {
        const scale = target.h / core.h;
        const pngW = src.width * scale;
        const scaledCoreW = core.w * scale;
        const targetCx = target.x + target.w / 2;
        const coreLeft = targetCx - scaledCoreW / 2;
        const pngLeft = coreLeft - core.x * scale;
        const pngTop = target.y - core.y * scale;

        return (
          <Image
            key={id}
            src={src}
            alt=""
            aria-hidden
            priority
            data-letter={id}
            className="max-w-none h-auto select-none pointer-events-none"
            style={{
              position: "absolute",
              left: `${((pngLeft - BOX_X) / BOX_W) * 100}%`,
              top: `${((pngTop - BOX_Y) / BOX_H) * 100}%`,
              width: `${(pngW / BOX_W) * 100}%`,
              height: "auto",
            }}
          />
        );
      })}
    </div>
  );
}
