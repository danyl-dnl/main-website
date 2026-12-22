"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import petalWaveLeft from "@/app/assets/petals/left.webp";
import petalWaveRight from "@/app/assets/petals/right.webp";
import EventModal from "./eventmodal";
import {
  EVENTS_DATA,
  type EventCategory,
  type EventItem,
} from "@/data/events";

const CATEGORIES: Array<{ label: string; value: "ALL" | EventCategory }> = [
  { label: "All", value: "ALL" },
  { label: "Workshops", value: "WORKSHOP" },
  { label: "Talks", value: "TALK" },
  { label: "Exhibitions", value: "EXHIBITION" },
  { label: "Proshow", value: "PROSHOW" },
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

function EventCard({
  item,
  offset,
  viewport,
  onSelect,
}: {
  item: EventItem;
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
      className="absolute left-1/2 top-1/2 -ml-[clamp(76px,22vw,103px)] -mt-[134px] flex h-[268px] w-[clamp(152px,44vw,206px)] cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border p-3.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:brightness-110 sm:-ml-[196px] sm:-mt-[215px] sm:h-[430px] sm:w-[392px] sm:rounded-[24px] sm:p-7"
      style={{
        transform,
        opacity,
        zIndex,
        background: isCenter
          ? "radial-gradient(ellipse 90% 42% at 50% 96%, rgba(99, 102, 241, 0.36), transparent 72%), linear-gradient(180deg, rgba(13, 11, 28, 0.96) 0%, rgba(7, 6, 16, 0.98) 65%, rgba(24, 14, 48, 0.98) 100%)"
          : "radial-gradient(ellipse 85% 40% at 50% 96%, rgba(99, 102, 241, 0.24), transparent 72%), linear-gradient(180deg, rgba(11, 9, 24, 0.94) 0%, rgba(6, 5, 14, 0.97) 70%, rgba(19, 11, 38, 0.96) 100%)",
        borderColor: isCenter
          ? "rgba(154, 164, 255, 0.52)"
          : Math.abs(offset) === 1
            ? "rgba(145, 152, 245, 0.30)"
            : "rgba(138, 140, 232, 0.20)",
        boxShadow: isCenter
          ? "0 24px 70px rgba(0, 0, 0, 0.8), 0 0 34px rgba(108, 116, 255, 0.22), inset 0 1px 0 rgba(224, 231, 255, 0.16)"
          : "0 18px 42px rgba(0, 0, 0, 0.65), 0 0 20px rgba(108, 116, 255, 0.10), inset 0 1px 0 rgba(210, 218, 255, 0.08)",
      }}
    >
      <div style={{ fontFamily: "var(--font-josefin-sans), sans-serif" }}>
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#a5b4fc] sm:text-[13px] sm:tracking-[0.22em]">
          {item.category}
        </p>
        <h3 className="mt-1 text-[17px] font-normal leading-snug tracking-tight text-white sm:mt-2 sm:text-[31px] sm:leading-tight">
          {item.title}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-white/85 sm:mt-3.5 sm:gap-3.5 sm:text-base">
          <span className="inline-flex items-center gap-1 sm:gap-1.5">
            <svg
              className="h-3 w-3 text-[#818cf8] sm:h-4 sm:w-4"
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
              className="h-3 w-3 text-[#a78bfa] sm:h-4 sm:w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
            <span>{item.venue}</span>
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
    const palette = ["#60a5fa", "#818cf8", "#a78bfa", "#6366f1", "#c4b5fd"];
    const stars: StarParticle[] = Array.from({ length: 68 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00034,
      vy: (Math.random() - 0.5) * 0.00028,
      depth: 0.4 + (i % 5) * 0.2,
      size: 1.5 + (i % 3) * 0.75,
      alpha: 0.48 + (i % 4) * 0.1,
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
        const time = now * 0.001;
        const goalX = target.active ? target.x : 0.5 + Math.sin(time * 0.28) * 0.28;
        const goalY = target.active ? target.y : 0.46 + Math.cos(time * 0.21) * 0.22;
        smoothX += (goalX - smoothX) * (target.active ? 0.08 : 0.03);
        smoothY += (goalY - smoothY) * (target.active ? 0.08 : 0.03);
        const offsetX = (smoothX - 0.5) * 34;
        const offsetY = (smoothY - 0.5) * 24;

        ctx.clearRect(0, 0, width, height);

        const cursorPxX = smoothX * width;
        const cursorPxY = smoothY * height;
        const aura = ctx.createRadialGradient(
          cursorPxX,
          cursorPxY,
          0,
          cursorPxX,
          cursorPxY,
          Math.max(width, height) * 0.4,
        );
        aura.addColorStop(0, "rgba(99, 102, 241, 0.22)");
        aura.addColorStop(0.45, "rgba(139, 92, 246, 0.14)");
        aura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);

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
          ctx.rotate((idx % 2 === 0 ? 1 : -1) * (0.14 + time * 0.024 * (idx + 1) * 0.4));
          ctx.scale(1.45, 0.56);
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.strokeStyle =
            idx === 1
              ? "rgba(139, 92, 246, 0.24)"
              : idx === 0
                ? "rgba(96, 165, 250, 0.26)"
                : "rgba(99, 102, 241, 0.18)";
          ctx.lineWidth = 1.15;
          ctx.setLineDash(idx === 1 ? [12, 14] : [5, 10]);
          ctx.stroke();
          ctx.restore();
        });

        const linkRadius = 185;
        const neighborRadius = 128;
        const positions: Array<{ x: number; y: number; size: number; alpha: number; color: string; twinkle: number }> = [];

        for (const star of stars) {
          if (!reducedMotion) {
            star.x = (star.x + star.vx + 1) % 1;
            star.y = (star.y + star.vy + 1) % 1;
          }
          const sx = star.x * width + offsetX * star.depth;
          const sy = star.y * height + offsetY * star.depth;
          const twinkle = 0.72 + 0.28 * Math.sin(time * 1.6 + star.phase);
          positions.push({ x: sx, y: sy, size: star.size, alpha: star.alpha, color: star.color, twinkle });
        }

        for (let i = 0; i < positions.length; i++) {
          const a = positions[i];
          for (let j = i + 1; j < positions.length; j++) {
            const b = positions[j];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist < neighborRadius) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = i % 2 === 0 ? "#60a5fa" : "#8b5cf6";
              ctx.globalAlpha = (1 - dist / neighborRadius) * 0.24;
              ctx.lineWidth = 0.9;
              ctx.stroke();
            }
          }

          const distToFocus = Math.hypot(a.x - cursorPxX, a.y - cursorPxY);
          if (distToFocus < linkRadius) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(cursorPxX, cursorPxY);
            ctx.strokeStyle = target.active ? "#c7d2fe" : "#818cf8";
            ctx.globalAlpha = (1 - distToFocus / linkRadius) * (target.active ? 0.4 : 0.28);
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
          ctx.fillStyle = a.color;
          ctx.globalAlpha = a.alpha * a.twinkle;
          ctx.fill();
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
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}

