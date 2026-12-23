"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import excel2026Logo from "@/app/assets/logo/excel2026.png";
import type { SceneLayout } from "../app/scene-layout";

export type SectionId = "home" | "competitions" | "events" | "schedule";

interface NavItem {
  label: string;
  section?: SectionId;
  href?: string;
}

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { label: "Home", section: "home", href: "#home" },
  { label: "Competitions", section: "competitions", href: "#competitions" },
  { label: "Events", section: "events", href: "#events" },
  { label: "Schedule", section: "schedule", href: "#schedule" },
  { label: "Contact" },
];

const SECTION_LABELS: Record<SectionId, string> = {
  home: "Home",
  competitions: "Competitions",
  events: "Events",
  schedule: "Schedule",
};

function NavIcon({ label }: { label: string }) {
  switch (label) {
    case "Home":
      return (
        <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9.5" />
        </svg>
      );
    case "Competitions":
      return (
        <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M6 4h12v6a6 6 0 0 1-12 0V4Z" />
          <path d="M12 16v4" />
          <path d="M8.5 20h7" />
        </svg>
      );
    case "Events":
      return (
        <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l1.9 4.8L19 9.5l-4.2 3.2L16.2 18 12 15l-4.2 3 1.4-5.3L5 9.5l5.1-1.7L12 3Z" />
        </svg>
      );
    case "Schedule":
      return (
        <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M3.5 9.5h17" />
          <path d="M8 3v4" />
          <path d="M16 3v4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
  }
}

export default function Navbar({
  layout,
  activeSection,
  onNavigate,
}: {
  layout: SceneLayout;
  activeSection: SectionId;
  onNavigate: (section: SectionId) => void;
}) {
  const active = SECTION_LABELS[activeSection];
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const selectLink = (section?: SectionId) => {
    if (!section) return;
    onNavigate(section);
    setOpen(false);
  };

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[75] bg-black/30 backdrop-blur-[2px] sm:bg-transparent sm:backdrop-blur-0"
          onClick={() => setOpen(false)}
        />
      )}

      <header className="site-mobile-nav">
        <div className="site-mobile-nav-bar">
          <a href="#home" className="site-mobile-brand" onClick={(event) => {
            event.preventDefault();
            selectLink("home");
          }}>EXCEL <span>TECH FEST</span></a>
          <button type="button" className="site-mobile-menu-toggle" aria-expanded={open}
            aria-controls="mobile-site-menu" aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}>
            {open ? "Close" : "Menu"}
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              {open ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
        {open && (
          <nav id="mobile-site-menu" className="site-mobile-menu" aria-label="Mobile navigation">
            {NAV_ITEMS.filter((item) => item.section).map(({ label, section, href }) => (
              <a key={label} href={href} aria-current={active === label ? "page" : undefined}
                onClick={(event) => { event.preventDefault(); selectLink(section); }}>
                <NavIcon label={label} /> {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <aside
        data-layout={layout}
        aria-label="Primary navigation"
        className="site-sidebar pointer-events-none fixed right-5 top-8 z-[80] sm:right-9 sm:top-12"
      >
        <nav
          data-site-navbar
          aria-label="Primary"
          className={`pointer-events-auto flex flex-col overflow-hidden rounded-[28px] border px-2 py-3.5 transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? "w-[216px]" : "w-[58px]"
          }`}
          style={{
            background:
              "linear-gradient(180deg, rgba(16, 10, 24, 0.88), rgba(7, 4, 12, 0.90)) padding-box, linear-gradient(160deg, rgba(242, 77, 204, 0.42), rgba(255, 255, 255, 0.14) 50%, rgba(129, 140, 248, 0.40)) border-box",
            borderColor: "transparent",
            boxShadow:
              "inset 0 1px 0 rgba(255, 242, 250, 0.12), 0 16px 44px rgba(0, 0, 0, 0.65), 0 0 28px rgba(120, 40, 160, 0.22)",
            backdropFilter: "blur(18px) saturate(140%)",
          }}
        >
          {/* Top header: logo (when open) + open/close toggle */}
          <div className={`mb-2.5 flex items-center ${open ? "justify-between pl-2 pr-0.5" : "justify-center"}`}>
            {open && (
              <Image
                src={excel2026Logo}
                alt="EXCEL 2026"
                priority
                draggable={false}
                className="h-7 w-auto select-none object-contain"
              />
            )}
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-label={open ? "Collapse sidebar navigation" : "Expand sidebar navigation"}
              aria-expanded={open}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#ffdeee]/90 transition hover:border-[#f24dcc]/50 hover:bg-white/[0.08] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f24dcc]"
            >
              {open ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </svg>
              )}
            </button>
          </div>

          <div className="mb-3 h-px w-full bg-white/10" aria-hidden="true" />

          {/* Icon-only (collapsed) or Icon + Label (expanded) links */}
          <div className="flex flex-col gap-3">
            {NAV_ITEMS.map(({ label, section, href }) => {
              const isSelected = active === label;
              const isEvents = label === "Events";
              const activeBg = isEvents
                ? "linear-gradient(135deg, rgba(99, 102, 241, 0.34), rgba(76, 29, 149, 0.44))"
                : "linear-gradient(135deg, rgba(242, 77, 204, 0.30), rgba(110, 30, 80, 0.42))";
              const activeBorder = isEvents
                ? "rgba(129, 140, 248, 0.65)"
                : "rgba(242, 77, 204, 0.65)";

              const className = `group relative flex h-11 items-center rounded-full border transition-all duration-200 ${
                open ? "w-full gap-3 px-3 justify-start" : "mx-auto w-11 justify-center"
              } ${
                isSelected
                  ? "text-white shadow-[0_0_16px_rgba(242,77,204,0.28)]"
                  : "border-transparent text-[#f0e1f5]/72 hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
              }`;

              const style: React.CSSProperties | undefined = isSelected
                ? { background: activeBg, borderColor: activeBorder }
                : undefined;

              const content = (
                <>
                  <NavIcon label={label} />
                  {open && (
                    <span className="whitespace-nowrap text-[12px] font-light uppercase tracking-[0.18em]">
                      {label}
                    </span>
                  )}
                </>
              );

              return href && section ? (
                <a
                  key={label}
                  href={href}
                  title={open ? undefined : label}
                  aria-label={label}
                  aria-current={isSelected ? "location" : undefined}
                  className={className}
                  style={style}
                  onClick={(event) => {
                    event.preventDefault();
                    selectLink(section);
                  }}
                >
                  {content}
                </a>
              ) : (
                <span
                  key={label}
                  title={open ? undefined : label}
                  aria-label={label}
                  className={`${className} opacity-75`}
                  style={style}
                >
                  {content}
                </span>
              );
            })}
          </div>
        </nav>
      </aside>
    </>
  );
}
