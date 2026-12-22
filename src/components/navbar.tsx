"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import excel2026Logo from "@/app/assets/logo/excel2026.png";
import type { SceneLayout } from "../app/scene-layout";

export type SectionId = "home" | "competitions" | "events" | "schedule";

const NAV_ITEMS: ReadonlyArray<{ label: string; section?: SectionId; href?: string }> = [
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

function Brand() {
  return (
    <span className="excel-nav-brand" aria-label="EXCEL 2026">
      <Image
        src={excel2026Logo}
        alt="EXCEL 2026"
        priority
        draggable={false}
        className="h-10 w-auto select-none object-contain sm:h-11 lg:h-9"
      />
    </span>
  );
}

function MenuToggle({
  open,
  onClick,
  buttonRef,
  controls,
}: {
  open: boolean;
  onClick: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  controls: string;
}) {
  return (
    <button
      ref={buttonRef}
      className={`excel-menu-toggle${open ? " is-open" : ""}`}
      type="button"
      aria-label={open ? "Close navigation menu" : "Open navigation menu"}
      aria-expanded={open}
      aria-controls={controls}
      onClick={onClick}
    >
      <span className="excel-toggle-lines" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </button>
  );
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 90 });
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const desktopToggleRef = useRef<HTMLButtonElement>(null);
  const compactToggleRef = useRef<HTMLButtonElement>(null);
  const desktopLinkRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const updateIndicator = () => {
      const el = desktopLinkRefs.current[active];
      if (el) {
        setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
      }
    };
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [active]);

  useEffect(() => {
    if (!menuOpen) return;

    const mobile = window.matchMedia("(max-width: 1023px)").matches;
    const menu = mobile ? mobileMenuRef.current : desktopMenuRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const firstFocusable = menu?.querySelector<HTMLElement>('a[href], button:not([disabled])');
    requestAnimationFrame(() => firstFocusable?.focus());

    const closeMenu = () => {
      setMenuOpen(false);
      requestAnimationFrame(() => {
        (window.matchMedia("(min-width: 1024px)").matches
          ? desktopToggleRef.current
          : compactToggleRef.current
        )?.focus();
      });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== "Tab" || !menu) return;
      const focusable = Array.from(
        menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ).filter((element) => element.offsetParent !== null && element.tabIndex >= 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const toggle = () => setMenuOpen((wasOpen) => !wasOpen);
  const closeAndRestoreFocus = () => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      (window.matchMedia("(min-width: 1024px)").matches
        ? desktopToggleRef.current
        : compactToggleRef.current
      )?.focus();
    });
  };

  const selectLink = (section?: SectionId) => {
    if (!section) return;
    setMenuOpen(false);
    onNavigate(section);
  };

  return (
    <>
      <header
        className="navbar-wide-header"
        data-layout={layout}
      >
        <nav className="excel-navbar excel-navbar-desktop" aria-label="Primary" data-site-navbar>
          <div className="excel-navbar-left"><Brand /></div>
          <div className="excel-desktop-links" aria-label="Sections">
            <span
              className="excel-active-indicator"
              aria-hidden="true"
              style={{
                transform: `translateX(${indicator.left}px)`,
                width: `${indicator.width}px`,
              }}
            />
            {NAV_ITEMS.map(({ label, section, href }) =>
              href && section ? (
                <a
                  key={label}
                  ref={(el) => {
                    desktopLinkRefs.current[label] = el;
                  }}
                  href={href}
                  aria-current={active === label ? "location" : undefined}
                  className={active === label ? "is-active" : ""}
                  onClick={(event) => {
                    event.preventDefault();
                    selectLink(section);
                  }}
                >
                  {label}
                </a>
              ) : (
                <span
                  key={label}
                  ref={(el) => {
                    desktopLinkRefs.current[label] = el;
                  }}
                  className={active === label ? "is-active" : ""}
                >
                  {label}
                </span>
              ),
            )}
          </div>
          <div className="excel-navbar-right">
            <MenuToggle open={menuOpen} onClick={toggle} buttonRef={desktopToggleRef} controls="excel-desktop-navigation-menu" />
          </div>
        </nav>
      </header>

      <header
        className="navbar-compact-header"
        data-layout={layout}
      >
        <nav
          className="pointer-events-auto flex h-[60px] w-full items-center justify-between rounded-full border pl-4 pr-3 backdrop-blur-xl"
          style={{
            background:
              "linear-gradient(180deg, rgba(17, 12, 20, 0.88), rgba(7, 4, 10, 0.86))",
            borderColor: "rgba(255, 222, 238, 0.20)",
            boxShadow:
              "inset 0 1px 0 rgba(255, 242, 250, 0.10), 0 10px 32px rgba(35, 11, 46, 0.38)",
          }}
          aria-label="Primary"
          data-site-navbar
        >
          <div className="flex min-w-0 items-center">
            <Brand />
          </div>
          <div className="flex shrink-0 items-center">
            <MenuToggle
              open={menuOpen}
              onClick={toggle}
              buttonRef={compactToggleRef}
              controls="excel-mobile-navigation-menu"
            />
          </div>
        </nav>

        {menuOpen && (
          <div
            id="excel-mobile-navigation-menu"
            ref={mobileMenuRef}
            className="pointer-events-auto mt-2.5 max-h-[calc(100svh-98px)] w-full overflow-y-auto rounded-[22px] border p-2.5 backdrop-blur-2xl"
            style={{
              background:
                "radial-gradient(ellipse at 90% 2%, rgba(196, 65, 178, 0.14), transparent 46%), linear-gradient(180deg, rgba(14, 8, 22, 0.96), rgba(8, 4, 14, 0.98))",
              borderColor: "rgba(242, 77, 204, 0.28)",
              boxShadow:
                "inset 0 1px 0 rgba(255, 242, 250, 0.12), 0 24px 60px rgba(0, 0, 0, 0.78), 0 12px 36px rgba(120, 40, 160, 0.24)",
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Primary navigation"
          >
            <nav className="flex flex-col" aria-label="Site sections">
              {NAV_ITEMS.map(({ label, section, href }, index) => {
                const isSelected = active === label;
                const itemClass = `relative flex min-h-[46px] items-center rounded-xl px-4 text-[13px] font-light uppercase tracking-[0.2em] transition ${
                  index < NAV_ITEMS.length - 1
                    ? "border-b border-white/[0.08]"
                    : ""
                } ${
                  isSelected
                    ? "bg-gradient-to-r from-[#ff6ebe]/15 to-transparent text-white"
                    : "text-[#f0e1f5]/75 hover:bg-white/[0.04] hover:text-white"
                }`;

                return href && section ? (
                  <a
                    key={label}
                    href={href}
                    aria-current={isSelected ? "location" : undefined}
                    className={itemClass}
                    onClick={(event) => {
                      event.preventDefault();
                      selectLink(section);
                    }}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute left-1.5 h-5 w-[3px] rounded-full bg-gradient-to-b from-[#ffb4e1] to-[#ff5ab4] shadow-[0_0_12px_rgba(255,90,180,0.6)]"
                      />
                    )}
                    <span>{label}</span>
                  </a>
                ) : (
                  <span key={label} className={itemClass}>
                    <span>{label}</span>
                  </span>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <div
        className={`excel-menu-scrim${menuOpen ? " is-open" : ""}`}
        aria-hidden="true"
        onClick={closeAndRestoreFocus}
      />

      <div
        id="excel-desktop-navigation-menu"
        ref={desktopMenuRef}
        className={`excel-menu-overlay desktop-menu-overlay${menuOpen ? " is-open" : ""}`}
        role="dialog"
        aria-modal={menuOpen ? true : undefined}
        aria-label="Primary navigation"
        aria-hidden={!menuOpen}
        onClick={(event) => {
          if (event.target === event.currentTarget) setMenuOpen(false);
        }}
      >
        <div className="excel-menu-panel">
          <div className="excel-menu-heading"><Brand /></div>
          <nav className="excel-menu-links" aria-label="Site sections">
            {NAV_ITEMS.map(({ label, section, href }, index) =>
              href && section ? (
                <a
                  key={label}
                  href={href}
                  aria-current={active === label ? "location" : undefined}
                  className={active === label ? "is-active" : ""}
                  onClick={(event) => {
                    event.preventDefault();
                    selectLink(section);
                  }}
                  style={{ "--menu-index": index } as React.CSSProperties}
                >
                  <span className="excel-menu-number">0{index + 1}</span>
                  <span className="excel-menu-label">{label}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" /></svg>
                </a>
              ) : (
                <span
                  key={label}
                  className={active === label ? "is-active" : ""}
                  style={{ "--menu-index": index } as React.CSSProperties}
                >
                  <span className="excel-menu-number">0{index + 1}</span>
                  <span className="excel-menu-label">{label}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" /></svg>
                </span>
              ),
            )}
          </nav>
        </div>
      </div>
    </>
  );
}
