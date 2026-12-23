"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import scheduleSphere from "@/app/assets/sphere/schedule.webp";
import MobileCatalog from "../shared/mobile-catalog";
import {
  SCHEDULE_DATA,
  type ScheduleDay,
  type ScheduleItem,
} from "@/data/schedule";

const TIMELINES: Array<"All" | ScheduleDay> = ["All", "Day 1", "Day 2", "Day 3"];

const REALMS: Array<{ label: string; value: "ALL" | ScheduleItem["type"] }> = [
  { label: "All", value: "ALL" },
  { label: "Competition", value: "COMPETITION" },
  { label: "Lectures", value: "TALK" },
  { label: "Events", value: "EVENT" },
  { label: "Workshops", value: "WORKSHOP" },
];

const DEFAULT_STAGE_SIZE = { width: 1440, height: 760 };

function getOrbitGeometry(width: number, height: number) {
  if (width < 640) {
    const stepRad = 0.54;
    const usableH = Math.max(160, height - 16);
    const cardSlotH = Math.min(72, Math.max(44, usableH * 0.175));
    const orbitRadius = Math.max(
      76,
      Math.min(196, (usableH - cardSlotH) / (2 * Math.sin(1.5 * stepRad))),
    );
    const planetSize = Math.round(
      Math.max(152, Math.min(276, orbitRadius * 1.44)),
    );
    const planetRadius = planetSize / 2;
    const planetCx = Math.round(-planetRadius * 0.25);
    const centerY = height * 0.5;
    const cardScale = Math.max(0.68, Math.min(1, usableH / 410));
    return {
      tier: "mobile" as const,
      planetSize,
      planetRadius,
      planetCx,
      orbitRadius,
      centerY,
      cardScale,
      stepRad,
      lineLen: Math.max(8, Math.round(orbitRadius * 0.072)),
      lineGap: 6,
      skewDeg: 10,
    };
  }

  if (width < 1024) {
    const stepRad = 0.5;
    const usableH = Math.max(200, height - 24);
    const cardSlotH = Math.min(82, Math.max(52, usableH * 0.18));
    const orbitRadius = Math.max(
      104,
      Math.min(268, (usableH - cardSlotH) / (2 * Math.sin(1.5 * stepRad))),
    );
    const planetSize = Math.round(
      Math.max(204, Math.min(390, orbitRadius * 1.48)),
    );
    const planetRadius = planetSize / 2;
    const planetCx = Math.round(-planetRadius * 0.08);
    const centerY = height * 0.5;
    const cardScale = Math.max(0.68, Math.min(1, usableH / 470));
    return {
      tier: "tablet" as const,
      planetSize,
      planetRadius,
      planetCx,
      orbitRadius,
      centerY,
      cardScale,
      stepRad,
      lineLen: Math.max(16, Math.round(orbitRadius * 0.11)),
      lineGap: 12,
      skewDeg: 14,
    };
  }

  if (width < 1280) {
    const navClearance = Math.min(116, Math.max(88, height * 0.13));
    const usableH = Math.max(220, height - navClearance - 20);
    const stepRad = 0.48;
    const cardSlotH = Math.min(104, Math.max(60, usableH * 0.18));
    const orbitRadius = Math.max(
      120,
      Math.min(332, (usableH - cardSlotH) / (2 * Math.sin(1.5 * stepRad))),
    );
    const planetSize = Math.round(
      Math.max(250, Math.min(540, orbitRadius * 1.62)),
    );
    const planetRadius = planetSize / 2;
    const planetCx = Math.round(planetRadius * 0.14);
    const centerY = navClearance + (height - navClearance - 20) / 2;
    const cardScale = Math.max(0.64, Math.min(1, usableH / 600));
    return {
      tier: "laptop" as const,
      planetSize,
      planetRadius,
      planetCx,
      orbitRadius,
      centerY,
      cardScale,
      stepRad,
      lineLen: Math.max(20, Math.round(orbitRadius * 0.1)),
      lineGap: 14,
      skewDeg: 14,
    };
  }

  const navClearance = Math.min(124, Math.max(96, height * 0.125));
  const usableH = Math.max(250, height - navClearance - 24);
  const stepRad = 0.48;
  const cardSlotH = Math.min(120, Math.max(66, usableH * 0.18));
  const orbitRadius = Math.max(
    136,
    Math.min(440, (usableH - cardSlotH) / (2 * Math.sin(1.5 * stepRad))),
  );
  const planetSize = Math.round(
    Math.max(290, Math.min(680, orbitRadius * 1.62)),
  );
  const planetRadius = planetSize / 2;
  const planetCx = Math.round(planetRadius * 0.18);
  const centerY = navClearance + (height - navClearance - 24) / 2;
  const cardScale = Math.max(0.64, Math.min(1, usableH / 660));
  return {
    tier: "desktop" as const,
    planetSize,
    planetRadius,
    planetCx,
    orbitRadius,
    centerY,
    cardScale,
    stepRad,
    lineLen: Math.max(24, Math.round(orbitRadius * 0.105)),
    lineGap: 18,
    skewDeg: 14,
  };
}

