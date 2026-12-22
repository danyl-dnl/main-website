"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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

const PLANET_SIZE = 380;
const PLANET_RADIUS = PLANET_SIZE / 2; // 190
const PLANET_CX = 60; // planet peeks cleanly from left edge (-130px to +250px)
const ORBIT_GAP = 80; // clear gap between planet outer edge and orbital ring
const ORBIT_RADIUS = PLANET_RADIUS + ORBIT_GAP; // 270
const ORBIT_STEP_RAD = 0.44; // ~25 deg per item along the orbital arc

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
      setOrbitCenterY(sRect.height * 0.56);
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

  // Compute orbital nodes & star angle along the outer circle
  const orbitalNodes = filteredItems
    .map((item, idx) => {
      const delta = idx - safeOrbitIndex;
      if (Math.abs(delta) > 2) return null;
      const angle = delta * ORBIT_STEP_RAD;
      const dotX = PLANET_CX + ORBIT_RADIUS * Math.cos(angle);
      const dotY = orbitCenterY + ORBIT_RADIUS * Math.sin(angle);
      const lineLen = 36;
      const opacity = delta === 0 ? 1 : Math.abs(delta) === 1 ? 0.85 : 0.25;
      return { item, idx, delta, dotX, dotY, lineLen, opacity };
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
      className="relative z-10 flex min-h-[100svh] snap-start flex-col justify-start overflow-hidden overscroll-contain px-4 pb-10 pt-24 sm:h-[100svh] sm:px-8 sm:pb-6 sm:pt-28"
      style={{
        background: "#000000",
        fontFamily: "var(--font-josefin-sans), sans-serif",
      }}
    >
      {/* Top Filter / Multiverse Controls Bar */}
      <div className="relative z-40 mx-auto flex w-full max-w-6xl shrink-0 flex-wrap items-center justify-between gap-3 sm:gap-4">
        {/* Left: REALM & TIMELINES */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          {/* REALM (replaces TUNING) */}
          <div ref={realmRef} className="relative flex items-center gap-2.5">
            <span className="text-[11px] uppercase tracking-[0.18em] text-white/55">
              REALM:
            </span>
            <button
              type="button"
              onClick={() => setRealmOpen((open) => !open)}
              aria-expanded={realmOpen}
              aria-haspopup="listbox"
              className="inline-flex h-8 items-center gap-3 rounded-full border px-3.5 text-xs text-white/90 transition hover:border-[#dc8cb8]/55"
              style={{
                background: "rgba(19, 10, 20, 0.9)",
                borderColor: realmOpen
                  ? "rgba(220, 140, 184, 0.6)"
                  : "rgba(220, 140, 184, 0.24)",
              }}
            >
              <span>{activeRealmLabel}</span>
              <svg
                className={`h-3.5 w-3.5 text-[#d98ab4] transition-transform ${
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
                className="absolute left-12 top-10 z-50 w-40 overflow-hidden rounded-2xl border p-1.5 backdrop-blur-xl"
                style={{
                  background: "rgba(14, 7, 16, 0.97)",
                  borderColor: "rgba(220, 140, 184, 0.26)",
                  boxShadow: "0 18px 42px rgba(0, 0, 0, 0.72)",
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
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs tracking-wider transition ${
                          active
                            ? "bg-[#a24476]/25 text-white"
                            : "text-white/75 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <span>{label}</span>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#d98ab4]" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <span className="hidden h-4 w-px bg-white/15 sm:inline-block" aria-hidden="true" />

          {/* TIMELINES (replaces CHANNELS) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] uppercase tracking-[0.18em] text-white/55">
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
                  className="h-8 rounded-full border px-3.5 text-xs tracking-wide transition"
                  style={{
                    background: active
                      ? "radial-gradient(circle at 50% 100%, rgba(162, 68, 118, 0.34), rgba(19, 10, 20, 0.94))"
                      : "rgba(16, 8, 18, 0.8)",
                    borderColor: active
                      ? "rgba(220, 140, 184, 0.62)"
                      : "rgba(220, 140, 184, 0.16)",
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

        {/* Right: Search */}
        <label
          className="flex h-9 w-full items-center gap-2.5 rounded-full border px-3.5 transition focus-within:border-[#dc8cb8]/60 sm:w-64"
          style={{
            background: "rgba(16, 8, 18, 0.86)",
            borderColor: "rgba(220, 140, 184, 0.2)",
          }}
        >
          <svg
            className="h-3.5 w-3.5 shrink-0 text-white/55"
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
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setOrbitIndex(0);
            }}
            placeholder="Search schedule..."
            aria-label="Search schedule"
            className="w-full bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none sm:text-sm"
          />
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
        {orbitalNodes.map(({ item, dotX, dotY, lineLen, opacity }) => (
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
              stroke="rgba(217, 138, 180, 0.72)"
              strokeWidth="1.15"
            />
            <circle
              cx={dotX}
              cy={dotY}
              r="4.5"
              fill="#ffd9ee"
              filter="url(#sched-node-glow)"
            />
          </g>
        ))}
      </svg>

      {/* Desktop Dark Glowing Rose-Pink Planet Sphere (pinned to left edge of page) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute z-10 hidden items-center justify-center rounded-full border pl-28 text-center lg:flex"
        style={{
          left: `${PLANET_CX - PLANET_RADIUS}px`,
          top: `${orbitCenterY}px`,
          width: `${PLANET_SIZE}px`,
          height: `${PLANET_SIZE}px`,
          transform: "translateY(-50%)",
          borderColor: "rgba(220, 140, 184, 0.55)",
          background:
            "radial-gradient(circle at 78% 22%, rgba(217, 138, 180, 0.34), rgba(140, 48, 98, 0.16) 36%, transparent 66%), radial-gradient(circle at 65% 86%, rgba(162, 68, 118, 0.30), rgba(90, 32, 74, 0.14) 40%, transparent 68%), radial-gradient(circle at 38% 50%, rgba(5, 2, 8, 0.99) 0%, rgba(10, 4, 14, 0.97) 58%, rgba(44, 14, 38, 0.92) 92%, rgba(162, 68, 118, 0.55) 100%)",
          boxShadow:
            "0 0 56px rgba(162, 68, 118, 0.24), inset -18px 0 42px rgba(217, 138, 180, 0.24), inset -4px 4px 16px rgba(255, 200, 228, 0.20), inset 36px 0 64px rgba(0, 0, 0, 0.95)",
        }}
      >
        <div className="relative z-10 pr-6">
          <p className="text-xl italic text-[#d98ab4]">
            {selectedTimeline === "All" ? "All Days" : selectedTimeline}
          </p>
          <h2
            className="mt-0.5 text-[46px] font-medium leading-tight tracking-tight text-white"
            style={{ fontFamily: "var(--font-bodoni-moda), serif" }}
          >
            Schedule
          </h2>
        </div>
      </div>

      {/* Desktop Orbital Event Cards positioned right along the outer circle arc */}
      {filteredItems.length > 0 ? (
        <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block">
          {orbitalNodes.map(({ item, idx, delta, dotX, dotY, lineLen }) => {
            const abs = Math.abs(delta);
            const rowLeft = dotX + lineLen + 14;
            const opacity = delta === 0 ? 1 : abs === 1 ? 0.92 : 0.22;
            const scale = delta === 0 ? 1 : abs === 1 ? 0.95 : 0.86;
            return (
              <div
                key={item.id}
                onClick={() => setOrbitIndex(idx)}
                className="pointer-events-auto group absolute right-8 flex cursor-pointer items-center gap-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  left: `${rowLeft}px`,
                  top: `${dotY}px`,
                  transform: `translateY(-50%) scale(${scale})`,
                  transformOrigin: "left center",
                  opacity,
                }}
              >
                {/* Time Column */}
                <div className="flex w-28 shrink-0 flex-col items-end gap-0.5">
                  <span className="text-[22px] font-medium italic tracking-wide text-[#d98ab4]">
                    {item.startTime}
                  </span>
                  <span className="text-[11px] text-white/55">{item.endTime}</span>
                </div>

                {/* Skewed Parallelogram Card (Competitions Rose-Pink Format) */}
                <div className="relative max-w-3xl flex-1 px-3">
                  <div
                    className="relative flex items-center justify-between rounded-2xl border px-8 py-5 transition-all duration-300 group-hover:brightness-110"
                    style={{
                      transform: "skewX(-14deg)",
                      background:
                        "radial-gradient(ellipse 90% 42% at 50% 96%, rgba(162, 68, 118, 0.36), transparent 72%), linear-gradient(180deg, rgba(19, 10, 20, 0.96) 0%, rgba(10, 5, 12, 0.98) 65%, rgba(28, 10, 22, 0.98) 100%)",
                      borderColor:
                        delta === 0
                          ? "rgba(220, 140, 184, 0.56)"
                          : "rgba(220, 140, 184, 0.34)",
                      boxShadow:
                        "0 18px 46px rgba(0, 0, 0, 0.72), 0 0 26px rgba(198, 108, 158, 0.14), inset 0 1px 0 rgba(255, 220, 238, 0.12)",
                    }}
                  >
                    <div
                      className="flex w-full items-center justify-between gap-4"
                      style={{ transform: "skewX(14deg)" }}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-[0.2em] text-[#d98ab4]/90">
                          {item.realm} <span className="mx-1.5 text-white/30">|</span>{" "}
                          {item.type}
                        </p>
                        <h3 className="mt-1 truncate text-xl font-medium uppercase tracking-[0.12em] text-white">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 text-sm tracking-wider text-white/85">
                        <svg
                          className="h-4 w-4 text-[#cc78a6]"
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

          {/* Subtle Desktop Orbit Up / Down Controls */}
          {filteredItems.length > 1 && (
            <div className="pointer-events-auto absolute bottom-6 right-10 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setOrbitIndex((prev) => Math.max(0, prev - 1))}
                disabled={safeOrbitIndex <= 0}
                aria-label="Rotate orbit up"
                className="flex h-8 w-8 items-center justify-center rounded-full border text-white/80 transition hover:border-[#d98ab4]/65 disabled:opacity-30"
                style={{
                  background: "rgba(19, 10, 20, 0.88)",
                  borderColor: "rgba(220, 140, 184, 0.28)",
                }}
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m18 15-6-6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <span className="text-[11px] tracking-widest text-white/55">
                {safeOrbitIndex + 1} / {filteredItems.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setOrbitIndex((prev) => Math.min(filteredItems.length - 1, prev + 1))
                }
                disabled={safeOrbitIndex >= filteredItems.length - 1}
                aria-label="Rotate orbit down"
                className="flex h-8 w-8 items-center justify-center rounded-full border text-white/80 transition hover:border-[#d98ab4]/65 disabled:opacity-30"
                style={{
                  background: "rgba(19, 10, 20, 0.88)",
                  borderColor: "rgba(220, 140, 184, 0.28)",
                }}
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="relative z-20 hidden flex-1 items-center justify-center lg:flex lg:pl-[360px]">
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

      {/* Mobile Content: Planet Header + Scrollable Cards (hidden on lg+) */}
      <div className="relative z-20 mx-auto mt-6 flex min-h-0 w-full max-w-[1440px] flex-1 flex-col items-center justify-center gap-6 lg:hidden">
        {/* Mobile Header (Dark glowing rose-pink planet badge + Schedule title) */}
        <div className="flex w-full items-center gap-4">
          <div
            className="relative h-14 w-14 shrink-0 rounded-full border"
            style={{
              borderColor: "rgba(220, 140, 184, 0.55)",
              background:
                "radial-gradient(circle at 75% 25%, rgba(217, 138, 180, 0.40), transparent 58%), radial-gradient(circle at 38% 55%, rgba(5, 2, 8, 0.99) 0%, rgba(18, 6, 20, 0.96) 66%, rgba(162, 68, 118, 0.52) 100%)",
              boxShadow:
                "0 0 22px rgba(162, 68, 118, 0.30), inset -5px 2px 10px rgba(217, 138, 180, 0.28)",
            }}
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
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="group relative flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5"
                >
                  <div className="flex shrink-0 items-baseline gap-2.5 sm:w-28 sm:flex-col sm:items-end sm:gap-0.5">
                    <span className="text-xl font-medium italic tracking-wide text-[#d98ab4] sm:text-[22px]">
                      {item.startTime}
                    </span>
                    <span className="text-[11px] text-white/55">
                      {item.endTime}
                    </span>
                  </div>

                  {/* Skewed Parallelogram Card (Competitions Rose-Pink Format) */}
                  <div className="relative flex-1 px-2 sm:px-3">
                    <div
                      className="relative flex items-center justify-between rounded-2xl border px-6 py-4 transition-all duration-300 group-hover:brightness-110 sm:px-8 sm:py-5"
                      style={{
                        transform: "skewX(-14deg)",
                        background:
                          "radial-gradient(ellipse 90% 42% at 50% 96%, rgba(162, 68, 118, 0.36), transparent 72%), linear-gradient(180deg, rgba(19, 10, 20, 0.96) 0%, rgba(10, 5, 12, 0.98) 65%, rgba(28, 10, 22, 0.98) 100%)",
                        borderColor: "rgba(220, 140, 184, 0.44)",
                        boxShadow:
                          "0 18px 46px rgba(0, 0, 0, 0.72), 0 0 26px rgba(198, 108, 158, 0.14), inset 0 1px 0 rgba(255, 220, 238, 0.12)",
                      }}
                    >
                      {/* Un-skewed inner text */}
                      <div
                        className="flex w-full items-center justify-between gap-4"
                        style={{ transform: "skewX(14deg)" }}
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-[0.2em] text-[#d98ab4]/90 sm:text-[11px]">
                            {item.realm} <span className="mx-1.5 text-white/30">|</span>{" "}
                            {item.type}
                          </p>
                          <h3 className="mt-1 truncate text-base font-medium uppercase tracking-[0.12em] text-white sm:text-xl">
                            {item.title}
                          </h3>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 text-xs tracking-wider text-white/85 sm:text-sm">
                          <svg
                            className="h-3.5 w-3.5 text-[#cc78a6] sm:h-4 sm:w-4"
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
              ))}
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
