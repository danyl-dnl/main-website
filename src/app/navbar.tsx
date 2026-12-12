"use client";

import { useEffect, useRef, useState } from "react";
import type { SceneLayout } from "./scene-layout";

const NAV_ITEMS = [
  { label: "Home", href: "#home", leftCqw: 24.125, widthCqw: 5.625 },
  { label: "About", href: "#about", leftCqw: 30.375, widthCqw: 5.25 },
  { label: "Explore", href: "#explore", leftCqw: 36.46875, widthCqw: 5.875 },
  { label: "Contact", href: "#contact", leftCqw: 43.28125, widthCqw: 6.0 },
] as const;

export default function Navbar({ layout }: { layout: SceneLayout }) {
  const [active, setActive] = useState<string>("Home");
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const compactMenuRef = useRef<HTMLDivElement>(null);
  const compactHeaderRef = useRef<HTMLElement>(null);
  const compactNavRef = useRef<HTMLElement>(null);
  const wideNavRef = useRef<HTMLElement>(null);
  const compact = layout === "tablet" || layout === "mobile";

  useEffect(() => {
    const smoothstep = (start: number, end: number, value: number) => {
      const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
      return t * t * (3 - 2 * t);
    };
    const lerp = (start: number, end: number, t: number) => start + (end - start) * t;
    const cssInset = (name: string) => {
      const value = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
      return Number.isFinite(value) ? value : 0;
    };

    const syncNavbarBounds = () => {
      const width = window.innerWidth;
      const height = Math.max(document.documentElement.clientHeight, 1);
      const aspect = width / height;
      const stageWidth = Math.min(width, height * (16 / 9));
      const stageHeight = Math.min(height, width * (9 / 16));
      const stageLeft = (width - stageWidth) / 2;
      const stageTop = (height - stageHeight) / 2;
      const navLeft = stageLeft + stageWidth * 0.14375;
      const navRight = stageLeft + stageWidth * (0.14375 + 0.71375);
      const navHeight = Math.max(44, stageWidth * 0.03875);
      const safeTop = cssInset("--safe-area-inset-top");
      const safeLeft = cssInset("--safe-area-inset-left");
      const safeRight = cssInset("--safe-area-inset-right");

      if (compactHeaderRef.current && compactNavRef.current) {
        const progress = smoothstep(1.35, 1.45, aspect);
        const left = lerp(16 + safeLeft, navLeft, progress);
        const right = lerp(16 + safeRight, width - navRight, progress);
        const compactHeight = lerp(52, navHeight, progress);
        compactHeaderRef.current.style.left = `${left}px`;
        compactHeaderRef.current.style.right = `${right}px`;
        compactHeaderRef.current.style.top = `${12 + safeTop}px`;
        compactNavRef.current.style.height = `${compactHeight}px`;
      }

      if (wideNavRef.current && aspect >= 1.45) {
        const progress = aspect < 1.60 ? smoothstep(1.45, 1.60, aspect) : 1;
        const naturalTop = stageTop + stageWidth * 0.021875;
        const stageScale = stageWidth / 1600;
        const cloudTop = stageTop + 97 * stageScale;
        const top = Math.min(lerp(12 + safeTop, naturalTop, progress), cloudTop - navHeight);
        if (aspect < 1.60 || top < naturalTop) {
          wideNavRef.current.style.setProperty("--responsive-nav-top", `${top - stageTop}px`);
        } else {
          wideNavRef.current.style.removeProperty("--responsive-nav-top");
        }
        if (aspect < 1.60) wideNavRef.current.style.setProperty("--responsive-nav-height", `${navHeight}px`);
        else wideNavRef.current.style.removeProperty("--responsive-nav-height");
      } else {
        wideNavRef.current?.style.removeProperty("--responsive-nav-top");
        wideNavRef.current?.style.removeProperty("--responsive-nav-height");
      }
    };

    syncNavbarBounds();
    window.addEventListener("resize", syncNavbarBounds);
    window.visualViewport?.addEventListener("resize", syncNavbarBounds);
    return () => {
      window.removeEventListener("resize", syncNavbarBounds);
      window.visualViewport?.removeEventListener("resize", syncNavbarBounds);
    };
  }, []);

  useEffect(() => {
    const syncActiveSection = () => {
      const activeItem = NAV_ITEMS.find((item) => item.href === window.location.hash);
      setActive(activeItem?.label ?? "Home");
    };

    syncActiveSection();
    window.addEventListener("hashchange", syncActiveSection);
    return () => window.removeEventListener("hashchange", syncActiveSection);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const menu = compactMenuRef.current;
    const previousOverflow = document.body.style.overflow;
    if (compact) {
      document.body.style.overflow = "hidden";
      menu?.querySelector<HTMLElement>(".compact-menu-close")?.focus();
    }

    const closeOnKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        (compact ? mobileMenuButtonRef.current : desktopMenuButtonRef.current)?.focus();
        return;
      }
      if (!compact || event.key !== "Tab" || !menu) return;
      const focusable = Array.from(menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
        .filter((element) => element.offsetParent !== null && element.tabIndex >= 0);
      if (focusable.length === 0) return;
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

    window.addEventListener("keydown", closeOnKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnKey);
    };
  }, [compact, menuOpen]);

  return (
    <>
      {/* Wide navbar stays aligned to the centered 16:9 stage. */}
      <header
        className="navbar-wide-header pointer-events-none"
        data-layout={layout}
        style={{ containerType: "size" }}
      >
        <nav
          ref={wideNavRef}
          aria-label="Primary"
          className="pointer-events-auto absolute rounded-full backdrop-blur-[14px]"
          style={{
            left: "14.375cqw",
            top: "var(--responsive-nav-top, 2.1875cqw)",
            width: "71.375cqw",
            height: "var(--responsive-nav-height, 3.875cqw)",
            minHeight: "44px",
            background:
              "linear-gradient(180deg, rgba(16, 10, 18, 0.52) 0%, rgba(7, 4, 10, 0.62) 100%)",
            boxShadow:
              "inset 0 0 0 1px rgba(255, 222, 238, 0.14), inset 0 1px 0 rgba(255, 236, 246, 0.08), 0 10px 30px rgba(0, 0, 0, 0.55)",
          }}
        >
          {/* Left: Four-point star (N2) + EXCEL wordmark (N3) */}
          <a
            href="#home"
            aria-current={active === "Home" ? "location" : undefined}
            onClick={() => setActive("Home")}
            className="absolute inset-y-0 left-0 flex min-h-[44px] items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
            style={{ width: "18cqw" }}
          >
            <svg
              viewBox="0 0 33 32"
              aria-hidden="true"
              className="absolute select-none"
              style={{
                left: "2.1875cqw",
                top: "0.9375cqw",
                width: "2.0625cqw",
                height: "2cqw",
                filter: "drop-shadow(0 0 6px rgba(255, 220, 240, 0.35))",
              }}
            >
              <defs>
                <linearGradient id="excel-star-grad" x1="15%" y1="10%" x2="85%" y2="90%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="58%" stopColor="#f3d4e5" />
                  <stop offset="100%" stopColor="#a7789d" />
                </linearGradient>
              </defs>
              <path
                d="M16.5 0C17.2 12.2 20.6 15.3 33 16C20.6 16.7 17.2 19.8 16.5 32C15.8 19.8 12.4 16.7 0 16C12.4 15.3 15.8 12.2 16.5 0Z"
                fill="url(#excel-star-grad)"
              />
            </svg>
            <span
              className="absolute uppercase font-light leading-none select-none"
              style={{
                left: "5.75cqw",
                top: "50%",
                transform: "translateY(-50%)",
                fontSize: "0.9375cqw",
                letterSpacing: "0.34em",
                color: "rgba(232, 228, 236, 0.86)",
              }}
            >
              EXCEL
            </span>
          </a>

          {/* Center links: Home pill (N4) + About / Explore / Contact (N5a-c) */}
          {NAV_ITEMS.map(({ label, href, leftCqw, widthCqw }) => {
            const isActive = active === label;
            return (
              <a
                key={label}
                href={href}
                aria-current={isActive ? "location" : undefined}
                onClick={() => setActive(label)}
                className="absolute flex items-center justify-center rounded-full leading-none transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
                style={{
                  left: `${leftCqw}cqw`,
                top: "50%",
                  width: `${widthCqw}cqw`,
                height: "2.75cqw",
                minHeight: "44px",
                transform: "translateY(-50%)",
                  fontSize: "0.9375cqw",
                  fontWeight: isActive ? 400 : 300,
                  color: isActive ? "#ffffff" : "rgba(238, 232, 240, 0.84)",
                }}
              >
                <span
                  className="absolute inset-x-0 flex h-[2.375cqw] items-center justify-center rounded-full pointer-events-none"
                  style={{
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: isActive
                      ? "linear-gradient(180deg, rgba(226, 98, 150, 0.44) 0%, rgba(162, 56, 110, 0.48) 55%, rgba(212, 88, 140, 0.56) 100%)"
                      : "transparent",
                    boxShadow: isActive
                      ? "inset 0 0 0 1px rgba(255, 192, 222, 0.82), inset 0 0 10px rgba(255, 175, 210, 0.25), 0 0 18px rgba(242, 98, 162, 0.48), 0 0 6px rgba(255, 170, 212, 0.35)"
                      : "none",
                  }}
                >
                  <span className="leading-none">{label}</span>
                </span>
              </a>
            );
          })}

          {/* Right: Round 3-line menu button (N6) */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="excel-desktop-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            ref={desktopMenuButtonRef}
            className="absolute rounded-full flex flex-col items-center justify-center cursor-pointer transition-colors duration-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
            style={{
              left: "67.1875cqw",
              top: "50%",
              width: "2.75cqw",
              height: "2.75cqw",
              minWidth: "44px",
              minHeight: "44px",
              transform: "translateY(-50%)",
              gap: "0.25cqw",
              background: "transparent",
            }}
          >
            <span
              aria-hidden="true"
              className="absolute rounded-full"
              style={{
                width: "2.25cqw",
                height: "2.25cqw",
                background: "rgba(255, 255, 255, 0.02)",
                boxShadow: "inset 0 0 0 1px rgba(255, 224, 238, 0.18)",
              }}
            />
            <span
              className="block rounded-full"
              style={{
                width: "1cqw",
                height: "0.09375cqw",
                background: "rgba(238, 234, 242, 0.88)",
              }}
            />
            <span
              className="block rounded-full"
              style={{
                width: "1cqw",
                height: "0.09375cqw",
                background: "rgba(238, 234, 242, 0.88)",
              }}
            />
            <span
              className="block rounded-full"
              style={{
                width: "1cqw",
                height: "0.09375cqw",
                background: "rgba(238, 234, 242, 0.88)",
              }}
            />
          </button>

          {/* Desktop menu dropdown */}
          <div
            id="excel-desktop-menu"
            aria-hidden={!menuOpen}
            className={`absolute right-0 mt-2 w-48 rounded-2xl p-2 backdrop-blur-md flex-col gap-1 ${
              menuOpen ? "flex" : "hidden"
            }`}
            style={{
              top: "100%",
              background: "rgba(12, 6, 16, 0.88)",
              boxShadow:
                "inset 0 0 0 1px rgba(255, 220, 236, 0.16), 0 14px 36px rgba(0, 0, 0, 0.75)",
            }}
          >
            {NAV_ITEMS.map(({ label, href }) => {
              const isActive = active === label;
              return (
                <a
                  key={label}
                  href={href}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => {
                    setActive(label);
                    setMenuOpen(false);
                  }}
                  className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200 ${
                    isActive
                      ? "text-white font-normal bg-pink-500/20"
                      : "text-white/70 font-light hover:text-white hover:bg-white/5"
                  }`}
                >
                  {label}
                </a>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Compact navbar with safe-area spacing and full-size touch targets. */}
      <header ref={compactHeaderRef} className="navbar-compact-header pointer-events-none" data-layout={layout}>
        <nav
          ref={compactNavRef}
          aria-label="Mobile Primary"
          className="pointer-events-auto relative flex items-center justify-between h-[52px] px-4 rounded-full backdrop-blur-[14px]"
          style={{
            background:
              "linear-gradient(180deg, rgba(16, 10, 18, 0.52) 0%, rgba(7, 4, 10, 0.62) 100%)",
            boxShadow:
              "inset 0 0 0 1px rgba(255, 222, 238, 0.14), inset 0 1px 0 rgba(255, 236, 246, 0.08), 0 10px 30px rgba(0, 0, 0, 0.55)",
          }}
        >
          <a
            href="#home"
            aria-current={active === "Home" ? "location" : undefined}
            onClick={() => setActive("Home")}
            className="min-h-[44px] flex items-center gap-3 pl-1 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
          >
            <svg
              viewBox="0 0 33 32"
              aria-hidden="true"
              className="w-[24px] h-[23px] select-none"
              style={{
                filter: "drop-shadow(0 0 6px rgba(255, 220, 240, 0.35))",
              }}
            >
              <defs>
                <linearGradient id="excel-star-grad-mobile" x1="15%" y1="10%" x2="85%" y2="90%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="58%" stopColor="#f3d4e5" />
                  <stop offset="100%" stopColor="#a7789d" />
                </linearGradient>
              </defs>
              <path
                d="M16.5 0C17.2 12.2 20.6 15.3 33 16C20.6 16.7 17.2 19.8 16.5 32C15.8 19.8 12.4 16.7 0 16C12.4 15.3 15.8 12.2 16.5 0Z"
                fill="url(#excel-star-grad-mobile)"
              />
            </svg>
            <span
              className="uppercase font-light leading-none select-none text-[13px] tracking-[0.38em]"
              style={{ color: "rgba(232, 228, 236, 0.86)" }}
            >
              EXCEL
            </span>
          </a>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="excel-mobile-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            ref={mobileMenuButtonRef}
            className="relative w-11 h-11 shrink-0 rounded-full flex flex-col items-center justify-center gap-[4px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
          >
            <span
              aria-hidden="true"
              className="absolute w-9 h-9 rounded-full"
              style={{
                background: "rgba(255, 255, 255, 0.02)",
                boxShadow: "inset 0 0 0 1px rgba(255, 224, 238, 0.18)",
              }}
            />
            <span
              className="block rounded-full w-4 h-[1.5px]"
              style={{ background: "rgba(238, 234, 242, 0.88)" }}
            />
            <span
              className="block rounded-full w-4 h-[1.5px]"
              style={{ background: "rgba(238, 234, 242, 0.88)" }}
            />
            <span
              className="block rounded-full w-4 h-[1.5px]"
              style={{ background: "rgba(238, 234, 242, 0.88)" }}
            />
          </button>
        </nav>

      </header>

      <div
        id="excel-mobile-menu"
        ref={compactMenuRef}
        role="dialog"
        aria-modal={menuOpen}
        aria-label="Primary navigation"
        aria-hidden={!menuOpen}
        className={`compact-menu-overlay${menuOpen ? " is-open" : ""}`}
      >
        <button
          type="button"
          className="compact-menu-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
          tabIndex={-1}
        />
        <div className="compact-menu-sheet">
          <div className="compact-menu-heading">
            <span>EXCEL</span>
            <button
              type="button"
              className="compact-menu-close min-h-[44px] min-w-[44px] rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
              onClick={() => {
                setMenuOpen(false);
                mobileMenuButtonRef.current?.focus();
              }}
            >
              Close
            </button>
          </div>
          <nav aria-label="Mobile menu" className="compact-menu-links">
            {NAV_ITEMS.map(({ label, href }) => {
              const isActive = active === label;
              return (
                <a
                  key={label}
                  href={href}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => {
                    setActive(label);
                    setMenuOpen(false);
                  }}
                  className="min-h-[44px] rounded-full px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    fontWeight: isActive ? 400 : 300,
                    color: isActive ? "#ffffff" : "rgba(238, 232, 240, 0.78)",
                    background: isActive
                      ? "linear-gradient(180deg, rgba(226, 98, 150, 0.44) 0%, rgba(162, 56, 110, 0.48) 55%, rgba(212, 88, 140, 0.56) 100%)"
                      : "transparent",
                    boxShadow: isActive
                      ? "inset 0 0 0 1px rgba(255, 192, 222, 0.82), 0 0 14px rgba(242, 98, 162, 0.35)"
                      : "none",
                  }}
                >
                  {label}
                </a>
              );
            })}
          </nav>
        </div>
      </div>
    </>
  );
}
