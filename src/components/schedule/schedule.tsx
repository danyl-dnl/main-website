"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import scheduleSphere from "@/app/assets/sphere/schedule.webp";
import {
  SCHEDULE_DATA,
  type ScheduleDay,
  type ScheduleRealm,
} from "@/data/schedule";

const TIMELINES: Array<"All" | ScheduleDay> = ["All", "Day 1", "Day 2", "Day 3"];

const REALMS: Array<{ label: string; value: "ALL" | ScheduleRealm }> = [
  { label: "All", value: "ALL" },
  { label: "CS Tech", value: "CS TECH" },
  { label: "Gen Tech", value: "GEN TECH" },
  { label: "Non Tech", value: "NON TECH" },
  { label: "Workshop", value: "WORKSHOP" },
  { label: "Talk", value: "TALK" },
];

const PLANET_SIZE = 500;
const PLANET_RADIUS = PLANET_SIZE / 2; // 250
const PLANET_CX = 45; // sphere peeks boldly from left edge (-205px to +295px)
const ORBIT_GAP = 65; // clear gap between sphere outer edge and orbital ring
const ORBIT_RADIUS = PLANET_RADIUS + ORBIT_GAP; // 315
const ORBIT_STEP_RAD = 0.56; // ~32 deg spacing so 3 taller cards sit cleanly on arc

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
  const [selectedRealm, setSelectedRealm] = useState<"ALL" | ScheduleRealm>("ALL");
  const [realmOpen, setRealmOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [orbitIndex, setOrbitIndex] = useState(1);
  const [orbitCenterY, setOrbitCenterY] = useState(380);
  const [sectionSize, setSectionSize] = useState({ width: 1440, height: 760 });
  const realmRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const lastWheelRef = useRef(0);
  const orbitStateRef = useRef({ index: 0, count: 0 });

  useEffect(() => {
    if (!realmOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (realmRef.current && !realmRef.current.contains(event.target as Node)) {
        setRealmOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setRealmOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [realmOpen]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SCHEDULE_DATA.filter((item) => {
      const matchesTimeline =
        selectedTimeline === "All" || item.day === selectedTimeline;
      const matchesRealm =
        selectedRealm === "ALL" || item.realm === selectedRealm;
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

  const activeRealmLabel =
    REALMS.find((r) => r.value === selectedRealm)?.label ?? "All";

  useEffect(() => {
    const updateSize = () => {
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;
      const sRect = sectionEl.getBoundingClientRect();
      setSectionSize({ width: sRect.width, height: sRect.height });
      setOrbitCenterY(sRect.width >= 1024 ? sRect.height * 0.54 : sRect.height * 0.56);
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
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
      if (window.innerWidth < 1024) return;
      const { index, count } = orbitStateRef.current;
      if (count <= 1 || Math.abs(event.deltaY) < 4) return;

      const now = performance.now();
      const goingDown = event.deltaY > 0;
      const canStepDown = goingDown && index < count - 1;
      const canStepUp = !goingDown && index > 0;

      // Also absorb brief trackpad inertia right after stepping so it doesn't leak to page scroll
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

  // Compute up to 3 orbital nodes & star angle along the outer circle
  const orbitalNodes = filteredItems
    .map((item, idx) => {
      const delta = idx - safeOrbitIndex;
      if (Math.abs(delta) > 1) return null;
      const angle = delta * ORBIT_STEP_RAD;
      const dotX = PLANET_CX + ORBIT_RADIUS * Math.cos(angle);
      const dotY = orbitCenterY + ORBIT_RADIUS * Math.sin(angle);
      const lineLen = 36;
      const opacity = delta === 0 ? 1 : 0.88;
      const theme = getScheduleTheme(idx % 2 === 1, delta === 0);
      return { item, idx, delta, dotX, dotY, lineLen, opacity, theme };
    })
    .filter((node): node is NonNullable<typeof node> => node !== null);

  const starAngle = -1.08 + safeOrbitIndex * 0.14;
  const starX = PLANET_CX + ORBIT_RADIUS * Math.cos(starAngle);
  const starY = orbitCenterY + ORBIT_RADIUS * Math.sin(starAngle);

  return (
    <section
      ref={sectionRef}
      id="schedule"
      aria-label="Schedule"
      tabIndex={-1}
      className="relative z-10 flex min-h-[100svh] snap-start flex-col justify-start overflow-hidden overscroll-contain px-4 pb-10 pt-28 sm:h-[100svh] sm:px-8 sm:pb-6 lg:pt-24"
      style={{
        background: "#000000",
        fontFamily: "var(--font-josefin-sans), sans-serif",
      }}
    >
      {/* Mobile / Tablet Top Filter Bar (Desktop uses right-side panel) */}
      <div className="relative z-40 mx-auto flex w-full max-w-6xl shrink-0 flex-wrap items-center justify-between gap-3.5 sm:gap-4 lg:hidden">
        {/* Left: REALM (Events Blue-Purple) & TIMELINES (Competitions Pink) */}
        <div className="flex flex-wrap items-center gap-3.5 sm:gap-5">
          {/* REALM */}
          <div ref={realmRef} className="relative flex items-center gap-3">
            <span className="text-xs uppercase tracking-[0.18em] text-[#a5b4fc]/80 sm:text-[13px]">
              REALM:
            </span>
            <button
              type="button"
              onClick={() => setRealmOpen((open) => !open)}
              aria-expanded={realmOpen}
              aria-haspopup="listbox"
              className="inline-flex h-11 items-center gap-3 rounded-full border px-5 text-[15px] text-white/90 transition hover:border-[#818cf8]/60 sm:px-5"
              style={{
                background:
                  "linear-gradient(135deg, rgba(20, 12, 34, 0.92), rgba(14, 10, 26, 0.94))",
                borderColor: realmOpen
                  ? "rgba(129, 140, 248, 0.65)"
                  : "rgba(129, 140, 248, 0.34)",
                boxShadow: realmOpen
                  ? "0 0 18px rgba(129, 140, 248, 0.24)"
                  : undefined,
              }}
            >
              <span>{activeRealmLabel}</span>
              <svg
                className={`h-4 w-4 text-[#a5b4fc] transition-transform ${
                  realmOpen ? "rotate-180" : ""
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {realmOpen && (
              <ul
                role="listbox"
                aria-label="Filter by realm"
                className="absolute left-14 top-13 z-50 w-48 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-xl"
                style={{
                  background: "rgba(12, 9, 22, 0.97)",
                  borderColor: "rgba(129, 140, 248, 0.32)",
                  boxShadow:
                    "0 18px 42px rgba(0, 0, 0, 0.72), 0 0 24px rgba(129, 140, 248, 0.14)",
                }}
              >
                {REALMS.map(({ label, value }) => {
                  const active = selectedRealm === value;
                  return (
                    <li key={value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setSelectedRealm(value);
                          setOrbitIndex(1);
                          setRealmOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm tracking-wider transition ${
                          active
                            ? "bg-[#6366f1]/25 text-white"
                            : "text-white/75 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <span>{label}</span>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#a5b4fc] shadow-[0_0_8px_#818cf8]" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <span
            className="hidden h-5 w-px bg-gradient-to-b from-[#d98ab4]/45 to-[#818cf8]/45 sm:inline-block"
            aria-hidden="true"
          />

          {/* TIMELINES */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-xs uppercase tracking-[0.18em] text-[#d98ab4]/80 sm:text-[13px]">
              TIMELINES:
            </span>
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
                  className="h-11 rounded-full border px-5 text-[15px] tracking-wide transition"
                  style={{
                    background: active
                      ? "radial-gradient(circle at 50% 100%, rgba(162, 68, 118, 0.36), rgba(19, 10, 20, 0.94))"
                      : "rgba(16, 8, 18, 0.8)",
                    borderColor: active
                      ? "rgba(220, 140, 184, 0.62)"
                      : "rgba(220, 140, 184, 0.18)",
                    color: active ? "#ffffff" : "rgba(255, 255, 255, 0.72)",
                    boxShadow: active
                      ? "0 0 18px rgba(198, 108, 158, 0.24)"
                      : undefined,
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Search with pink-blue glow */}
        <label
          className="flex h-11 w-full items-center gap-3 rounded-full border px-5 transition focus-within:border-[#a5b4fc]/60 sm:h-12 sm:w-80"
          style={{
            background:
              "linear-gradient(135deg, rgba(24, 10, 22, 0.9), rgba(14, 10, 24, 0.9))",
            borderColor: "rgba(182, 134, 218, 0.3)",
            boxShadow: "0 0 20px rgba(129, 140, 248, 0.08)",
          }}
        >
          <svg
            className="h-[18px] w-[18px] shrink-0 text-[#c99cd8]/75"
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
            className="w-full bg-transparent text-base text-white placeholder:text-white/45 focus:outline-none"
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

      {/* Desktop Outer Orbital Circle + Dynamic Node Dots & Connector Lines */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 hidden h-full w-full lg:block"
        viewBox={`0 0 ${sectionSize.width} ${sectionSize.height}`}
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

        {/* Outer Orbital Circle leaving clear gap after planet */}
        <circle
          cx={PLANET_CX}
          cy={orbitCenterY}
          r={ORBIT_RADIUS}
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
              r="5"
              fill={theme.dotFill}
              filter="url(#sched-node-glow)"
            />
          </g>
        ))}
      </svg>

      {/* Desktop Schedule Sphere Asset (pinned to left edge of page) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute z-10 hidden items-center justify-center pl-[220px] pr-8 text-center lg:flex"
        style={{
          left: `${PLANET_CX - PLANET_RADIUS}px`,
          top: `${orbitCenterY}px`,
          width: `${PLANET_SIZE}px`,
          height: `${PLANET_SIZE}px`,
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
          <p className="text-xl italic text-[#d98ab4]">
            {selectedTimeline === "All" ? "All Days" : selectedTimeline}
          </p>
          <h2
            className="mt-0.5 text-[52px] font-medium leading-tight tracking-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.8)]"
            style={{ fontFamily: "var(--font-bodoni-moda), serif" }}
          >
            Schedule
          </h2>
        </div>
      </div>

      {/* Desktop Orbital Event Cards positioned right along the outer circle arc (3 visible at a time) */}
      {filteredItems.length > 0 ? (
        <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block">
          {orbitalNodes.map(
            ({ item, idx, delta, dotX, dotY, lineLen, opacity, theme }) => {
              const rowLeft = dotX + lineLen + 16;
              const scale = delta === 0 ? 1 : 0.94;
              return (
                <div
                  key={item.id}
                  onClick={() => setOrbitIndex(idx)}
                  className="pointer-events-auto group absolute right-[320px] flex cursor-pointer items-center gap-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] xl:right-[395px]"
                  style={{
                    left: `${rowLeft}px`,
                    top: `${dotY}px`,
                    transform: `translateY(-50%) scale(${scale})`,
                    transformOrigin: "left center",
                    opacity,
                  }}
                >
                  {/* Time Column */}
                  <div className="flex w-28 shrink-0 flex-col items-end gap-1">
                    <span
                      className="text-2xl font-medium italic tracking-wide xl:text-[26px]"
                      style={{ color: theme.timeColor }}
                    >
                      {item.startTime}
                    </span>
                    <span className="text-xs text-white/55">{item.endTime}</span>
                  </div>

                  {/* Enlarged Skewed Parallelogram Card (Pink for 1st/3rd, Events Blue-Purple for 2nd) */}
                  <div className="relative max-w-[700px] flex-1 px-2">
                    <div
                      className="relative flex min-h-[116px] items-center justify-between rounded-2xl border px-9 py-7 transition-all duration-300 group-hover:brightness-110 xl:min-h-[130px] xl:px-11 xl:py-8"
                      style={{
                        transform: "skewX(-14deg)",
                        background: theme.background,
                        borderColor: theme.borderColor,
                        boxShadow: theme.boxShadow,
                      }}
                    >
                      <div
                        className="flex w-full items-center justify-between gap-5"
                        style={{ transform: "skewX(14deg)" }}
                      >
                        <div className="min-w-0">
                          <p
                            className="text-xs uppercase tracking-[0.22em]"
                            style={{ color: theme.realmColor }}
                          >
                            {item.realm}{" "}
                            <span className="mx-1.5 text-white/30">|</span>{" "}
                            {item.type}
                          </p>
                          <h3 className="mt-1.5 truncate text-xl font-medium uppercase tracking-[0.12em] text-white xl:text-2xl">
                            {item.title}
                          </h3>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 text-sm tracking-wider text-white/85 xl:text-base">
                          <svg
                            className="h-4 w-4 xl:h-[18px] xl:w-[18px]"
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
                          <span>{item.venue}</span>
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
        <div className="relative z-20 hidden flex-1 items-center justify-center lg:flex lg:pl-[340px] lg:pr-[340px]">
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

      {/* Desktop Frameless Editorial Right-Side Controls */}
      <aside
        aria-label="Schedule filters"
        className="absolute right-14 z-30 hidden w-[248px] -translate-y-1/2 flex-col gap-9 lg:flex xl:right-24 xl:w-[276px]"
        style={{ top: `${orbitCenterY}px` }}
      >
        {/* Underline search with pink-to-blue dual accent */}
        <label className="group relative flex items-center gap-3 pb-3">
          <svg
            className="h-[18px] w-[18px] shrink-0 text-[#c99cd8]/70 transition-colors group-focus-within:text-[#a5b4fc]"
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
            className="w-full bg-transparent text-base text-white placeholder:text-white/40 focus:outline-none"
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
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-[#d98ab4]/45 via-[#a5b4fc]/35 to-[#818cf8]/45 transition-all duration-300 group-focus-within:from-[#d98ab4] group-focus-within:via-[#a5b4fc] group-focus-within:to-[#818cf8] group-focus-within:shadow-[0_0_12px_rgba(165,180,252,0.45)]"
          />
        </label>

        {/* Vertical Timeline Index (Competitions Pink accent) */}
        <div>
          <p className="mb-3.5 flex items-center gap-2 text-xs uppercase tracking-[0.26em] text-[#d98ab4]/85">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d98ab4] shadow-[0_0_8px_#d98ab4]" />
            <span>Timelines</span>
          </p>
          <div className="flex flex-col border-l border-[#d98ab4]/20">
            {TIMELINES.map((day, i) => {
              const active = selectedTimeline === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    setSelectedTimeline(day);
                    setOrbitIndex(1);
                  }}
                  className={`group relative -ml-[1px] flex items-center justify-between border-l-2 py-2.5 pl-5 text-left transition-all duration-300 ${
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
                  <span
                    className={`text-xs tabular-nums transition-colors ${
                      active ? "text-[#d98ab4]" : "text-white/25"
                    }`}
                  >
                    0{i + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Realms Selector (Events Blue-Purple accent) */}
        <div>
          <p className="mb-3.5 flex items-center gap-2 text-xs uppercase tracking-[0.26em] text-[#a5b4fc]/90">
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
                  className={`group relative -ml-[1px] flex items-center gap-3 border-l-2 py-2 pl-5 text-left text-[15px] tracking-wider transition-all duration-300 ${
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

      {/* Mobile Content: Planet Header + Scrollable Cards (hidden on lg+) */}
      <div className="relative z-20 mx-auto mt-6 flex min-h-0 w-full max-w-[1440px] flex-1 flex-col items-center justify-center gap-6 lg:hidden">
        {/* Mobile Header (Schedule Sphere asset + Schedule title) */}
        <div className="flex w-full items-center gap-4">
          <Image
            src={scheduleSphere}
            alt=""
            draggable={false}
            className="h-20 w-20 shrink-0 select-none object-contain"
          />
          <div>
            <p className="text-sm italic text-[#d98ab4]">
              {selectedTimeline === "All" ? "All Timelines" : selectedTimeline}
            </p>
            <h2
              className="text-3xl font-medium tracking-tight text-white"
              style={{ fontFamily: "var(--font-bodoni-moda), serif" }}
            >
              Schedule
            </h2>
          </div>
        </div>

        {/* Mobile Cards List */}
        <div className="relative min-h-0 w-full flex-1 overflow-y-auto pr-1">
          {filteredItems.length > 0 ? (
            <div className="flex flex-col gap-5 py-2 sm:gap-6">
              {filteredItems.map((item, idx) => {
                const theme = getScheduleTheme(idx % 2 === 1, true);
                return (
                  <div
                    key={item.id}
                    className="group relative flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5"
                  >
                    <div className="flex shrink-0 items-baseline gap-2.5 sm:w-28 sm:flex-col sm:items-end sm:gap-0.5">
                      <span
                        className="text-xl font-medium italic tracking-wide sm:text-2xl"
                        style={{ color: theme.timeColor }}
                      >
                        {item.startTime}
                      </span>
                      <span className="text-[11px] text-white/55 sm:text-xs">
                        {item.endTime}
                      </span>
                    </div>

                    {/* Enlarged Skewed Parallelogram Card (Pink / Events Blue-Purple alternating) */}
                    <div className="relative flex-1 px-2 sm:px-3">
                      <div
                        className="relative flex min-h-[100px] items-center justify-between rounded-2xl border px-7 py-6 transition-all duration-300 group-hover:brightness-110 sm:min-h-[114px] sm:px-9 sm:py-7"
                        style={{
                          transform: "skewX(-14deg)",
                          background: theme.background,
                          borderColor: theme.borderColor,
                          boxShadow: theme.boxShadow,
                        }}
                      >
                        {/* Un-skewed inner text */}
                        <div
                          className="flex w-full items-center justify-between gap-4"
                          style={{ transform: "skewX(14deg)" }}
                        >
                          <div className="min-w-0">
                            <p
                              className="text-[11px] uppercase tracking-[0.2em] sm:text-xs"
                              style={{ color: theme.realmColor }}
                            >
                              {item.realm}{" "}
                              <span className="mx-1.5 text-white/30">|</span>{" "}
                              {item.type}
                            </p>
                            <h3 className="mt-1.5 truncate text-lg font-medium uppercase tracking-[0.12em] text-white sm:text-xl">
                              {item.title}
                            </h3>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 text-xs tracking-wider text-white/85 sm:text-sm">
                            <svg
                              className="h-4 w-4"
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
                            <span>{item.venue}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              className="mx-auto mt-8 flex max-w-md flex-col items-center rounded-3xl border px-8 py-10 text-center"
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
                }}
                className="mt-4 rounded-full border border-[#dc8cb8]/50 bg-[#a24476]/25 px-5 py-2 text-xs uppercase tracking-widest text-white transition hover:bg-[#a24476]/40"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
