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

export default function Schedule() {
  const [selectedTimeline, setSelectedTimeline] = useState<"All" | ScheduleDay>("Day 1");
  const [selectedRealm, setSelectedRealm] = useState<"ALL" | ScheduleRealm>("ALL");
  const [realmOpen, setRealmOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const realmRef = useRef<HTMLDivElement>(null);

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

  const activeRealmLabel =
    REALMS.find((r) => r.value === selectedRealm)?.label ?? "All";

  return (
    <section
      id="schedule"
      aria-label="Schedule"
      tabIndex={-1}
      className="relative z-10 flex min-h-[100svh] snap-start flex-col justify-start overflow-hidden px-4 pb-10 pt-24 sm:h-[100svh] sm:px-8 sm:pb-6 sm:pt-28"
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
                  onClick={() => setSelectedTimeline(day)}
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
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search schedule..."
            aria-label="Search schedule"
            className="w-full bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none sm:text-sm"
          />
        </label>
      </div>

      {/* Main Content: Left Planet Orbit + Right Timeline Cards */}
      <div className="relative mx-auto mt-6 flex min-h-0 w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 lg:mt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-0">
        {/* Mobile Header (Planet badge + Schedule title) */}
        <div className="flex w-full items-center gap-4 lg:hidden">
          <div
            className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border"
            style={{
              borderColor: "rgba(220, 140, 184, 0.42)",
              background:
                "radial-gradient(circle at 35% 30%, rgba(217, 138, 180, 0.34), rgba(162, 68, 118, 0.25) 48%, rgba(16, 8, 18, 0.96) 100%)",
              boxShadow: "0 0 28px rgba(162, 68, 118, 0.35)",
            }}
          >
            <svg viewBox="0 0 64 64" className="h-full w-full opacity-75" fill="none" aria-hidden="true">
              <path d="M-4 38 C 14 20, 34 48, 68 24" stroke="#d98ab4" strokeOpacity="0.6" strokeWidth="1.5" />
              <path d="M-4 48 C 18 32, 42 54, 68 36" stroke="#cc78a6" strokeOpacity="0.4" strokeWidth="1.2" />
            </svg>
          </div>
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

        {/* Desktop Left Glowing Planet Sphere & Orbital Ring */}
        <div
          aria-hidden="true"
          className="relative hidden h-[460px] w-[280px] shrink-0 items-center lg:flex"
        >
          {/* Outer faint orbital arc */}
          <svg
            viewBox="0 0 380 480"
            fill="none"
            className="pointer-events-none absolute -left-28 top-1/2 h-[480px] w-[380px] -translate-y-1/2 overflow-visible"
          >
            <circle
              cx="110"
              cy="240"
              r="228"
              stroke="url(#sched-orbit-stroke)"
              strokeWidth="1.15"
            />
            <defs>
              <linearGradient id="sched-orbit-stroke" x1="110" y1="12" x2="338" y2="240" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#d98ab4" stopOpacity="0.08" />
                <stop offset="45%" stopColor="#d98ab4" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#a24476" stopOpacity="0.16" />
              </linearGradient>
            </defs>
            {/* 4-point star on upper orbit */}
            <path
              d="M225 32 C226.4 40 229 42.6 237 44 C229 45.4 226.4 48 225 56 C223.6 48 221 45.4 213 44 C221 42.6 223.6 40 225 32 Z"
              fill="#ffd9ee"
            />
          </svg>

          {/* Rose-Pink Planet Sphere peeking from the left */}
          <div
            className="relative -left-28 flex h-[310px] w-[310px] flex-col items-center justify-center overflow-hidden rounded-full border pl-20 text-center"
            style={{
              borderColor: "rgba(220, 140, 184, 0.36)",
              background:
                "radial-gradient(circle at 68% 35%, rgba(217, 138, 180, 0.24), rgba(162, 68, 118, 0.16) 42%, rgba(18, 8, 20, 0.96) 76%)",
              boxShadow:
                "0 0 60px rgba(162, 68, 118, 0.28), inset -12px -10px 40px rgba(198, 108, 158, 0.16)",
            }}
          >
            {/* Subtle wispy energy lines across sphere */}
            <svg
              viewBox="0 0 310 310"
              fill="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
            >
              <path
                d="M-10 110 C 70 40, 175 145, 320 68"
                stroke="#d98ab4"
                strokeOpacity="0.34"
                strokeWidth="1.6"
              />
              <path
                d="M-10 220 C 90 155, 195 275, 320 185"
                stroke="#cc78a6"
                strokeOpacity="0.42"
                strokeWidth="1.5"
              />
              <path
                d="M15 265 C 125 220, 210 295, 320 235"
                stroke="#a24476"
                strokeOpacity="0.32"
                strokeWidth="1.2"
              />
            </svg>

            <div className="relative z-10 pr-2">
              <p className="text-xl italic text-[#d98ab4]">
                {selectedTimeline === "All" ? "All Days" : selectedTimeline}
              </p>
              <h2
                className="mt-0.5 text-[42px] font-medium leading-tight tracking-tight text-white"
                style={{ fontFamily: "var(--font-bodoni-moda), serif" }}
              >
                Schedule
              </h2>
              <div className="mx-auto mt-3 h-[2px] w-10 rounded-full bg-[#d98ab4]/75" />
            </div>
          </div>
        </div>

        {/* Right: Timeline Rows + Skewed Cards */}
        <div className="relative min-h-0 w-full flex-1 overflow-y-auto pr-1 lg:max-h-[68svh]">
          {filteredItems.length > 0 ? (
            <div className="flex flex-col gap-5 py-2 sm:gap-6">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="group relative flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5"
                >
                  {/* Orbital Node Dot + Horizontal Connector Line (Desktop) */}
                  <div className="hidden w-16 shrink-0 items-center lg:flex">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#ffd9ee] shadow-[0_0_12px_rgba(217,138,180,0.95)]" />
                    <span className="h-[1px] flex-1 bg-gradient-to-r from-[#d98ab4]/85 to-transparent" />
                  </div>

                  {/* Time Column */}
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
