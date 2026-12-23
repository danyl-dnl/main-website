"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import excel2026Logo from "@/app/assets/logo/excel2026.png";
import type { SectionId } from "@/components/navbar";

interface GalleryMoment {
  id: string;
  title: string;
  realm: string;
  edition: string;
  caption: string;
  accent: "pink" | "blue";
  venue: string;
}

const GALLERY_MOMENTS: GalleryMoment[] = [
  {
    id: "proshow",
    title: "Starlight Synthwave",
    realm: "Pro-Show Horizon",
    edition: "Open Stage • Nightfall",
    caption:
      "Thousands gathered beneath cascading laser rigs and dual-tone prism visuals illuminating the open arena.",
    accent: "pink",
    venue: "Open Stage",
  },
  {
    id: "robo",
    title: "Autonomous Arena",
    realm: "Gen Tech • Robotics",
    edition: "Combat & Line Followers",
    caption:
      "Custom-engineered bots racing precision tracks and battling head-to-head under strobe-lit industrial trusses.",
    accent: "blue",
    venue: "Main Quadrangle",
  },
  {
    id: "holo",
    title: "Holo Expo Atrium",
    realm: "Digital Art & XR",
    edition: "Interactive Installations",
    caption:
      "Projection-mapped monoliths, real-time shaders, and spatial audio installations curated by student creators.",
    accent: "pink",
    venue: "Atrium Gallery",
  },
  {
    id: "hack",
    title: "Codeum Midnight",
    realm: "CS Tech • 24H Build",
    edition: "Deep Space Sprint",
    caption:
      "Late-night prototyping sessions turning ambitious concepts into live hardware and AI software builds by dawn.",
    accent: "blue",
    venue: "Central Lab Cluster",
  },
];

interface ArtistEntry {
  name: string;
  genre: string;
  time: string;
  stage: string;
  tag: string;
  tagline: string;
  accent: "pink" | "blue";
}

const ARTISTS_BY_DAY: Record<"day1" | "day2", ArtistEntry[]> = {
  day1: [
    {
      name: "KAIRO & THE STATIC",
      genre: "IndieSynth • Live Electronic",
      time: "07:30 PM",
      stage: "Open Stage",
      tag: "Day 1 Headliner",
      tagline: "Analog arpeggios, shimmering vocal loops, and neon stage visuals.",
      accent: "pink",
    },
    {
      name: "NEBULA PULSE",
      genre: "Progressive Bass • AV Set",
      time: "09:10 PM",
      stage: "Open Stage",
      tag: "Midnight Frequency",
      tagline: "Spatial bass drops synchronized to 360-degree reactive visuals.",
      accent: "pink",
    },
  ],
  day2: [
    {
      name: "ASTRAL VERA",
      genre: "Alt-Pop • Dreamwave",
      time: "07:30 PM",
      stage: "Open Stage",
      tag: "Day 2 Mainliner",
      tagline: "High-energy live vocals backed by ethereal atmospheric guitars.",
      accent: "blue",
    },
    {
      name: "CHRONO XENO",
      genre: "Cyberpunk Techno • Laser Show",
      time: "09:15 PM",
      stage: "Open Stage",
      tag: "Closing Orbit",
      tagline: "Relentless kinetic rhythms sealing Day 2 under prism laser beams.",
      accent: "blue",
    },
  ],
};

function SectionHeading({
  initial,
  rest,
  accent,
}: {
  initial: string;
  rest: string;
  accent: "pink" | "blue";
}) {
  const glow =
    accent === "pink"
      ? "0 0 28px rgba(242, 77, 204, 0.40)"
      : "0 0 28px rgba(129, 140, 248, 0.42)";
  const initialColor = accent === "pink" ? "#ffd9ee" : "#e0dcff";

  return (
    <h2
      className="m-0 text-center font-normal tracking-[0.04em] text-white"
      style={{
        fontFamily: "var(--font-bodoni-moda), Georgia, serif",
        fontSize: "clamp(36px, 5.2vw, 60px)",
        textShadow: `0 6px 26px rgba(0, 0, 0, 0.9), ${glow}`,
      }}
    >
      <span
        className="mr-[0.05em] inline-block text-[1.42em] font-normal leading-none"
        style={{
          fontFamily: "var(--font-pinyon-script), cursive",
          color: initialColor,
        }}
      >
        {initial}
      </span>
      {rest}
    </h2>
  );
}

/**
 * Inside the World of EXCEL (first-person VR specs view):
 * Scrollable space journey across About Excel, Gallery, Day 1 & Day 2 Artists, and Footer.
 */