function getScheduleTheme(isBlue: boolean, isFocused: boolean) {
  if (isBlue) {
    return {
      background:
        "radial-gradient(ellipse 90% 42% at 50% 96%, rgba(112, 78, 210, 0.36), transparent 72%), linear-gradient(180deg, rgba(16, 11, 22, 0.96) 0%, rgba(8, 5, 12, 0.98) 65%, rgba(20, 12, 32, 0.98) 100%)",
      borderColor: isFocused
        ? "rgba(162, 140, 240, 0.56)"
        : "rgba(150, 130, 228, 0.36)",
      boxShadow:
        "0 18px 46px rgba(0, 0, 0, 0.72), 0 0 26px rgba(124, 96, 218, 0.16), inset 0 1px 0 rgba(214, 206, 255, 0.12)",
      timeColor: "#a5b4fc",
      realmColor: "rgba(165, 180, 252, 0.92)",
      pinColor: "#818cf8",
      dotFill: "#e0e7ff",
      lineStroke: "rgba(129, 140, 248, 0.72)",
    };
  }

  return {
    background:
      "radial-gradient(ellipse 90% 42% at 50% 96%, rgba(162, 68, 118, 0.36), transparent 72%), linear-gradient(180deg, rgba(19, 10, 20, 0.96) 0%, rgba(10, 5, 12, 0.98) 65%, rgba(28, 10, 22, 0.98) 100%)",
    borderColor: isFocused
      ? "rgba(220, 140, 184, 0.56)"
      : "rgba(220, 140, 184, 0.36)",
    boxShadow:
      "0 18px 46px rgba(0, 0, 0, 0.72), 0 0 26px rgba(198, 108, 158, 0.14), inset 0 1px 0 rgba(255, 220, 238, 0.12)",
    timeColor: "#d98ab4",
    realmColor: "rgba(217, 138, 180, 0.9)",
    pinColor: "#cc78a6",
    dotFill: "#ffd9ee",
    lineStroke: "rgba(217, 138, 180, 0.72)",
  };
}

