"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import petalWaveLeft from "@/app/assets/petals/left.webp";
import petalWaveRight from "@/app/assets/petals/right.webp";
import CompetitionModal from "./cardmodal";
import {
  COMPETITIONS_DATA,
  type CompetitionCategory,
  type CompetitionItem,
} from "../../data/competitions";

const CATEGORIES: Array<{ label: string; value: "ALL" | CompetitionCategory }> = [
  { label: "All", value: "ALL" },
  { label: "GenTech", value: "GEN TECH" },
  { label: "CSTech", value: "CS TECH" },
  { label: "NonTech", value: "NON TECH" },
  { label: "Others", value: "OTHERS" },
];

function getRelativeOffset(index: number, activeIndex: number, length: number): number {
  if (length <= 1) return 0;
  if (length < 5) {
    return index - activeIndex;
  }
  let diff = index - activeIndex;
  const half = length / 2;
  if (diff > half) diff -= length;
  if (diff < -half) diff += length;
  return diff;
}

type ViewportSize = "compact" | "medium" | "wide";

function getCardTransform(offset: number, viewport: ViewportSize) {
  const abs = Math.abs(offset);
  const sign = offset < 0 ? -1 : 1;

  if (offset === 0) {
    const rotX = viewport === "compact" ? -11 : -13;
    return {
      transform: `perspective(760px) translate3d(0, 0, 0) rotateX(${rotX}deg) rotateY(4deg) scale(1)`,
      opacity: 1,
      zIndex: 30,
    };
  }

  if (abs === 1) {
    if (viewport === "compact") {
      const tx = sign < 0 ? "calc(-1 * clamp(124px, 34vw, 158px))" : "clamp(124px, 34vw, 158px)";
      return {
        transform: `perspective(760px) translate3d(${tx}, 6px, -40px) rotateX(-10deg) rotateY(${sign * -24}deg) scale(0.75)`,
        opacity: 0.9,
        zIndex: 20,
      };
    }
    const x = viewport === "medium" ? 325 : 392;
    const rotY = sign * -26;
    const scale = viewport === "medium" ? 0.82 : 0.86;
    return {
      transform: `perspective(760px) translate3d(${sign * x}px, 6px, -40px) rotateX(-13deg) rotateY(${rotY}deg) scale(${scale})`,
      opacity: 0.94,
      zIndex: 20,
    };
  }

  if (abs === 2) {
    if (viewport === "compact") {
      return {
        transform: `perspective(760px) translate3d(${sign * 340}px, 12px, -90px) scale(0.6)`,
        opacity: 0,
        zIndex: 0,
      };
    }
    const x = viewport === "medium" ? 565 : 678;
    const y = 12;
    const rotY = sign * -36;
    const scale = viewport === "medium" ? 0.68 : 0.72;
    return {
      transform: `perspective(760px) translate3d(${sign * x}px, ${y}px, -90px) rotateX(-13deg) rotateY(${rotY}deg) scale(${scale})`,
      opacity: 0.8,
      zIndex: 10,
    };
  }

  return {
    transform: `perspective(760px) translate3d(${sign * 760}px, 20px, -160px) rotateX(-13deg) scale(0.55)`,
    opacity: 0,
    zIndex: 0,
  };
}

