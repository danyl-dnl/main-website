"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  COMPETITIONS_DATA,
  type CompetitionCategory,
  type CompetitionItem,
} from "./data";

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
    return {
      transform:
        "perspective(1000px) translate3d(0, 0, 0) rotateX(4deg) rotateY(4deg) scale(1)",
      opacity: 1,
      zIndex: 30,
    };
  }

  if (abs === 1) {
    const x = viewport === "compact" ? 185 : viewport === "medium" ? 265 : 312;
    const y = viewport === "compact" ? 4 : 6;
    const rotY = sign * -26;
    const scale = viewport === "compact" ? 0.78 : viewport === "medium" ? 0.82 : 0.86;
    return {
      transform: `perspective(1000px) translate3d(${sign * x}px, ${y}px, -40px) rotateX(4deg) rotateY(${rotY}deg) scale(${scale})`,
      opacity: viewport === "compact" ? 0.82 : 0.94,
      zIndex: 20,
    };
  }

  if (abs === 2) {
    const x = viewport === "compact" ? 310 : viewport === "medium" ? 465 : 546;
    const y = viewport === "compact" ? 10 : 12;
    const rotY = sign * -36;
    const scale = viewport === "compact" ? 0.62 : viewport === "medium" ? 0.68 : 0.72;
    return {
      transform: `perspective(1000px) translate3d(${sign * x}px, ${y}px, -90px) rotateX(4deg) rotateY(${rotY}deg) scale(${scale})`,
      opacity: viewport === "compact" ? 0.45 : 0.8,
      zIndex: 10,
    };
  }

  return {
    transform: `perspective(1000px) translate3d(${sign * 760}px, 20px, -160px) scale(0.55)`,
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
      onClick={!isCenter ? onSelect : undefined}
      role={!isCenter ? "button" : undefined}
      tabIndex={!isCenter ? 0 : undefined}
      onKeyDown={
        !isCenter
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect();
              }
            }
          : undefined
      }
      aria-label={!isCenter ? `Focus ${item.title}` : item.title}
      className={`absolute left-1/2 top-1/2 -ml-[136px] -mt-[155px] flex h-[310px] w-[272px] flex-col justify-between overflow-hidden rounded-[22px] border p-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:-ml-[156px] sm:-mt-[175px] sm:h-[350px] sm:w-[312px] sm:p-6 ${
        isCenter ? "cursor-default" : "cursor-pointer hover:brightness-110"
      }`}
      style={{
        transform,
        opacity,
        zIndex,
        background: isCenter
          ? "linear-gradient(180deg, rgba(24, 12, 30, 0.94) 0%, rgba(12, 6, 17, 0.98) 70%, rgba(44, 14, 48, 0.96) 100%)"
          : "linear-gradient(180deg, rgba(20, 10, 26, 0.92) 0%, rgba(11, 5, 16, 0.97) 75%, rgba(36, 12, 40, 0.94) 100%)",
        borderColor: isCenter
          ? "rgba(255, 195, 232, 0.55)"
          : Math.abs(offset) === 1
            ? "rgba(255, 205, 236, 0.30)"
            : "rgba(255, 205, 236, 0.20)",
        boxShadow: isCenter
          ? "0 24px 70px rgba(0, 0, 0, 0.72), 0 0 38px rgba(242, 77, 204, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.16)"
          : "0 18px 42px rgba(0, 0, 0, 0.56), 0 0 22px rgba(242, 77, 204, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
      }}
    >
      <div style={{ fontFamily: "var(--font-josefin-sans), sans-serif" }}>
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#e7a8cf]/80">
          {item.category}
        </p>
        <h3 className="mt-2 text-2xl font-normal tracking-tight text-white sm:text-[26px]">
          {item.title}
        </h3>

        <div className="mt-3 flex items-center gap-3 text-xs text-white/80 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <svg
              className="h-3.5 w-3.5 text-[#f24dcc]"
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
          <span className="inline-flex items-center gap-1.5">
            <svg
              className="h-3.5 w-3.5 text-[#f24dcc]"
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

      <div className="relative mt-3 flex h-[155px] w-full items-center justify-center sm:h-[182px]">
        {item.artwork}
      </div>
    </article>
  );
}

const PETAL_STRANDS = Array.from({ length: 14 }, (_, i) => i);