export default function Schedule() {
  const [selectedTimeline, setSelectedTimeline] = useState<"All" | ScheduleDay>("Day 1");
  const [selectedRealm, setSelectedRealm] = useState<"ALL" | ScheduleItem["type"]>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [orbitIndex, setOrbitIndex] = useState(1);
  const [stageSize, setStageSize] = useState(DEFAULT_STAGE_SIZE);
  const stageRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const lastWheelRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const orbitStateRef = useRef({ index: 0, count: 0 });

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SCHEDULE_DATA.filter((item) => {
      const matchesTimeline =
        selectedTimeline === "All" || item.day === selectedTimeline;
      const matchesRealm =
        selectedRealm === "ALL" || item.type === selectedRealm;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.realm.toLowerCase().includes(query) ||
        item.venue.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query);
      return matchesTimeline && matchesRealm && matchesQuery;
    });
  }, [selectedTimeline, selectedRealm, searchQuery]);

  const safeOrbitIndex =
    filteredItems.length === 0
      ? 0
      : Math.min(orbitIndex, filteredItems.length - 1);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const updateSize = () => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(stageEl);
    window.addEventListener("resize", updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  useEffect(() => {
    orbitStateRef.current = {
      index: safeOrbitIndex,
      count: filteredItems.length,
    };
  }, [safeOrbitIndex, filteredItems.length]);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const onWheel = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest(".mobile-catalog")) return;
      const { index, count } = orbitStateRef.current;
      if (count <= 1 || Math.abs(event.deltaY) < 4) return;

      const now = performance.now();
      const goingDown = event.deltaY > 0;
      const canStepDown = goingDown && index < count - 1;
      const canStepUp = !goingDown && index > 0;

      // Absorb brief trackpad inertia right after stepping so it doesn't leak to page scroll
      if (now - lastWheelRef.current < 240) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (!canStepDown && !canStepUp) return;

      event.preventDefault();
      event.stopPropagation();
      lastWheelRef.current = now;
      setOrbitIndex((prev) =>
        goingDown ? Math.min(count - 1, prev + 1) : Math.max(0, prev - 1),
      );
    };

    sectionEl.addEventListener("wheel", onWheel, { passive: false });
    return () => sectionEl.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const onTouchStart = (event: TouchEvent) => {
      touchStartYRef.current = event.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (event: TouchEvent) => {
      const startY = touchStartYRef.current;
      const currentY = event.touches[0]?.clientY;
      if (startY === null || typeof currentY !== "number") return;

      const { index, count } = orbitStateRef.current;
      if (count <= 1) return;

      const deltaY = startY - currentY;
      if (Math.abs(deltaY) < 6) return;

      const goingDown = deltaY > 0;
      const canStepDown = goingDown && index < count - 1;
      const canStepUp = !goingDown && index > 0;

      if (!canStepDown && !canStepUp) return;

      event.preventDefault();
      event.stopPropagation();

      if (Math.abs(deltaY) >= 28) {
        const nextIndex = goingDown
          ? Math.min(count - 1, index + 1)
          : Math.max(0, index - 1);
        orbitStateRef.current.index = nextIndex;
        touchStartYRef.current = currentY;
        setOrbitIndex(nextIndex);
      }
    };

    const onTouchEnd = () => {
      touchStartYRef.current = null;
    };

    stageEl.addEventListener("touchstart", onTouchStart, { passive: true });
    stageEl.addEventListener("touchmove", onTouchMove, { passive: false });
    stageEl.addEventListener("touchend", onTouchEnd, { passive: true });
    stageEl.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      stageEl.removeEventListener("touchstart", onTouchStart);
      stageEl.removeEventListener("touchmove", onTouchMove);
      stageEl.removeEventListener("touchend", onTouchEnd);
      stageEl.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  const geometry = getOrbitGeometry(stageSize.width, stageSize.height);
  const orbitCenterY = geometry.centerY;
  const sphereTextPadLeft = Math.max(
    0,
    geometry.planetRadius -
      geometry.planetCx +
      (geometry.tier === "mobile" ? 4 : geometry.tier === "tablet" ? -6 : 10),
  );

  const visibleCount = Math.min(4, filteredItems.length);
  const windowStart =
    filteredItems.length <= 4
      ? 0
      : Math.max(0, Math.min(safeOrbitIndex - 1, filteredItems.length - 4));
  const midSlot = (visibleCount - 1) / 2;

  // Compute up to 4 orbital nodes & star angle along the outer circle
  const orbitalNodes = filteredItems
    .slice(windowStart, windowStart + visibleCount)
    .map((item, slot) => {
      const idx = windowStart + slot;
      const isFocused = idx === safeOrbitIndex;
      const angle = (slot - midSlot) * geometry.stepRad;
      const dotX = geometry.planetCx + geometry.orbitRadius * Math.cos(angle);
      const dotY = orbitCenterY + geometry.orbitRadius * Math.sin(angle);
      const opacity = isFocused ? 1 : 0.88;
      const theme = getScheduleTheme(idx % 2 === 1, isFocused);
      return {
        item,
        idx,
        isFocused,
        dotX,
        dotY,
        lineLen: geometry.lineLen,
        opacity,
        theme,
      };
    });

  const starAngle = -1.08 + safeOrbitIndex * 0.14;
  const starX = geometry.planetCx + geometry.orbitRadius * Math.cos(starAngle);
  const starY = orbitCenterY + geometry.orbitRadius * Math.sin(starAngle);

  return (
    <section
      ref={sectionRef}
      id="schedule"
      aria-label="Schedule"
      tabIndex={-1}
      className="browse-section relative z-10 flex h-[100svh] max-h-[100svh] snap-start flex-col justify-start overflow-hidden overscroll-contain pt-[clamp(92px,11.5svh,112px)] sm:pt-[clamp(96px,12svh,116px)] lg:pt-0"
      style={{
        background: "#000000",
        fontFamily: "var(--font-josefin-sans), sans-serif",
      }}
    >
      <MobileCatalog title="Schedule" query={searchQuery} onQueryChange={(value) => {
        setSearchQuery(value);
        setOrbitIndex(0);
      }} filters={[
        {
          label: "Day", value: selectedTimeline,
          options: TIMELINES.map((day) => ({ label: day, value: day })),
          onChange: (value) => {
            const day = TIMELINES.find((entry) => entry === value);
            if (day) setSelectedTimeline(day);
            setOrbitIndex(0);
          },
        },
        {
          label: "Type", value: selectedRealm, options: REALMS,
          onChange: (value) => {
            const realm = REALMS.find((entry) => entry.value === value);
            if (realm) setSelectedRealm(realm.value);
            setOrbitIndex(0);
          },
        },
      ]} items={filteredItems.map((item) => ({
        id: item.id, title: item.title,
        meta: `${item.day} · ${item.startTime} ${item.endTime}`,
        description: `${item.realm} · ${item.venue}`,
      }))} />
      {/* Mobile / Tablet Frameless Editorial Filter Header (Search on top + 2-column Timelines & Realm below) */}
      <div className="relative z-40 mx-auto flex w-full max-w-6xl shrink-0 flex-col gap-[clamp(10px,2.2svh,24px)] px-5 pb-[clamp(4px,1svh,10px)] sm:px-8 lg:hidden">
        {/* Gradient-bordered search pill button (pink-to-blue accent) */}
        <div className="rounded-full bg-gradient-to-r from-[#d98ab4]/65 via-[#a5b4fc]/55 to-[#818cf8]/65 p-[1.25px] shadow-[0_0_20px_rgba(165,180,252,0.14)] transition-all duration-300 focus-within:from-[#d98ab4] focus-within:via-[#a5b4fc] focus-within:to-[#818cf8] focus-within:shadow-[0_0_24px_rgba(165,180,252,0.32)]">
          <label
            className="flex h-[clamp(36px,5.2svh,44px)] w-full cursor-text items-center gap-2.5 rounded-full px-4 sm:px-5"
            style={{
              background:
                "linear-gradient(135deg, rgba(36, 12, 30, 0.94), rgba(18, 13, 38, 0.94))",
            }}
          >
            <svg
              className="h-4 w-4 shrink-0 text-[#c99cd8]/85"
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
              type="text"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setOrbitIndex(0);
              }}
              placeholder="Search schedule..."
              aria-label="Search schedule"
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none sm:text-base"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setOrbitIndex(0);
                }}
                aria-label="Clear search"
                className="shrink-0 text-white/75 transition hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </label>
        </div>

        {/* Two-column Filters: Left = Timelines (Pink), Right = Realm (Events Blue-Purple) */}
        <div className="grid grid-cols-2 gap-6 sm:gap-10">
          {/* Left Column: Timelines */}
          <div>
            <p className="mb-[clamp(4px,1svh,8px)] flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#d98ab4]/85 sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d98ab4] shadow-[0_0_8px_#d98ab4]" />
              <span>Timelines</span>
            </p>
            <div className="flex flex-col border-l border-[#d98ab4]/20">
              {TIMELINES.map((day) => {
                const active = selectedTimeline === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => {
                      setSelectedTimeline(day);
                      setOrbitIndex(1);
                    }}
                    className={`group relative -ml-[1px] flex items-center border-l-2 py-[clamp(2px,0.5svh,5px)] pl-3.5 text-left text-xs tracking-wide transition-all duration-300 sm:text-sm ${
                      active
                        ? "border-[#d98ab4] font-medium text-white"
                        : "border-transparent text-white/45 hover:border-[#d98ab4]/40 hover:text-white/85"
                    }`}
                  >
                    <span>{day}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Realm */}
          <div>
            <p className="mb-[clamp(4px,1svh,8px)] flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#a5b4fc]/90 sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#818cf8] shadow-[0_0_8px_#818cf8]" />
              <span>Realm</span>
            </p>
            <div className="flex flex-col border-l border-[#818cf8]/25">
              {REALMS.map(({ label, value }) => {
                const active = selectedRealm === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setSelectedRealm(value);
                      setOrbitIndex(1);
                    }}
                    className={`group relative -ml-[1px] flex items-center gap-2 border-l-2 py-[clamp(2px,0.5svh,5px)] pl-3.5 text-left text-xs tracking-wide transition-all duration-300 sm:text-sm ${
                      active
                        ? "border-[#818cf8] font-medium text-white"
                        : "border-transparent text-white/45 hover:border-[#818cf8]/40 hover:text-white/85"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-all ${
                        active
                          ? "scale-110 bg-[#a5b4fc] shadow-[0_0_8px_#818cf8]"
                          : "bg-transparent group-hover:bg-[#a5b4fc]/45"
                      }`}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Unified Orbital Stage (Responsive across Mobile, Tablet, Laptop, Desktop) */}
      <div
        ref={stageRef}
        className="relative min-h-0 w-full flex-1 overflow-hidden"
      >
        {/* Outer Orbital Circle + Dynamic Node Dots & Connector Lines */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          viewBox={`0 0 ${stageSize.width} ${stageSize.height}`}
          fill="none"
        >
          <defs>
            <filter id="sched-node-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer Orbital Circle leaving clear gap after sphere */}
          <circle
            cx={geometry.planetCx}
            cy={orbitCenterY}
            r={geometry.orbitRadius}
            stroke="rgba(217, 138, 180, 0.45)"
            strokeWidth="1.25"
          />

          {/* Rotating 4-point star along the orbit */}
          <path
            d={`M ${starX} ${starY - 10} C ${starX + 1.4} ${starY - 2.6} ${starX + 2.6} ${starY - 1.4} ${starX + 10} ${starY} C ${starX + 2.6} ${starY + 1.4} ${starX + 1.4} ${starY + 2.6} ${starX} ${starY + 10} C ${starX - 1.4} ${starY + 2.6} ${starX - 2.6} ${starY + 1.4} ${starX - 10} ${starY} C ${starX - 2.6} ${starY - 1.4} ${starX - 1.4} ${starY - 2.6} ${starX} ${starY - 10} Z`}
            fill="#ffd9ee"
            className="transition-all duration-500 ease-out"
          />

          {/* Exact horizontal connector lines + node dots moving along the outer circle */}
          {orbitalNodes.map(({ item, dotX, dotY, lineLen, opacity, theme }) => (
            <g
              key={item.id}
              style={{ opacity }}
              className="transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <line
                x1={dotX}
                y1={dotY}
                x2={dotX + lineLen}
                y2={dotY}
                stroke={theme.lineStroke}
                strokeWidth="1.25"
              />
              <circle
                cx={dotX}
                cy={dotY}
                r={geometry.tier === "mobile" ? "3.8" : "5"}
                fill={theme.dotFill}
                filter="url(#sched-node-glow)"
              />
            </g>
          ))}
        </svg>

        {/* Schedule Sphere Asset (pinned to left edge on all viewports) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute z-10 flex items-center justify-center text-center ${
            geometry.tier === "mobile"
              ? "pr-2"
              : geometry.tier === "tablet"
                ? "pr-4"
                : geometry.tier === "laptop"
                  ? "pr-6"
                  : "pr-8"
          }`}
          style={{
            left: `${geometry.planetCx - geometry.planetRadius}px`,
            top: `${orbitCenterY}px`,
            width: `${geometry.planetSize}px`,
            height: `${geometry.planetSize}px`,
            paddingLeft: `${sphereTextPadLeft}px`,
            transform: "translateY(-50%)",
          }}
        >
          <Image
            src={scheduleSphere}
            alt=""
            priority
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
          />
          <div className="relative z-10">
            <p
              className="italic text-[#d98ab4]"
              style={{
                fontSize: `${Math.round(Math.max(10, Math.min(22, geometry.planetSize * 0.036)))}px`,
              }}
            >
              {selectedTimeline === "All" ? "All Days" : selectedTimeline}
            </p>
            <h2
              className="mt-0.5 font-medium leading-tight tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.8)]"
              style={{
                fontFamily: "var(--font-bodoni-moda), serif",
                fontSize: `${Math.round(Math.max(18, Math.min(62, geometry.planetSize * 0.095)))}px`,
              }}
            >
              Schedule
            </h2>
          </div>
        </div>

        {/* Orbital Event Cards along the outer circle arc (4 visible at a time on all screens) */}
        {filteredItems.length > 0 ? (
          <div className="pointer-events-none absolute inset-0 z-20">
            {orbitalNodes.map(
              ({ item, idx, isFocused, dotX, dotY, lineLen, opacity, theme }) => {
                const rowLeft = dotX + lineLen + geometry.lineGap;
                const scale = (isFocused ? 1 : 0.95) * geometry.cardScale;
                return (
                  <div
                    key={item.id}
                    onClick={() => setOrbitIndex(idx)}
                    className="pointer-events-auto group absolute right-2.5 flex cursor-pointer flex-col gap-0.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:right-6 sm:flex-row sm:items-center sm:gap-4 lg:right-[285px] lg:gap-5 xl:right-[355px]"
                    style={{
                      left: `${rowLeft}px`,
                      top: `${dotY}px`,
                      transform: `translateY(-50%) scale(${scale})`,
                      transformOrigin: "left center",
                      opacity,
                    }}
                  >
                    {/* Time Column (compact row above card on mobile, left column on sm+) */}
                    <div className="flex shrink-0 items-baseline gap-2 pl-2 sm:w-20 sm:flex-col sm:items-end sm:gap-0.5 sm:pl-0 lg:w-24 xl:w-28">
                      <span
                        className="text-xs font-medium italic tracking-wide sm:text-base lg:text-[22px] xl:text-[25px]"
                        style={{ color: theme.timeColor }}
                      >
                        {item.startTime}
                      </span>
                      <span className="text-[9px] text-white/55 sm:text-[11px] xl:text-xs">
                        {item.endTime}
                      </span>
                    </div>

                    {/* Skewed Parallelogram Card (Pink for 1st/3rd, Events Blue-Purple for 2nd/4th) */}
                    <div className="relative min-w-0 max-w-[740px] flex-1 px-1 sm:px-2">
                      <div
                        className="relative flex min-h-[48px] items-center justify-between rounded-xl border px-3 py-1.5 transition-all duration-300 group-hover:brightness-110 sm:min-h-[72px] sm:rounded-2xl sm:px-5 sm:py-3.5 lg:min-h-[94px] lg:px-8 lg:py-4 xl:min-h-[108px] xl:px-10 xl:py-5"
                        style={{
                          transform: `skewX(-${geometry.skewDeg}deg)`,
                          background: theme.background,
                          borderColor: theme.borderColor,
                          boxShadow: theme.boxShadow,
                        }}
                      >
                        <div
                          className="flex w-full min-w-0 items-center justify-between gap-2 sm:gap-4"
                          style={{ transform: `skewX(${geometry.skewDeg}deg)` }}
                        >
                          <div className="min-w-0 flex-1">
                            <p
                              className="truncate text-[8px] uppercase tracking-[0.16em] sm:text-[10px] sm:tracking-[0.2em] lg:text-[11px] xl:text-xs"
                              style={{ color: theme.realmColor }}
                            >
                              {item.realm}{" "}
                              <span className="mx-1 text-white/30">|</span>{" "}
                              {item.type}
                            </p>
                            <h3 className="mt-0.5 truncate text-xs font-medium uppercase tracking-[0.08em] text-white sm:mt-1 sm:text-base sm:tracking-[0.12em] lg:text-xl xl:text-2xl">
                              {item.title}
                            </h3>
                          </div>

                          <div className="flex shrink-0 items-center gap-1 text-[9px] tracking-wide text-white/85 sm:gap-2 sm:text-xs lg:text-sm xl:text-[15px]">
                            <svg
                              className="h-3 w-3 shrink-0 sm:h-4 sm:w-4 xl:h-[18px] xl:w-[18px]"
                              style={{ color: theme.pinColor }}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
                              <circle cx="12" cy="11" r="2.2" />
                            </svg>
                            <span className="max-w-[54px] truncate sm:max-w-none">
                              {item.venue}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              },
            )}
          </div>
        ) : (
          <div className="relative z-20 flex h-full items-center justify-center px-6 lg:pl-[340px] lg:pr-[340px]">
            <div
              className="flex max-w-md flex-col items-center rounded-3xl border px-8 py-10 text-center"
              style={{
                background: "rgba(19, 10, 20, 0.85)",
                borderColor: "rgba(220, 140, 184, 0.2)",
              }}
            >
              <p className="text-sm text-white/80">No sessions match your filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedTimeline("All");
                  setSelectedRealm("ALL");
                  setSearchQuery("");
                  setOrbitIndex(1);
                }}
                className="mt-4 rounded-full border border-[#dc8cb8]/50 bg-[#a24476]/25 px-5 py-2 text-xs uppercase tracking-widest text-white transition hover:bg-[#a24476]/40"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Desktop Frameless Editorial Right-Side Controls */}
      <aside
        aria-label="Schedule filters"
        className="absolute right-10 z-30 hidden max-h-[calc(100svh-120px)] w-[232px] -translate-y-1/2 flex-col gap-[clamp(14px,3.2svh,36px)] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex lg:right-14 lg:w-[248px] xl:right-24 xl:w-[276px]"
        style={{ top: `${orbitCenterY}px` }}
      >
        {/* Gradient-bordered search pill button (pink-to-blue accent) */}
        <div className="rounded-full bg-gradient-to-r from-[#d98ab4]/65 via-[#a5b4fc]/55 to-[#818cf8]/65 p-[1.25px] shadow-[0_0_20px_rgba(165,180,252,0.14)] transition-all duration-300 focus-within:from-[#d98ab4] focus-within:via-[#a5b4fc] focus-within:to-[#818cf8] focus-within:shadow-[0_0_24px_rgba(165,180,252,0.32)]">
          <label
            className="flex h-[clamp(36px,5svh,44px)] w-full cursor-text items-center gap-3 rounded-full px-4"
            style={{
              background:
                "linear-gradient(135deg, rgba(36, 12, 30, 0.94), rgba(18, 13, 38, 0.94))",
            }}
          >
            <svg
              className="h-[18px] w-[18px] shrink-0 text-[#c99cd8]/85"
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
              type="text"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setOrbitIndex(0);
              }}
              placeholder="Search schedule..."
              aria-label="Search schedule"
              className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-white/50 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setOrbitIndex(0);
                }}
                aria-label="Clear search"
                className="shrink-0 text-white/75 transition hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </label>
        </div>

        {/* Vertical Timeline Index (Competitions Pink accent) */}
        <div>
          <p className="mb-[clamp(8px,1.5svh,14px)] flex items-center gap-2 text-xs uppercase tracking-[0.26em] text-[#d98ab4]/85">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d98ab4] shadow-[0_0_8px_#d98ab4]" />
            <span>Timelines</span>
          </p>
          <div className="flex flex-col border-l border-[#d98ab4]/20">
            {TIMELINES.map((day) => {
              const active = selectedTimeline === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    setSelectedTimeline(day);
                    setOrbitIndex(1);
                  }}
                  className={`group relative -ml-[1px] flex items-center border-l-2 py-[clamp(4px,1svh,10px)] pl-5 text-left transition-all duration-300 ${
                    active
                      ? "border-[#d98ab4] text-white"
                      : "border-transparent text-white/45 hover:border-[#d98ab4]/40 hover:text-white/85"
                  }`}
                >
                  <span
                    className={`text-base tracking-wide transition-transform duration-300 ${
                      active ? "translate-x-1 font-medium" : "group-hover:translate-x-0.5"
                    }`}
                  >
                    {day}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Realms Selector (Events Blue-Purple accent) */}
        <div>
          <p className="mb-[clamp(8px,1.5svh,14px)] flex items-center gap-2 text-xs uppercase tracking-[0.26em] text-[#a5b4fc]/90">
            <span className="h-1.5 w-1.5 rounded-full bg-[#818cf8] shadow-[0_0_8px_#818cf8]" />
            <span>Realm</span>
          </p>
          <div className="flex flex-col border-l border-[#818cf8]/25">
            {REALMS.map(({ label, value }) => {
              const active = selectedRealm === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setSelectedRealm(value);
                    setOrbitIndex(1);
                  }}
                  className={`group relative -ml-[1px] flex items-center gap-3 border-l-2 py-[clamp(3px,0.85svh,8px)] pl-5 text-left text-[15px] tracking-wider transition-all duration-300 ${
                    active
                      ? "border-[#818cf8] text-white"
                      : "border-transparent text-white/45 hover:border-[#818cf8]/40 hover:text-white/85"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-all ${
                      active
                        ? "scale-125 bg-[#a5b4fc] shadow-[0_0_10px_#818cf8]"
                        : "bg-transparent group-hover:bg-[#a5b4fc]/45"
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </section>
  );
}