export default function Events() {
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | EventCategory>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(2);
  const [selectedItem, setSelectedItem] = useState<EventItem | null>(null);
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

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return EVENTS_DATA.filter((item) => {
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
    filteredEvents.length === 0
      ? 0
      : Math.min(activeIndex, filteredEvents.length - 1);

  const handleCategoryChange = (category: "ALL" | EventCategory) => {
    setSelectedCategory(category);
    setActiveIndex(0);
    setFilterOpen(false);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setActiveIndex(0);
  };

  const goPrev = () => {
    if (filteredEvents.length <= 1) return;
    setActiveIndex((prev) =>
      prev <= 0 ? filteredEvents.length - 1 : prev - 1,
    );
  };

  const goNext = () => {
    if (filteredEvents.length <= 1) return;
    setActiveIndex((prev) =>
      prev >= filteredEvents.length - 1 ? 0 : prev + 1,
    );
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    pointerRef.current = { x: nx, y: ny, active: true };
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0.5, y: 0.4, active: false };
  };

  return (
    <section
      ref={sectionRef}
      id="events"
      aria-label="Events"
      tabIndex={-1}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative z-10 flex min-h-[100svh] flex-col items-center justify-evenly overflow-hidden px-3 pb-8 pt-24 sm:h-[100svh] sm:justify-start sm:px-8 sm:pb-5 sm:pt-32"
      style={{
        background: "#000000",
      }}
    >
      <MultiverseBackdrop pointerRef={pointerRef} />

      {/* Heading flanked by left & right indigo-blue-purple petal waves */}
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
                "radial-gradient(ellipse at center, rgba(6, 4, 18, 0.72) 0%, rgba(28, 22, 68, 0.40) 52%, transparent 80%)",
            }}
          />
          <h2
            className="relative z-10 select-none whitespace-nowrap text-center text-[clamp(26px,7.5vw,34px)] font-normal tracking-[0.06em] text-white sm:text-6xl sm:tracking-[0.08em] md:text-[68px]"
            style={{
              fontFamily: "var(--font-bodoni-moda), serif",
              textShadow:
                "0 6px 28px rgba(6, 4, 18, 0.92), 0 0 42px rgba(99, 102, 241, 0.46), 0 0 18px rgba(139, 92, 246, 0.34)",
            }}
          >
            <span
              className="mr-[0.06em] inline-block text-[1.45em] font-normal leading-none text-[#e0dcff]"
              style={{ fontFamily: "var(--font-pinyon-script), cursive" }}
            >
              E
            </span>
            vents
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
          background: "rgba(10, 10, 26, 0.48)",
          borderColor: "rgba(199, 210, 254, 0.16)",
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
            {/* Glowing Indigo-Purple Planet Sphere with Orbital Ring & Star */}
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center">
              <svg
                className={`pointer-events-none absolute inset-0 h-12 w-12 transition-transform duration-700 ${
                  filterOpen ? "rotate-90" : "group-hover:rotate-45"
                }`}
                viewBox="0 0 48 48"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="24"
                  cy="24"
                  r="21.5"
                  stroke="url(#ev-filter-orbit-grad)"
                  strokeWidth="1"
                  strokeDasharray="88 48"
                />
                <defs>
                  <linearGradient id="ev-filter-orbit-grad" x1="4" y1="6" x2="44" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#c7d2fe" stopOpacity="0.85" />
                    <stop offset="55%" stopColor="#818cf8" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.12" />
                  </linearGradient>
                </defs>
                <path
                  d="M24 0.5C24.3 2.1 24.9 2.7 26.5 3C24.9 3.3 24.3 3.9 24 5.5C23.7 3.9 23.1 3.3 21.5 3C23.1 2.7 23.7 2.1 24 0.5Z"
                  fill="#e0e7ff"
                />
                <circle cx="42" cy="35" r="1.8" fill="#818cf8" />
              </svg>

              <span
                className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border transition-all duration-300 group-hover:scale-105"
                style={{
                  borderColor: filterOpen
                    ? "rgba(199, 210, 254, 0.72)"
                    : "rgba(129, 140, 248, 0.45)",
                  background:
                    "radial-gradient(circle at 32% 30%, rgba(224, 231, 255, 0.35), rgba(99, 102, 241, 0.52) 44%, rgba(76, 29, 149, 0.74) 76%, rgba(10, 8, 24, 0.96) 100%)",
                  boxShadow: filterOpen
                    ? "0 0 22px rgba(129, 140, 248, 0.52), inset -4px -5px 10px rgba(8, 6, 22, 0.85)"
                    : "0 0 14px rgba(129, 140, 248, 0.28), inset -4px -5px 10px rgba(8, 6, 22, 0.85)",
                }}
              >
                <svg viewBox="0 0 32 32" className="h-full w-full opacity-75" fill="none" aria-hidden="true">
                  <path
                    d="M-2 20 C 7 12, 16 24, 34 14"
                    stroke="#c7d2fe"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M-2 25 C 10 18, 20 27, 34 20"
                    stroke="#a78bfa"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />
                </svg>
              </span>
            </span>

            <span
              className="inline-flex h-8 items-center gap-2.5 border px-3.5 text-sm backdrop-blur-md transition"
              style={{
                transform: "skewX(-12deg)",
                borderRadius: "8px",
                background: filterOpen
                  ? "rgba(99, 102, 241, 0.16)"
                  : "rgba(12, 10, 26, 0.76)",
                borderColor: filterOpen
                  ? "rgba(129, 140, 248, 0.55)"
                  : "rgba(199, 210, 254, 0.20)",
                boxShadow: filterOpen
                  ? "0 0 18px rgba(129, 140, 248, 0.22)"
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
                className={`h-3.5 w-3.5 text-white/75 transition-transform duration-300 ${
                  filterOpen ? "rotate-180 text-indigo-200" : ""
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
              aria-label="Filter events by category"
              className="absolute left-0 mt-2 w-44 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-xl"
              style={{
                background: "rgba(12, 10, 28, 0.96)",
                borderColor: "rgba(199, 210, 254, 0.20)",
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
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs tracking-wider transition ${
                        active
                          ? "bg-indigo-500/25 text-white"
                          : "text-white/75 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span>{label}</span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <label
          className="flex h-10 w-full items-center gap-2.5 rounded-full border px-4 backdrop-blur-md transition focus-within:border-indigo-400/60 sm:w-80"
          style={{
            background: "rgba(12, 10, 26, 0.78)",
            borderColor: "rgba(199, 210, 254, 0.18)",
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
            placeholder="Search events..."
            aria-label="Search events"
            className="w-full bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
          />
        </label>
      </div>

      {/* 3D Perspective Carousel */}
      {filteredEvents.length > 0 ? (
        <div className="relative mt-2 flex w-full max-w-[1560px] flex-col items-center justify-start sm:mt-4">
          <div className="relative flex w-full items-center justify-center">
            <button
              type="button"
              onClick={goPrev}
              disabled={filteredEvents.length <= 1}
              aria-label="Previous event"
              className="absolute left-3 z-40 hidden h-10 w-10 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-indigo-400/65 hover:text-white disabled:opacity-30 sm:flex"
              style={{
                background: "rgba(12, 10, 26, 0.85)",
                borderColor: "rgba(199, 210, 254, 0.22)",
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
              {filteredEvents.map((item, index) => {
                const offset = getRelativeOffset(
                  index,
                  safeActiveIndex,
                  filteredEvents.length,
                );
                if (Math.abs(offset) > 2) return null;
                return (
                  <EventCard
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
              disabled={filteredEvents.length <= 1}
              aria-label="Next event"
              className="absolute right-4 z-40 hidden h-10 w-10 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-indigo-400/65 hover:text-white disabled:opacity-30 sm:flex"
              style={{
                background: "rgba(12, 10, 26, 0.85)",
                borderColor: "rgba(199, 210, 254, 0.22)",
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
              disabled={filteredEvents.length <= 1}
              aria-label="Previous event"
              className="flex h-8 w-8 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-indigo-400/65 hover:text-white disabled:opacity-30 sm:hidden"
              style={{
                background: "rgba(12, 10, 26, 0.85)",
                borderColor: "rgba(199, 210, 254, 0.22)",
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

            <div className="flex items-center gap-2.5" role="tablist" aria-label="Event slides">
              {filteredEvents.map((item, index) => {
                const isActive = index === safeActiveIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to ${item.title}`}
                    onClick={() => setActiveIndex(index)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-2.5 bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,0.85)]"
                        : "w-2 bg-white/25 hover:bg-white/45"
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={filteredEvents.length <= 1}
              aria-label="Next event"
              className="flex h-8 w-8 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-indigo-400/65 hover:text-white disabled:opacity-30 sm:hidden"
              style={{
                background: "rgba(12, 10, 26, 0.85)",
                borderColor: "rgba(199, 210, 254, 0.22)",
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
            background: "rgba(12, 10, 26, 0.8)",
            borderColor: "rgba(199, 210, 254, 0.14)",
          }}
        >
          <p className="text-base text-white/80">No events match your search.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("ALL");
              setSearchQuery("");
              setActiveIndex(0);
            }}
            className="mt-4 rounded-full border border-indigo-400/50 bg-indigo-500/15 px-5 py-2 text-xs uppercase tracking-widest text-white transition hover:bg-indigo-500/25"
          >
            Reset Filters
          </button>
        </div>
      )}

      {selectedItem && (
        <EventModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </section>
  );
}
