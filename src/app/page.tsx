"use client";

import { useCallback, useEffect, useState } from "react";
import HeroCanvas from "./hero-canvas";
import Navbar from "../components/navbar";
import type { SceneLayout } from "./scene-layout";
import Competitions from "@/components/competitions/competitions";

const PAGE_SECTIONS = [
  {
    id: "about",
    label: "About",
    title: "About EXCEL",
    copy: "EXCEL brings technology, innovation, and creative thinking together in one festival.",
  },
  {
    id: "explore",
    label: "Explore",
    title: "Explore the festival",
    copy: "Discover the ideas, experiences, and opportunities at EXCEL Tech Fest.",
  },
  {
    id: "contact",
    label: "Contact",
    title: "Contact EXCEL",
    copy: "Get in touch with the EXCEL organizing team for festival and participation enquiries.",
  },
];

export default function Page() {
  const [layout, setLayout] = useState<SceneLayout>("desktop");
  const [navRevealed, setNavRevealed] = useState(true);
  const [heroReady, setHeroReady] = useState(false);

  const handleLayout = useCallback((next: SceneLayout) => setLayout(next), []);
  const handleNavReveal = useCallback(
    (ready: boolean) => setNavRevealed(ready),
    [],
  );
  const handleHeroReady = useCallback(() => setHeroReady(true), []);

  // Safety fallback in case WebGL takes unusually long or is unavailable
  useEffect(() => {
    const id = window.setTimeout(() => setHeroReady(true), 6000);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <>
      <main className="fixed inset-0 z-0 overflow-hidden bg-black">
        <HeroCanvas
          onLayoutChange={handleLayout}
          onNavReveal={handleNavReveal}
          onReady={handleHeroReady}
        />
        <div
          className="hero-preloader"
          data-ready={heroReady ? "true" : "false"}
          aria-hidden="true"
        >
          <div className="hero-preloader-core">
            <span className="hero-preloader-glow" />
            <span className="hero-preloader-ring" />
            <span className="hero-preloader-seed" />
          </div>
        </div>
      </main>
      <Navbar layout={layout} revealed={navRevealed} />
      <section
        id="home"
        aria-labelledby="home-heading"
        tabIndex={-1}
        className="pointer-events-none relative z-10"
        style={{ height: "100svh" }}
      >
        <h1 id="home-heading" className="sr-only">
          EXCEL Tech Fest
        </h1>
      </section>
      <Competitions />
      {PAGE_SECTIONS.map(({ id, label, title, copy }) => (
        <section
          key={id}
          id={id}
          aria-labelledby={`${id}-heading`}
          tabIndex={-1}
          className="relative z-10 flex items-center justify-center px-6 py-24"
          style={{
            minHeight: "100svh",
            background:
              "linear-gradient(180deg, rgba(4, 1, 8, 0.72), rgba(8, 3, 12, 0.92))",
          }}
        >
          <div
            className="w-full max-w-3xl rounded-3xl border p-8 backdrop-blur-xl md:p-12"
            style={{
              background: "rgba(10, 5, 14, 0.84)",
              borderColor: "rgba(255, 222, 238, 0.16)",
              boxShadow: "0 24px 80px rgba(0, 0, 0, 0.38)",
            }}
          >
            <p className="mb-4 text-xs uppercase tracking-[0.3em] text-pink-200/80">
              {label}
            </p>
            <h2
              id={`${id}-heading`}
              className="text-3xl font-light text-white md:text-5xl"
            >
              {title}
            </h2>
            <p className="mt-6 max-w-2xl text-base leading-8 text-white/70">
              {copy}
            </p>
          </div>
        </section>
      ))}
    </>
  );
}
