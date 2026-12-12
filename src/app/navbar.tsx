"use client";

import { useEffect, useRef, useState } from "react";

const NAV_ITEMS = [
  { label: "Home", href: "#home", leftCqw: 24.125, widthCqw: 5.625 },
  { label: "About", href: "#about", leftCqw: 30.375, widthCqw: 5.25 },
  { label: "Explore", href: "#explore", leftCqw: 36.46875, widthCqw: 5.875 },
  { label: "Contact", href: "#contact", leftCqw: 43.28125, widthCqw: 6.0 },
] as const;

export default function Navbar() {
  const [active, setActive] = useState<string>("Home");
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);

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

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      const desktop = window.matchMedia("(min-width: 48rem) and (orientation: landscape)").matches;
      (desktop ? desktopMenuButtonRef.current : mobileMenuButtonRef.current)?.focus();
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <>
      {/* Desktop Navbar: aligned to centered 16:9 stage */}
      <header
        className="hidden md:block portrait-tablet-desktop-header fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[min(100vw,177.7778vh)] h-[min(100vh,56.25vw)] pointer-events-none"
        style={{ containerType: "size" }}
      >
        <nav
          aria-label="Primary"
          className="pointer-events-auto absolute rounded-full backdrop-blur-[14px]"
          style={{
            left: "14.375cqw",
            top: "2.1875cqw",
            width: "71.375cqw",
            height: "3.875cqw",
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
            className="absolute inset-y-0 left-0 flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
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
                  top: "0.6875cqw",
                  width: `${widthCqw}cqw`,
                  height: "2.375cqw",
                  fontSize: "0.9375cqw",
                  fontWeight: isActive ? 400 : 300,
                  color: isActive ? "#ffffff" : "rgba(238, 232, 240, 0.84)",
                  background: isActive
                    ? "linear-gradient(180deg, rgba(226, 98, 150, 0.44) 0%, rgba(162, 56, 110, 0.48) 55%, rgba(212, 88, 140, 0.56) 100%)"
                    : "transparent",
                  boxShadow: isActive
                    ? "inset 0 0 0 1px rgba(255, 192, 222, 0.82), inset 0 0 10px rgba(255, 175, 210, 0.25), 0 0 18px rgba(242, 98, 162, 0.48), 0 0 6px rgba(255, 170, 212, 0.35)"
                    : "none",
                }}
              >
                <span className="leading-none">{label}</span>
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
              left: "67.4375cqw",
              top: "0.6875cqw",
              width: "2.25cqw",
              height: "2.25cqw",
              gap: "0.25cqw",
              background: "rgba(255, 255, 255, 0.02)",
              boxShadow: "inset 0 0 0 1px rgba(255, 224, 238, 0.18)",
            }}
          >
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
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200 ${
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

      {/* Mobile Navbar (< md): rounded-full glass capsule matching desktop style with 16px side margins */}
      <header className="fixed top-4 left-4 right-4 z-50 pointer-events-none md:hidden portrait-tablet-mobile-header">
        <nav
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
            className="flex items-center gap-3 pl-1 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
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
            className="w-9 h-9 rounded-full flex flex-col items-center justify-center gap-[4px] cursor-pointer transition-colors duration-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
            style={{
              background: "rgba(255, 255, 255, 0.02)",
              boxShadow: "inset 0 0 0 1px rgba(255, 224, 238, 0.18)",
            }}
          >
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

        {/* Mobile dropdown */}
        <div
          id="excel-mobile-menu"
          aria-hidden={!menuOpen}
          className={`pointer-events-auto mt-2 rounded-2xl p-2 backdrop-blur-md flex-col gap-1 ${
            menuOpen ? "flex" : "hidden"
          }`}
          style={{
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
                className="w-full text-left px-4 py-2.5 rounded-full text-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-200"
                style={{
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
        </div>
      </header>
    </>
  );
}