function CompetitionCard({
  item,
  offset,
  viewport,
  onSelect,
}: {
  item: CompetitionItem;
  offset: number;
  viewport: ViewportSize;
  onSelect: () => void;
}) {
  const isCenter = offset === 0;
  const { transform, opacity, zIndex } = getCardTransform(offset, viewport);

  return (
    <article
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      aria-label={isCenter ? `Open ${item.title} details` : `Focus ${item.title}`}
      className={`absolute left-1/2 top-1/2 -ml-[clamp(76px,22vw,103px)] -mt-[134px] flex h-[268px] w-[clamp(152px,44vw,206px)] cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border p-3.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:brightness-110 sm:-ml-[196px] sm:-mt-[215px] sm:h-[430px] sm:w-[392px] sm:rounded-[24px] sm:p-7`}
      style={{
        transform,
        opacity,
        zIndex,
        background: isCenter
          ? "radial-gradient(ellipse 90% 42% at 50% 96%, rgba(162, 68, 118, 0.38), transparent 72%), linear-gradient(180deg, rgba(19, 10, 20, 0.96) 0%, rgba(10, 5, 12, 0.98) 65%, rgba(28, 10, 22, 0.98) 100%)"
          : "radial-gradient(ellipse 85% 40% at 50% 96%, rgba(128, 52, 94, 0.26), transparent 72%), linear-gradient(180deg, rgba(16, 8, 18, 0.94) 0%, rgba(9, 4, 11, 0.97) 70%, rgba(22, 8, 18, 0.96) 100%)",
        borderColor: isCenter
          ? "rgba(220, 140, 184, 0.48)"
          : Math.abs(offset) === 1
            ? "rgba(210, 130, 175, 0.28)"
            : "rgba(200, 120, 165, 0.18)",
        boxShadow: isCenter
          ? "0 24px 70px rgba(0, 0, 0, 0.8), 0 0 34px rgba(198, 108, 158, 0.18), inset 0 1px 0 rgba(255, 220, 238, 0.14)"
          : "0 18px 42px rgba(0, 0, 0, 0.65), 0 0 20px rgba(198, 108, 158, 0.08), inset 0 1px 0 rgba(255, 210, 232, 0.07)",
      }}
    >
      <div style={{ fontFamily: "var(--font-josefin-sans), sans-serif" }}>
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#d98ab4] sm:text-[13px] sm:tracking-[0.22em]">
          {item.category}
        </p>
        <h3 className="mt-1 text-[17px] font-normal leading-snug tracking-tight text-white sm:mt-2 sm:text-[31px] sm:leading-tight">
          {item.title}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-white/85 sm:mt-3.5 sm:gap-3.5 sm:text-base">
          <span className="inline-flex items-center gap-1 sm:gap-1.5">
            <svg
              className="h-3 w-3 text-[#cc78a6] sm:h-4 sm:w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="16" rx="2.5" />
              <path d="M8 3v4M16 3v4M3 10h18" />
            </svg>
            <span>{item.date}</span>
          </span>
          <span className="text-white/25" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1 sm:gap-1.5">
            <svg
              className="h-3 w-3 text-[#cc78a6] sm:h-4 sm:w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
              <path d="M7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3M12 14v5M8 20h8" />
            </svg>
            <span>{item.prize}</span>
          </span>
        </div>
      </div>

      <div className="relative mt-2 flex h-[106px] w-full items-center justify-center sm:mt-3 sm:h-[230px]">
        {item.artwork}
      </div>
    </article>
  );
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

function MultiverseBackdrop({
  pointerRef,
}: {
  pointerRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const palette = ["#8b5cf6", "#f24dcc", "#6366f1", "#ffdeee", "#ec4899"];
    const stars: StarParticle[] = Array.from({ length: 68 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00018,
      vy: (Math.random() - 0.5) * 0.00014,
      depth: 0.35 + (i % 5) * 0.18,
      size: 0.9 + (i % 3) * 0.7,
      alpha: 0.25 + (i % 4) * 0.16,
      phase: i * 0.7,
      color: palette[i % palette.length],
    }));

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let rafId = 0;
    let smoothX = 0.5;
    let smoothY = 0.4;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    observer.observe(canvas);

    const drawFrame = (now: number) => {
      if (visible) {
        const target = pointerRef.current;
        smoothX += (target.x - smoothX) * 0.06;
        smoothY += (target.y - smoothY) * 0.06;
        const offsetX = (smoothX - 0.5) * 34;
        const offsetY = (smoothY - 0.5) * 24;
        const time = now * 0.001;

        ctx.clearRect(0, 0, width, height);

        // Dimensional portal rings
        const portalX = width * 0.5 + offsetX * 0.45;
        const portalY = height * 0.48 + offsetY * 0.45;
        const ringRadii = [
          Math.min(width, height) * 0.24,
          Math.min(width, height) * 0.38,
          Math.min(width, height) * 0.54,
        ];

        ringRadii.forEach((radius, idx) => {
          ctx.save();
          ctx.translate(portalX, portalY);
          ctx.rotate((idx % 2 === 0 ? 1 : -1) * (0.14 + time * 0.015 * (idx + 1) * 0.35));
          ctx.scale(1.45, 0.56);
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.strokeStyle =
            idx === 1
              ? "rgba(242, 77, 204, 0.12)"
              : idx === 0
                ? "rgba(139, 92, 246, 0.14)"
                : "rgba(99, 102, 241, 0.09)";
          ctx.lineWidth = 1;
          ctx.setLineDash(idx === 1 ? [10, 14] : [4, 10]);
          ctx.stroke();
          ctx.restore();
        });

        // Multiverse particles + interactive constellation links near pointer
        const cursorPxX = smoothX * width;
        const cursorPxY = smoothY * height;
        const linkRadius = 155;

        for (const star of stars) {
          if (!reducedMotion) {
            star.x = (star.x + star.vx + 1) % 1;
            star.y = (star.y + star.vy + 1) % 1;
          }
          const sx = star.x * width + offsetX * star.depth;
          const sy = star.y * height + offsetY * star.depth;
          const twinkle = 0.65 + 0.35 * Math.sin(time * 1.4 + star.phase);

          ctx.beginPath();
          ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
          ctx.fillStyle = star.color;
          ctx.globalAlpha = star.alpha * twinkle;
          ctx.fill();

          if (target.active) {
            const dx = sx - cursorPxX;
            const dy = sy - cursorPxY;
            const dist = Math.hypot(dx, dy);
            if (dist < linkRadius) {
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(cursorPxX, cursorPxY);
              ctx.strokeStyle = "#f24dcc";
              ctx.globalAlpha = (1 - dist / linkRadius) * 0.22;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.removeEventListener("resize", resize);
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pointerRef]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(540px circle at var(--mx, 50%) var(--my, 42%), rgba(242, 77, 204, 0.14), rgba(108, 56, 217, 0.08) 45%, transparent 75%)",
        }}
      />
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}

export default function Competitions() {
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | CompetitionCategory>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(2);
  const [selectedItem, setSelectedItem] = useState<CompetitionItem | null>(null);
  const [viewport, setViewport] = useState<ViewportSize>("wide");
  const filterRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.4, active: false });

  useEffect(() => {
    const update = () => {
      if (window.innerWidth < 640) setViewport("compact");
      else if (window.innerWidth < 1200) setViewport("medium");
      else setViewport("wide");
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (!filterOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setFilterOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFilterOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [filterOpen]);

  const filteredCompetitions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return COMPETITIONS_DATA.filter((item) => {
      const matchesCategory =
        selectedCategory === "ALL" || item.category === selectedCategory;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  const safeActiveIndex =
    filteredCompetitions.length === 0
      ? 0
      : Math.min(activeIndex, filteredCompetitions.length - 1);

  const handleCategoryChange = (category: "ALL" | CompetitionCategory) => {
    setSelectedCategory(category);
    setActiveIndex(0);
    setFilterOpen(false);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setActiveIndex(0);
  };

  const goPrev = () => {
    if (filteredCompetitions.length <= 1) return;
    setActiveIndex((prev) =>
      prev <= 0 ? filteredCompetitions.length - 1 : prev - 1,
    );
  };

  const goNext = () => {
    if (filteredCompetitions.length <= 1) return;
    setActiveIndex((prev) =>
      prev >= filteredCompetitions.length - 1 ? 0 : prev + 1,
    );
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    pointerRef.current = { x: nx, y: ny, active: true };
    el.style.setProperty("--mx", `${(nx * 100).toFixed(2)}%`);
    el.style.setProperty("--my", `${(ny * 100).toFixed(2)}%`);
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0.5, y: 0.4, active: false };
    sectionRef.current?.style.setProperty("--mx", "50%");
    sectionRef.current?.style.setProperty("--my", "42%");
  };

  return (
    <section
      ref={sectionRef}
      id="competitions"
      aria-label="Competitions"
      tabIndex={-1}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative z-10 flex min-h-[100svh] flex-col items-center justify-evenly overflow-hidden px-3 pb-8 pt-24 sm:h-[100svh] sm:justify-start sm:px-8 sm:pb-5 sm:pt-32"
      style={{
        background: "#000000",
      }}
    >
      <MultiverseBackdrop pointerRef={pointerRef} />

      {/* Heading flanked by left & right petal waves */}
      <div className="relative flex w-full max-w-[1480px] shrink-0 items-center justify-center py-0 sm:py-1">
        <div
          aria-hidden="true"
          className="pointer-events-none -mr-6 flex min-w-0 flex-1 items-center justify-end sm:-mr-32 md:-mr-36"
          style={{ mixBlendMode: "screen" }}
        >
          <Image
            src={petalWaveLeft}
            alt=""
            draggable={false}
            className="h-auto max-h-[82px] w-full max-w-[580px] object-contain opacity-95 sm:max-h-[188px] md:max-h-[210px] md:max-w-[660px]"
          />
        </div>

        <div className="relative z-10 shrink-0 sm:translate-x-4">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-[115%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl sm:h-36"
            style={{
              background:
                "radial-gradient(ellipse at center, rgba(6, 2, 14, 0.72) 0%, rgba(36, 10, 52, 0.36) 52%, transparent 80%)",
            }}
          />
          <h2
            className="relative z-10 select-none whitespace-nowrap text-center text-[clamp(26px,7.5vw,34px)] font-normal tracking-[0.06em] text-white sm:text-6xl sm:tracking-[0.08em] md:text-[68px]"
            style={{
              fontFamily: "var(--font-bodoni-moda), serif",
              textShadow:
                "0 6px 28px rgba(6, 2, 14, 0.92), 0 0 42px rgba(242, 77, 204, 0.42), 0 0 18px rgba(99, 102, 241, 0.3)",
            }}
          >
            <span
              className="mr-[0.06em] inline-block text-[1.45em] font-normal leading-none text-[#ffd9ee]"
              style={{ fontFamily: "var(--font-pinyon-script), cursive" }}
            >
              C
            </span>
            ompetitions
          </h2>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none -ml-4 flex min-w-0 flex-1 items-center justify-start sm:-ml-16 md:-ml-20"
          style={{ mixBlendMode: "screen" }}
        >
          <Image
            src={petalWaveRight}
            alt=""
            draggable={false}
            className="h-auto max-h-[82px] w-full max-w-[520px] object-contain opacity-95 sm:max-h-[188px] md:max-h-[210px] md:max-w-[620px]"
          />
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="relative z-40 mt-1.5 flex w-full max-w-sm shrink-0 flex-col items-stretch justify-center gap-2 rounded-2xl border px-2.5 py-2 backdrop-blur-md sm:mt-2 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-4 sm:rounded-full sm:px-4 sm:py-1.5"
        style={{
          fontFamily: "var(--font-josefin-sans), sans-serif",
          background: "rgba(12, 6, 20, 0.42)",
          borderColor: "rgba(255, 222, 238, 0.14)",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.32)",
        }}
      >
        <div ref={filterRef} className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((open) => !open)}
            aria-expanded={filterOpen}
            aria-haspopup="listbox"
            className="group relative inline-flex h-12 items-center gap-3 pr-4 text-sm text-white/90 transition hover:text-white focus:outline-none"
          >
            {/* Glowing Planet Sphere with Orbital Ring & Star (Schedule/Account style) */}
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center">
              {/* Outer thin orbital arc + orbiting star/dot */}
              <svg
                className={`pointer-events-none absolute inset-0 h-12 w-12 transition-transform duration-700 ${filterOpen ? "rotate-90" : "group-hover:rotate-45"
                  }`}
                viewBox="0 0 48 48"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="24"
                  cy="24"
                  r="21.5"
                  stroke="url(#filter-orbit-grad)"
                  strokeWidth="1"
                  strokeDasharray="88 48"
                />
                <defs>
                  <linearGradient id="filter-orbit-grad" x1="4" y1="6" x2="44" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#ff9cd8" stopOpacity="0.85" />
                    <stop offset="55%" stopColor="#f24dcc" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0.1" />
                  </linearGradient>
                </defs>
                {/* 4-point star on the orbit */}
                <path
                  d="M24 0.5C24.3 2.1 24.9 2.7 26.5 3C24.9 3.3 24.3 3.9 24 5.5C23.7 3.9 23.1 3.3 21.5 3C23.1 2.7 23.7 2.1 24 0.5Z"
                  fill="#ffdeee"
                />
                {/* Orbiting moon dot */}
                <circle cx="42" cy="35" r="1.8" fill="#f24dcc" />
              </svg>

              {/* Planet sphere */}
              <span
                className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border transition-all duration-300 group-hover:scale-105"
                style={{
                  borderColor: filterOpen
                    ? "rgba(255, 195, 232, 0.72)"
                    : "rgba(242, 77, 204, 0.45)",
                  background:
                    "radial-gradient(circle at 32% 30%, rgba(255, 222, 238, 0.35), rgba(242, 77, 204, 0.48) 42%, rgba(88, 28, 135, 0.72) 76%, rgba(12, 5, 20, 0.96) 100%)",
                  boxShadow: filterOpen
                    ? "0 0 22px rgba(242, 77, 204, 0.52), inset -4px -5px 10px rgba(10, 3, 18, 0.85)"
                    : "0 0 14px rgba(242, 77, 204, 0.28), inset -4px -5px 10px rgba(10, 3, 18, 0.85)",
                }}
              >
                {/* Subtle misty wisps inside planet */}
                <svg viewBox="0 0 32 32" className="h-full w-full opacity-75" fill="none" aria-hidden="true">
                  <path
                    d="M-2 20 C 7 12, 16 24, 34 14"
                    stroke="#ff9cd8"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M-2 25 C 10 18, 20 27, 34 20"
                    stroke="#c084fc"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                </svg>
              </span>
            </span>

            {/* Angled / sleek label capsule next to planet */}
            <span
              className="inline-flex h-8 items-center gap-2.5 border px-3.5 text-sm backdrop-blur-md transition"
              style={{
                transform: "skewX(-12deg)",
                borderRadius: "8px",
                background: filterOpen
                  ? "rgba(242, 77, 204, 0.14)"
                  : "rgba(14, 7, 20, 0.76)",
                borderColor: filterOpen
                  ? "rgba(242, 77, 204, 0.55)"
                  : "rgba(255, 222, 238, 0.20)",
                boxShadow: filterOpen
                  ? "0 0 18px rgba(242, 77, 204, 0.2)"
                  : undefined,
              }}
            >
              <span style={{ transform: "skewX(12deg)" }}>
                {selectedCategory === "ALL"
                  ? "Filter"
                  : CATEGORIES.find((c) => c.value === selectedCategory)?.label ??
                  selectedCategory}
              </span>
              <svg
                className={`h-3.5 w-3.5 text-white/75 transition-transform duration-300 ${filterOpen ? "rotate-180 text-[#ff9cd8]" : ""
                  }`}
                style={{ transform: filterOpen ? "skewX(12deg) rotate(180deg)" : "skewX(12deg)" }}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>

          {filterOpen && (
            <ul
              role="listbox"
              aria-label="Filter by category"
              className="absolute left-0 mt-2 w-44 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-xl"
              style={{
                background: "rgba(14, 7, 20, 0.96)",
                borderColor: "rgba(255, 222, 238, 0.18)",
                boxShadow: "0 18px 42px rgba(0, 0, 0, 0.65)",
              }}
            >
              {CATEGORIES.map(({ label, value }) => {
                const active = selectedCategory === value;
                return (
                  <li key={value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => handleCategoryChange(value)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs tracking-wider transition ${active
                        ? "bg-[#f24dcc]/20 text-white"
                        : "text-white/75 hover:bg-white/5 hover:text-white"
                        }`}
                    >
                      <span>{label}</span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#f24dcc]" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <label
          className="flex h-10 w-full items-center gap-2.5 rounded-full border px-4 backdrop-blur-md transition focus-within:border-[#f24dcc]/55 sm:w-80"
          style={{
            background: "rgba(14, 7, 20, 0.78)",
            borderColor: "rgba(255, 222, 238, 0.18)",
          }}
        >
          <svg
            className="h-4 w-4 shrink-0 text-white/60"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search competitions..."
            aria-label="Search competitions"
            className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
          />
        </label>
      </div>

      {/* 3D Perspective Carousel */}
      {filteredCompetitions.length > 0 ? (
        <div className="relative mt-2 flex w-full max-w-[1560px] flex-col items-center justify-start sm:mt-4">
          <div className="relative flex w-full items-center justify-center">
            <button
              type="button"
              onClick={goPrev}
              disabled={filteredCompetitions.length <= 1}
              aria-label="Previous competition"
              className="absolute left-3 z-40 hidden h-10 w-10 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-[#f24dcc]/65 hover:text-white disabled:opacity-30 sm:flex"
              style={{
                background: "rgba(16, 8, 22, 0.85)",
                borderColor: "rgba(255, 222, 238, 0.22)",
              }}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <div
              className="relative h-[290px] w-full touch-pan-y sm:h-[462px]"
              onTouchStart={(event) => {
                touchStartXRef.current = event.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(event) => {
                if (touchStartXRef.current === null) return;
                const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
                const delta = endX - touchStartXRef.current;
                touchStartXRef.current = null;
                if (delta > 45) goPrev();
                else if (delta < -45) goNext();
              }}
            >
              {filteredCompetitions.map((item, index) => {
                const offset = getRelativeOffset(
                  index,
                  safeActiveIndex,
                  filteredCompetitions.length,
                );
                if (Math.abs(offset) > 2) return null;
                return (
                  <CompetitionCard
                    key={item.id}
                    item={item}
                    offset={offset}
                    viewport={viewport}
                    onSelect={() => {
                      if (offset === 0) setSelectedItem(item);
                      else setActiveIndex(index);
                    }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={filteredCompetitions.length <= 1}
              aria-label="Next competition"
              className="absolute right-4 z-40 hidden h-10 w-10 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-[#f24dcc]/65 hover:text-white disabled:opacity-30 sm:flex"
              style={{
                background: "rgba(16, 8, 22, 0.85)",
                borderColor: "rgba(255, 222, 238, 0.22)",
              }}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          {/* Pagination Dots (+ mobile prev/next controls) */}
          <div className="mt-4 flex items-center gap-3.5 sm:gap-2.5">
            <button
              type="button"
              onClick={goPrev}
              disabled={filteredCompetitions.length <= 1}
              aria-label="Previous competition"
              className="flex h-8 w-8 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-[#f24dcc]/65 hover:text-white disabled:opacity-30 sm:hidden"
              style={{
                background: "rgba(16, 8, 22, 0.85)",
                borderColor: "rgba(255, 222, 238, 0.22)",
              }}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <div className="flex items-center gap-2.5" role="tablist" aria-label="Competition slides">
              {filteredCompetitions.map((item, index) => {
                const isActive = index === safeActiveIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to ${item.title}`}
                    onClick={() => setActiveIndex(index)}
                    className={`h-2 rounded-full transition-all duration-300 ${isActive
                      ? "w-2.5 bg-[#f24dcc] shadow-[0_0_12px_rgba(242,77,204,0.8)]"
                      : "w-2 bg-white/25 hover:bg-white/45"
                      }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={filteredCompetitions.length <= 1}
              aria-label="Next competition"
              className="flex h-8 w-8 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-[#f24dcc]/65 hover:text-white disabled:opacity-30 sm:hidden"
              style={{
                background: "rgba(16, 8, 22, 0.85)",
                borderColor: "rgba(255, 222, 238, 0.22)",
              }}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div
          className="mt-16 flex flex-col items-center rounded-3xl border px-8 py-12 text-center"
          style={{
            background: "rgba(14, 7, 20, 0.8)",
            borderColor: "rgba(255, 222, 238, 0.14)",
          }}
        >
          <p className="text-base text-white/80">No competitions match your search.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("ALL");
              setSearchQuery("");
              setActiveIndex(0);
            }}
            className="mt-4 rounded-full border border-[#f24dcc]/50 bg-[#f24dcc]/15 px-5 py-2 text-xs uppercase tracking-widest text-white transition hover:bg-[#f24dcc]/25"
          >
            Reset Filters
          </button>
        </div>
      )}

      {selectedItem && (
        <CompetitionModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </section>
  );
}