export default function ExcelWorldView({
  onExit,
  onNavigate,
}: {
  onExit: () => void;
  onNavigate: (section: SectionId) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedDay, setSelectedDay] = useState<"day1" | "day2">("day1");
  const [activeMoment, setActiveMoment] = useState<GalleryMoment | null>(null);
  const [scrollDepth, setScrollDepth] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      setScrollDepth(Math.min(1, Math.max(0, el.scrollTop / maxScroll)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const currentArtists = ARTISTS_BY_DAY[selectedDay];

  return (
    <div
      ref={scrollRef}
      className="world-inside-enter fixed inset-0 z-20 h-[100svh] overflow-y-auto overflow-x-hidden scroll-smooth"
      style={{
        background:
          "radial-gradient(ellipse 80% 45% at 50% 0%, rgba(242, 77, 204, 0.08), rgba(99, 102, 241, 0.06) 45%, rgba(0, 0, 0, 0.34) 100%)",
      }}
    >
      {/* Subtle VR Visor Top-Left Return Pill & Sector HUD */}
      <div className="world-return pointer-events-none fixed left-3 top-4 z-40 flex items-center gap-3 sm:left-6 sm:top-6">
        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-black/65 px-4 py-2 text-[11px] font-light uppercase tracking-[0.2em] text-[#ffdeee] backdrop-blur-md transition hover:border-[#f24dcc]/60 hover:bg-black/85 hover:text-white"
        >
          <span aria-hidden="true">&#8635;</span>
          <span>Replay Portal</span>
        </button>
        <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3.5 py-2 text-[10px] font-light uppercase tracking-[0.24em] text-[#a5b4fc]/80 backdrop-blur-md md:inline-flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#f24dcc]" />
          POV: Inside Excel
        </span>
      </div>

      {/* Left-edge Travel Depth Progress Rail (desktop) */}
      <aside
        aria-hidden="true"
        className="pointer-events-none fixed left-6 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-start gap-4 lg:flex"
      >
        <div className="relative h-36 w-px bg-white/12">
          <div
            className="w-full rounded-full bg-gradient-to-b from-[#f24dcc] to-[#818cf8] transition-[height] duration-150"
            style={{ height: `${Math.max(12, Math.round(scrollDepth * 100))}%` }}
          />
        </div>
        <span className="text-[9px] uppercase tracking-[0.28em] text-white/45">
          {Math.round(scrollDepth * 100)}% Deep
        </span>
      </aside>

      {/* Traveling Container */}
      <div className="relative mx-auto flex max-w-[1040px] flex-col gap-20 px-5 pb-12 pt-24 sm:gap-28 sm:px-8 sm:pt-28 lg:pr-24">
        {/* ARRIVAL HORIZON */}
        <header className="flex min-h-[56svh] flex-col items-center justify-center text-center">
          <p
            className="mb-3 text-[10px] font-light uppercase tracking-[0.34em] text-[#ff9cd8]/80 sm:text-xs"
            style={{ fontFamily: "var(--font-josefin-sans), sans-serif" }}
          >
            Spec-Optic Link Active • 08 – 10 Jan 2026
          </p>
          <h1
            className="m-0 bg-clip-text italic text-transparent"
            style={{
              fontFamily: "var(--font-bodoni-moda), Georgia, serif",
              fontSize: "clamp(46px, 8.2vw, 96px)",
              fontWeight: 500,
              lineHeight: 1.05,
              backgroundImage:
                "linear-gradient(155deg, #ffffff 10%, #ffdeee 45%, #f24dcc 78%, #818cf8 100%)",
              filter:
                "drop-shadow(0 8px 30px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 28px rgba(242, 77, 204, 0.3))",
            }}
          >
            Welcome to Excel
          </h1>
          <p className="mt-5 max-w-xl text-sm font-light leading-relaxed text-[#f0e1f5]/75 sm:text-base">
            Step beyond the skyline into a living convergence of code, engineering,
            electronic sound, and cosmic imagination.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#world-about"
              className="rounded-full border border-[#f24dcc]/45 bg-[#f24dcc]/15 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-[#ffdeee] transition hover:bg-[#f24dcc]/25"
            >
              Travel Deeper &darr;
            </a>
            <button
              type="button"
              onClick={() => onNavigate("competitions")}
              className="cursor-pointer rounded-full border border-[#818cf8]/45 bg-[#6366f1]/15 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-[#e0dcff] transition hover:bg-[#6366f1]/28"
            >
              Competitions &rarr;
            </button>
          </div>
        </header>

        {/* 1. ABOUT EXCEL */}
        <section id="world-about" className="scroll-mt-24">
          <SectionHeading initial="A" rest="bout Excel" accent="pink" />
          <p className="mx-auto mt-2 max-w-lg text-center text-xs font-light uppercase tracking-[0.24em] text-[#d98ab4]/75">
            Inspire &bull; Innovate &bull; Engineer
          </p>

          <div
            className="mt-8 grid gap-6 rounded-[28px] border p-6 backdrop-blur-xl sm:p-9 md:grid-cols-[1.2fr_1fr]"
            style={{
              background:
                "radial-gradient(ellipse 85% 60% at 10% 100%, rgba(162, 68, 118, 0.20), transparent 65%), linear-gradient(180deg, rgba(16, 9, 22, 0.86), rgba(7, 4, 12, 0.92))",
              borderColor: "rgba(220, 140, 184, 0.24)",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 222, 238, 0.08)",
            }}
          >
            <div className="flex flex-col justify-between gap-5">
              <div className="space-y-4 text-sm font-light leading-relaxed text-[#f3eaf3]/85 sm:text-[15px]">
                <p>
                  Born in 2001 at Govt. Model Engineering College, Kochi,{" "}
                  <strong className="font-medium text-[#ffdeee]">EXCEL</strong> is
                  South India&apos;s flagship techno-managerial festival—an annual
                  multiverse where engineers, designers, robotics builders, and
                  performers converge.
                </p>
                <p className="text-[#f3eaf3]/70">
                  Across intense coding relays, autonomous arenas, founder keynotes,
                  interactive exhibitions, and electric pro-shows, every corner of
                  the campus transforms into a new frontier to explore.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate("competitions")}
                  className="cursor-pointer rounded-full border border-[#f24dcc]/40 bg-black/50 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-[#ffd9ee] transition hover:border-[#f24dcc] hover:bg-[#f24dcc]/15"
                >
                  Browse Competitions
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("schedule")}
                  className="cursor-pointer rounded-full border border-[#818cf8]/40 bg-black/50 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-[#e0dcff] transition hover:border-[#818cf8] hover:bg-[#6366f1]/15"
                >
                  View Schedule
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:grid-cols-1">
              {[
                { val: "25+", label: "Years of Legacy", color: "#ff9cd8" },
                { val: "40+", label: "Competitions & Realms", color: "#a5b4fc" },
                { val: "15K+", label: "Annual Explorers", color: "#f24dcc" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/45 px-5 py-3.5"
                >
                  <span
                    className="text-2xl font-normal sm:text-3xl"
                    style={{
                      fontFamily: "var(--font-bodoni-moda), Georgia, serif",
                      color: stat.color,
                    }}
                  >
                    {stat.val}
                  </span>
                  <span className="text-right text-[11px] font-light uppercase tracking-[0.18em] text-white/70">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. GALLERY SECTION */}
        <section id="world-gallery" className="scroll-mt-24">
          <SectionHeading initial="G" rest="allery" accent="blue" />
          <p className="mx-auto mt-2 max-w-lg text-center text-xs font-light uppercase tracking-[0.24em] text-[#a5b4fc]/75">
            Frames Captured Across Realms
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {GALLERY_MOMENTS.map((item, idx) => {
              const isPink = item.accent === "pink";
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveMoment(item)}
                  className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] border p-5 text-left transition-all duration-300 hover:-translate-y-1 focus:outline-none sm:p-6"
                  style={{
                    minHeight: "215px",
                    background: isPink
                      ? "radial-gradient(ellipse 90% 60% at 88% 12%, rgba(242, 77, 204, 0.22), transparent 65%), linear-gradient(175deg, rgba(19, 10, 22, 0.90), rgba(7, 4, 12, 0.96))"
                      : "radial-gradient(ellipse 90% 60% at 88% 12%, rgba(99, 102, 241, 0.24), transparent 65%), linear-gradient(175deg, rgba(14, 10, 24, 0.90), rgba(6, 5, 14, 0.96))",
                    borderColor: isPink
                      ? "rgba(220, 140, 184, 0.26)"
                      : "rgba(162, 140, 240, 0.28)",
                    boxShadow: "0 18px 46px rgba(0, 0, 0, 0.65)",
                  }}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 360 120"
                    className="pointer-events-none absolute -right-8 -top-4 h-32 w-60 opacity-45 transition-transform duration-500 group-hover:scale-110"
                    fill="none"
                  >
                    <circle
                      cx="285"
                      cy="38"
                      r={24 + idx * 4}
                      fill={isPink ? "#f24dcc" : "#6366f1"}
                      fillOpacity="0.22"
                    />
                    <ellipse
                      cx="275"
                      cy="42"
                      rx="64"
                      ry="16"
                      transform="rotate(-14 275 42)"
                      stroke={isPink ? "#ff9cd8" : "#a5b4fc"}
                      strokeOpacity="0.45"
                      strokeWidth="1.2"
                    />
                  </svg>

                  <div className="relative z-10 flex items-center justify-between">
                    <span
                      className="text-[10px] font-medium uppercase tracking-[0.22em]"
                      style={{ color: isPink ? "#d98ab4" : "#a5b4fc" }}
                    >
                      {item.realm}
                    </span>
                    <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.16em] text-white/65">
                      {item.venue}
                    </span>
                  </div>

                  <div className="relative z-10 mt-10">
                    <p className="text-[11px] font-light uppercase tracking-[0.2em] text-white/55">
                      {item.edition}
                    </p>
                    <h3
                      className="mt-1 text-2xl font-normal text-white sm:text-[28px]"
                      style={{ fontFamily: "var(--font-bodoni-moda), Georgia, serif" }}
                    >
                      {item.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs font-light leading-relaxed text-white/70 sm:text-sm">
                      {item.caption}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. THE ARTISTS — DAY 1 & DAY 2 */}
        <section id="world-artists" className="scroll-mt-24">
          <SectionHeading initial="T" rest="he Artists" accent="pink" />
          <p className="mx-auto mt-2 max-w-lg text-center text-xs font-light uppercase tracking-[0.24em] text-[#d98ab4]/75">
            Pro-Show &bull; Open Stage Lineup
          </p>

          <div className="mt-6 flex justify-center">
            <div className="inline-flex rounded-full border border-white/15 bg-black/70 p-1.5 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => setSelectedDay("day1")}
                className={`cursor-pointer rounded-full px-6 py-2 text-xs uppercase tracking-[0.22em] transition-all ${
                  selectedDay === "day1"
                    ? "border border-[#f24dcc]/70 bg-gradient-to-r from-[#f24dcc]/30 to-[#a24476]/40 text-white shadow-[0_0_20px_rgba(242,77,204,0.35)]"
                    : "border border-transparent text-white/60 hover:text-white"
                }`}
              >
                Day 1 &bull; 08 Jan
              </button>
              <button
                type="button"
                onClick={() => setSelectedDay("day2")}
                className={`cursor-pointer rounded-full px-6 py-2 text-xs uppercase tracking-[0.22em] transition-all ${
                  selectedDay === "day2"
                    ? "border border-[#818cf8]/70 bg-gradient-to-r from-[#6366f1]/35 to-[#4f46e5]/45 text-white shadow-[0_0_20px_rgba(129,140,248,0.35)]"
                    : "border border-transparent text-white/60 hover:text-white"
                }`}
              >
                Day 2 &bull; 09 Jan
              </button>
            </div>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-2">
            {currentArtists.map((artist) => {
              const isPink = artist.accent === "pink";
              return (
                <article
                  key={artist.name}
                  className="group relative overflow-hidden rounded-[26px] border p-6 backdrop-blur-xl transition duration-300 hover:scale-[1.01] sm:p-7"
                  style={{
                    background: isPink
                      ? "radial-gradient(ellipse 90% 45% at 50% 100%, rgba(162, 68, 118, 0.28), transparent 72%), linear-gradient(180deg, rgba(18, 9, 20, 0.94), rgba(8, 4, 11, 0.97))"
                      : "radial-gradient(ellipse 90% 45% at 50% 100%, rgba(112, 78, 210, 0.28), transparent 72%), linear-gradient(180deg, rgba(14, 10, 24, 0.94), rgba(7, 5, 14, 0.97))",
                    borderColor: isPink
                      ? "rgba(220, 140, 184, 0.34)"
                      : "rgba(162, 140, 240, 0.36)",
                    boxShadow: isPink
                      ? "0 20px 52px rgba(0, 0, 0, 0.75), 0 0 28px rgba(242, 77, 204, 0.14)"
                      : "0 20px 52px rgba(0, 0, 0, 0.75), 0 0 28px rgba(99, 102, 241, 0.15)",
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em]"
                      style={{
                        color: isPink ? "#ff9cd8" : "#c7d2fe",
                        borderColor: isPink
                          ? "rgba(242, 77, 204, 0.45)"
                          : "rgba(129, 140, 248, 0.45)",
                        background: isPink
                          ? "rgba(242, 77, 204, 0.12)"
                          : "rgba(99, 102, 241, 0.14)",
                      }}
                    >
                      {artist.tag}
                    </span>

                    <div className="flex h-5 items-end gap-1" aria-hidden="true">
                      {[10, 18, 13, 20, 11].map((h, bIdx) => (
                        <span
                          key={bIdx}
                          className="w-1 rounded-full transition-all duration-300 group-hover:animate-pulse"
                          style={{
                            height: `${h}px`,
                            backgroundColor: isPink ? "#f24dcc" : "#818cf8",
                            opacity: 0.75,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <h3
                    className="mt-6 text-2xl font-medium tracking-[0.04em] text-white sm:text-3xl"
                    style={{ fontFamily: "var(--font-bodoni-moda), Georgia, serif" }}
                  >
                    {artist.name}
                  </h3>
                  <p
                    className="mt-1 text-xs uppercase tracking-[0.18em]"
                    style={{ color: isPink ? "#d98ab4" : "#a5b4fc" }}
                  >
                    {artist.genre}
                  </p>
                  <p className="mt-3 text-sm font-light leading-relaxed text-white/75">
                    {artist.tagline}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-light tracking-[0.14em] text-white/70">
                    <span>{artist.time}</span>
                    <span>{artist.stage}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-4 border-t border-white/12 pt-10">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <Image
                src={excel2026Logo}
                alt="EXCEL 2026"
                className="h-12 w-auto select-none object-contain"
              />
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.22em] text-[#ffdeee]">
                  EXCEL 2026
                </p>
                <p className="mt-0.5 text-xs font-light tracking-[0.12em] text-white/55">
                  Govt. Model Engineering College, Kochi
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://www.instagram.com/excelmec"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#f24dcc]/35 bg-[#f24dcc]/10 px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#ffdeee] transition hover:border-[#f24dcc] hover:bg-[#f24dcc]/25"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
                Instagram
              </a>
              <a
                href="https://www.linkedin.com/company/excelmec"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#818cf8]/35 bg-[#6366f1]/10 px-4 py-2 text-xs uppercase tracking-[0.16em] text-[#e0dcff] transition hover:border-[#818cf8] hover:bg-[#6366f1]/25"
              >
                LinkedIn
              </a>
              <a
                href="https://www.youtube.com/@excelmec"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs uppercase tracking-[0.16em] text-white/80 transition hover:border-white/35 hover:text-white"
              >
                YouTube
              </a>
              <a
                href="mailto:contact@excelmec.org"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs uppercase tracking-[0.16em] text-white/80 transition hover:border-white/35 hover:text-white"
              >
                Email
              </a>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.07] pt-5 text-[11px] font-light tracking-[0.14em] text-white/45">
            <span>&copy; 2026 EXCEL Tech Fest. All rights reserved.</span>
            <div className="flex flex-wrap gap-5 uppercase">
              <button
                type="button"
                onClick={() => onNavigate("competitions")}
                className="cursor-pointer transition hover:text-[#ff9cd8]"
              >
                Competitions
              </button>
              <button
                type="button"
                onClick={() => onNavigate("events")}
                className="cursor-pointer transition hover:text-[#a5b4fc]"
              >
                Events
              </button>
              <button
                type="button"
                onClick={() => onNavigate("schedule")}
                className="cursor-pointer transition hover:text-white"
              >
                Schedule
              </button>
              <button
                type="button"
                onClick={onExit}
                className="cursor-pointer transition hover:text-[#ffdeee]"
              >
                Horizon View
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Gallery Moment Lightbox Preview */}
      {activeMoment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeMoment.title}
          onClick={() => setActiveMoment(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-5 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[26px] border p-7"
            style={{
              background:
                "linear-gradient(160deg, rgba(22, 12, 30, 0.96), rgba(8, 5, 14, 0.98))",
              borderColor:
                activeMoment.accent === "pink"
                  ? "rgba(242, 77, 204, 0.45)"
                  : "rgba(129, 140, 248, 0.45)",
              boxShadow: "0 24px 80px rgba(0, 0, 0, 0.85)",
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p
                  className="text-[11px] uppercase tracking-[0.22em]"
                  style={{
                    color: activeMoment.accent === "pink" ? "#f24dcc" : "#818cf8",
                  }}
                >
                  {activeMoment.realm} &bull; {activeMoment.venue}
                </p>
                <h3
                  className="mt-1.5 text-3xl text-white"
                  style={{ fontFamily: "var(--font-bodoni-moda), Georgia, serif" }}
                >
                  {activeMoment.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveMoment(null)}
                aria-label="Close gallery preview"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 text-sm text-white/75 transition hover:border-white/40 hover:text-white"
              >
                &times;
              </button>
            </div>
            <p className="mt-4 text-sm font-light leading-relaxed text-white/80">
              {activeMoment.caption}
            </p>
            <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-white/45">
              {activeMoment.edition}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