function PetalSideRibbon({ side }: { side: "left" | "right" }) {
  const isRight = side === "right";
  const gradId = `petal-grad-${side}`;
  const glowId = `petal-glow-${side}`;

  return (
    <svg
      viewBox="0 0 560 180"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 h-[150px] w-[340px] opacity-90 sm:h-[185px] sm:w-[540px] ${
        isRight ? "left-1/2 ml-16 sm:ml-28" : "right-1/2 mr-16 sm:mr-28"
      }`}
      style={{
        transform: isRight ? "translateY(-50%) scaleX(-1)" : "translateY(-50%)",
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="40" y1="90" x2="540" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5a2fd8" stopOpacity="0" />
          <stop offset="28%" stopColor="#813ae6" stopOpacity="0.45" />
          <stop offset="68%" stopColor="#f24dcc" stopOpacity="0.68" />
          <stop offset="94%" stopColor="#ff9cd8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#f24dcc" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={glowId} cx="72%" cy="62%" r="48%">
          <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#7a2cd8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#050208" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="385" cy="108" rx="180" ry="62" fill={`url(#${glowId})`} />

      {PETAL_STRANDS.map((i) => {
        const t = i / (PETAL_STRANDS.length - 1);
        const yStart = 58 + t * 44;
        const c1y = 148 - t * 118;
        const c2y = 12 + t * 135;
        const yEnd = 152 - t * 38;
        const c3y = 165 - t * 55;
        return (
          <path
            key={i}
            d={`M 18 ${yStart} C 135 ${c1y}, 255 ${c2y}, 372 ${92 + (t - 0.5) * 46} S 485 ${c3y}, 548 ${yEnd}`}
            stroke={`url(#${gradId})`}
            strokeWidth={0.85 + (1 - Math.abs(t - 0.5) * 1.4) * 0.6}
            strokeOpacity={0.28 + (1 - Math.abs(t - 0.5) * 1.6) * 0.45}
          />
        );
      })}
    </svg>
  );
}

export default function Competitions() {
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | CompetitionCategory>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(2);
  const [viewport, setViewport] = useState<ViewportSize>("wide");
  const filterRef = useRef<HTMLDivElement>(null);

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

  return (
    <section
      id="competitions"
      aria-label="Competitions"
      tabIndex={-1}
      className="relative z-10 flex min-h-screen flex-col items-center justify-start overflow-hidden px-4 pb-20 pt-28 sm:px-8 sm:pt-32"
      style={{
        background:
          "radial-gradient(ellipse 75% 45% at 50% 66%, rgba(168, 36, 132, 0.16), transparent 72%), linear-gradient(180deg, rgba(6, 2, 10, 0.94) 0%, #050208 100%)",
      }}
    >
      {/* Heading with flanking petal mesh ribbons */}
      <div className="relative z-20 flex w-full items-center justify-center py-4 sm:py-6">
        <PetalSideRibbon side="left" />
        <PetalSideRibbon side="right" />
        <h2
          className="relative z-10 select-none text-center text-4xl font-normal tracking-[0.08em] text-white drop-shadow-[0_2px_22px_rgba(242,77,204,0.28)] sm:text-5xl md:text-[54px]"
          style={{ fontFamily: "var(--font-belanosima), sans-serif" }}
        >
          <span
            className="mr-[0.06em] inline-block text-[1.45em] font-normal leading-none text-[#ffd9ee]"
            style={{ fontFamily: "var(--font-great-vibes), cursive" }}
          >
            C
          </span>
          ompetitions
        </h2>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="relative z-40 mt-10 flex w-full max-w-4xl flex-col items-stretch justify-between gap-4 sm:mt-14 sm:flex-row sm:items-center"
        style={{ fontFamily: "var(--font-josefin-sans), sans-serif" }}
      >
        <div ref={filterRef} className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((open) => !open)}
            aria-expanded={filterOpen}
            aria-haspopup="listbox"
            className="inline-flex h-10 items-center justify-between gap-4 rounded-full border px-4 text-sm text-white/85 backdrop-blur-md transition hover:border-[#f24dcc]/50 hover:text-white"
            style={{
              background: "rgba(14, 7, 20, 0.78)",
              borderColor: "rgba(255, 222, 238, 0.18)",
            }}
          >
            <span className="inline-flex items-center gap-2.5">
              <svg
                className="h-4 w-4 text-[#f24dcc]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="M4 5h16l-6.5 7.5v5.5l-3 1.5v-7L4 5Z" strokeLinejoin="round" />
              </svg>
              <span>
                {selectedCategory === "ALL"
                  ? "Filter"
                  : CATEGORIES.find((c) => c.value === selectedCategory)?.label ??
                    selectedCategory}
              </span>
            </span>
            <svg
              className={`h-4 w-4 text-white/70 transition-transform ${filterOpen ? "rotate-180" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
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
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs tracking-wider transition ${
                        active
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
        <div className="relative mt-12 flex w-full max-w-[1400px] flex-col items-center sm:mt-14">
          <div className="relative flex w-full items-center justify-center">
            <button
              type="button"
              onClick={goPrev}
              disabled={filteredCompetitions.length <= 1}
              aria-label="Previous competition"
              className="absolute left-0 z-40 flex h-10 w-10 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-[#f24dcc]/65 hover:text-white disabled:opacity-30 sm:left-3"
              style={{
                background: "rgba(16, 8, 22, 0.78)",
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

            <div className="relative h-[380px] w-full sm:h-[420px]">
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
                    onSelect={() => setActiveIndex(index)}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={filteredCompetitions.length <= 1}
              aria-label="Next competition"
              className="absolute right-0 z-40 flex h-10 w-10 items-center justify-center rounded-full border text-white/80 backdrop-blur-md transition hover:border-[#f24dcc]/65 hover:text-white disabled:opacity-30 sm:right-4"
              style={{
                background: "rgba(16, 8, 22, 0.78)",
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

          {/* Pagination Dots */}
          <div className="mt-4 flex items-center gap-2.5" role="tablist" aria-label="Competition slides">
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
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive
                      ? "w-2.5 bg-[#f24dcc] shadow-[0_0_12px_rgba(242,77,204,0.8)]"
                      : "w-2 bg-white/25 hover:bg-white/45"
                  }`}
                />
              );
            })}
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
    </section>
  );
}
