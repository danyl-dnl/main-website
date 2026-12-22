"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import excelLogo from "../app/assets/excel-2026-logo.webp";
import type { SceneLayout } from "../app/scene-layout";

const NAV_ITEMS: ReadonlyArray<{ label: string; href: string }> = [
  { label: "Home", href: "#home" },
  { label: "Competitions", href: "#competitions" },
  { label: "About", href: "#about" },
  { label: "Explore", href: "#explore" },
  { label: "Contact", href: "#contact" },
];

function Brand() {
  return (
    <a
      className="excel-nav-brand"
      href="#home"
      aria-label="EXCEL 2026 home"
      style={{
        display: "inline-flex",
        alignItems: "center",
        width: "clamp(104px, 20vw, 120px)",
        height: 44,
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <Image
        src={excelLogo}
        alt=""
        priority
        className="excel-nav-logo"
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    </a>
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
  revealed = true,
}: {
  layout: SceneLayout;
  revealed?: boolean;
}) {
  const [active, setActive] = useState("Home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 90 });
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const desktopToggleRef = useRef<HTMLButtonElement>(null);
  const compactToggleRef = useRef<HTMLButtonElement>(null);
  const desktopLinkRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const updateScroll = () => {
      setScrolled(window.scrollY > 12);
      const current = [...NAV_ITEMS].reverse().find(({ href }) => {
        const section = document.getElementById(href.slice(1));
        return (
          section &&
          section.getBoundingClientRect().top <= window.innerHeight * 0.45
        );
      });
      setActive(current?.label ?? "Home");
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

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
    const firstFocusable = menu?.querySelector<HTMLElement>(
      "a[href], button:not([disabled])",
    );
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
        menu.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
      ).filter(
        (element) => element.offsetParent !== null && element.tabIndex >= 0,
      );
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

  const selectLink = (label: string, href?: string) => {
    if (!href) return;
    setActive(label);
    setMenuOpen(false);
    const target = document.getElementById(href.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <header
        className="navbar-compact-header"
        data-layout={layout}
        data-revealed={revealed ? "true" : "false"}
      >
        <nav
          className={`excel-navbar excel-navbar-desktop${scrolled ? " is-scrolled" : ""}`}
          aria-label="Primary"
          data-site-navbar
        >
          <div className="excel-navbar-left">
            <Brand />
          </div>
          <div className="excel-desktop-links" aria-label="Sections">
            <span
              className="excel-active-indicator"
              aria-hidden="true"
              style={{
                transform: `translateX(${indicator.left}px)`,
                width: `${indicator.width}px`,
              }}
            />
            {NAV_ITEMS.map(({ label, href }) =>
              href ? (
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
                    selectLink(label, href);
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
            <MenuToggle
              open={menuOpen}
              onClick={toggle}
              buttonRef={desktopToggleRef}
              controls="excel-desktop-navigation-menu"
            />
          </div>
        </nav>
      </header>

      <header
        className="navbar-compact-header"
        data-layout={layout}
        data-revealed={revealed ? "true" : "false"}
      >
        <nav
          className={`excel-navbar excel-navbar-compact${scrolled ? " is-scrolled" : ""}${menuOpen ? " is-open" : ""}`}
          aria-label="Primary"
          data-site-navbar
        >
          <div className="excel-navbar-compact-head">
            <div className="excel-navbar-left">
              <Brand />
            </div>
            <div className="excel-navbar-right">
              <MenuToggle
                open={menuOpen}
                onClick={toggle}
                buttonRef={compactToggleRef}
                controls="excel-mobile-navigation-menu"
              />
            </div>
          </div>
          <div
            id="excel-mobile-navigation-menu"
            ref={mobileMenuRef}
            className="excel-mobile-menu-content"
            role="dialog"
            aria-modal={menuOpen ? true : undefined}
            aria-label="Primary navigation"
            aria-hidden={!menuOpen}
          >
            <nav
              className="excel-menu-links excel-mobile-menu-links"
              aria-label="Site sections"
            >
              {NAV_ITEMS.map(({ label, href }, index) =>
                href ? (
                  <a
                    key={label}
                    href={href}
                    aria-current={active === label ? "location" : undefined}
                    className={active === label ? "is-active" : ""}
                    onClick={(event) => {
                      event.preventDefault();
                      selectLink(label, href);
                    }}
                    style={{ "--menu-index": index } as React.CSSProperties}
                  >
                    <span className="excel-menu-number">0{index + 1}</span>
                    <span className="excel-menu-label">{label}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h13m-5-5 5 5-5 5" />
                    </svg>
                  </a>
                ) : (
                  <span
                    key={label}
                    className={active === label ? "is-active" : ""}
                    style={{ "--menu-index": index } as React.CSSProperties}
                  >
                    <span className="excel-menu-number">0{index + 1}</span>
                    <span className="excel-menu-label">{label}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5 12h13m-5-5 5 5-5 5" />
                    </svg>
                  </span>
                ),
              )}
            </nav>
          </div>
        </nav>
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
          <div className="excel-menu-heading">
            <Brand />
          </div>
          <nav className="excel-menu-links" aria-label="Site sections">
            {NAV_ITEMS.map(({ label, href }, index) =>
              href ? (
                <a
                  key={label}
                  href={href}
                  aria-current={active === label ? "location" : undefined}
                  className={active === label ? "is-active" : ""}
                  onClick={(event) => {
                    event.preventDefault();
                    selectLink(label, href);
                  }}
                  style={{ "--menu-index": index } as React.CSSProperties}
                >
                  <span className="excel-menu-number">0{index + 1}</span>
                  <span className="excel-menu-label">{label}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12h13m-5-5 5 5-5 5" />
                  </svg>
                </a>
              ) : (
                <span
                  key={label}
                  className={active === label ? "is-active" : ""}
                  style={{ "--menu-index": index } as React.CSSProperties}
                >
                  <span className="excel-menu-number">0{index + 1}</span>
                  <span className="excel-menu-label">{label}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12h13m-5-5 5 5-5 5" />
                  </svg>
                </span>
              ),
            )}
          </nav>
        </div>
      </div>
    </>
  );
}
