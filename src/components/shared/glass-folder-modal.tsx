"use client";

import { useEffect, useState, type ReactNode } from "react";

export type FolderTabId = "ABOUT" | "FORMAT" | "RULES" | "CONTACT";

export interface FolderFileSpec {
  id: FolderTabId;
  keyNum: string;
  label: string;
  subtitle: string;
  content: ReactNode;
}

export interface GlassFolderModalProps {
  variant: "pink" | "blue";
  titleId: string;
  folderLabel: string;
  title: string;
  category: string;
  fee: string;
  files: FolderFileSpec[];
  onClose: () => void;
}

const THEMES = {
  pink: {
    backdropGlow:
      "radial-gradient(ellipse 60% 45% at 50% 52%, rgba(242, 77, 204, 0.16), transparent 72%)",
    folderBack:
      "linear-gradient(155deg, rgba(242, 108, 198, 0.30) 0%, rgba(162, 48, 128, 0.24) 55%, rgba(88, 22, 78, 0.36) 100%)",
    folderFront:
      "linear-gradient(155deg, rgba(255, 192, 232, 0.26) 0%, rgba(232, 88, 182, 0.22) 38%, rgba(140, 38, 114, 0.30) 100%)",
    folderBorder: "rgba(255, 204, 236, 0.48)",
    folderShadow:
      "0 34px 90px rgba(0, 0, 0, 0.72), 0 0 60px rgba(242, 77, 204, 0.22), inset 0 1.5px 0 rgba(255, 232, 246, 0.55), inset 0 -18px 40px rgba(84, 18, 66, 0.36)",
    folderTabBg:
      "linear-gradient(180deg, rgba(255, 186, 228, 0.36) 0%, rgba(212, 72, 166, 0.26) 100%)",
    cardBg:
      "radial-gradient(ellipse 92% 48% at 50% 96%, rgba(182, 62, 134, 0.46), transparent 74%), linear-gradient(180deg, rgba(28, 12, 26, 0.97) 0%, rgba(12, 5, 14, 0.99) 68%, rgba(36, 12, 28, 0.98) 100%)",
    cardBorder: "rgba(242, 140, 204, 0.46)",
    cardBorderActive: "rgba(255, 198, 232, 0.76)",
    cardGlow:
      "0 20px 50px rgba(0, 0, 0, 0.78), 0 0 30px rgba(242, 77, 204, 0.26), inset 0 1px 0 rgba(255, 228, 244, 0.22)",
    panelBg:
      "radial-gradient(ellipse 85% 42% at 50% 100%, rgba(176, 58, 126, 0.24), transparent 70%), linear-gradient(180deg, rgba(20, 10, 24, 0.96) 0%, rgba(9, 4, 13, 0.98) 100%)",
    accent: "#ff9cd8",
    accentSoft: "rgba(242, 77, 204, 0.22)",
    accentBorder: "rgba(242, 77, 204, 0.56)",
    textShadow: "0 0 28px rgba(242, 77, 204, 0.34)",
    divider:
      "linear-gradient(90deg, rgba(242, 77, 204, 0.55), rgba(255, 210, 236, 0.22), transparent)",
    starFill: "#ffd9ee",
  },
  blue: {
    backdropGlow:
      "radial-gradient(ellipse 60% 45% at 50% 52%, rgba(99, 102, 241, 0.18), transparent 72%)",
    folderBack:
      "linear-gradient(155deg, rgba(129, 140, 248, 0.32) 0%, rgba(79, 70, 229, 0.25) 55%, rgba(44, 28, 106, 0.38) 100%)",
    folderFront:
      "linear-gradient(155deg, rgba(208, 216, 255, 0.26) 0%, rgba(112, 118, 248, 0.24) 38%, rgba(68, 42, 168, 0.32) 100%)",
    folderBorder: "rgba(208, 218, 255, 0.48)",
    folderShadow:
      "0 34px 90px rgba(0, 0, 0, 0.74), 0 0 60px rgba(99, 102, 241, 0.24), inset 0 1.5px 0 rgba(232, 238, 255, 0.55), inset 0 -18px 40px rgba(32, 22, 86, 0.40)",
    folderTabBg:
      "linear-gradient(180deg, rgba(199, 210, 254, 0.36) 0%, rgba(99, 102, 241, 0.28) 100%)",
    cardBg:
      "radial-gradient(ellipse 92% 48% at 50% 96%, rgba(112, 78, 218, 0.46), transparent 74%), linear-gradient(180deg, rgba(16, 13, 34, 0.97) 0%, rgba(8, 6, 18, 0.99) 68%, rgba(22, 14, 42, 0.98) 100%)",
    cardBorder: "rgba(156, 148, 248, 0.46)",
    cardBorderActive: "rgba(212, 216, 255, 0.78)",
    cardGlow:
      "0 20px 50px rgba(0, 0, 0, 0.78), 0 0 30px rgba(99, 102, 241, 0.28), inset 0 1px 0 rgba(224, 231, 255, 0.22)",
    panelBg:
      "radial-gradient(ellipse 85% 42% at 50% 100%, rgba(99, 102, 241, 0.24), transparent 70%), linear-gradient(180deg, rgba(13, 12, 34, 0.96) 0%, rgba(6, 5, 18, 0.98) 100%)",
    accent: "#a5b4fc",
    accentSoft: "rgba(99, 102, 241, 0.24)",
    accentBorder: "rgba(129, 140, 248, 0.58)",
    textShadow: "0 0 28px rgba(99, 102, 241, 0.36)",
    divider:
      "linear-gradient(90deg, rgba(129, 140, 248, 0.58), rgba(168, 85, 247, 0.24), transparent)",
    starFill: "#e0e7ff",
  },
} as const;

const FAN_SLOTS = [
  { angle: -18, tx: -34, ty: 16, z: 10 },
  { angle: -6, tx: -11, ty: -10, z: 20 },
  { angle: 6, tx: 11, ty: -10, z: 20 },
  { angle: 18, tx: 34, ty: 16, z: 10 },
] as const;

function FileIcon({ id, color }: { id: FolderTabId; color: string }) {
  if (id === "ABOUT") {
    return (
      <svg className="h-5 w-5 sm:h-6 sm:w-6" style={{ color }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 16v-4M12 8h.01" />
      </svg>
    );
  }
  if (id === "FORMAT") {
    return (
      <svg className="h-5 w-5 sm:h-6 sm:w-6" style={{ color }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="4" rx="1" />
        <rect x="3" y="10" width="13" height="4" rx="1" />
        <rect x="3" y="16" width="18" height="4" rx="1" />
      </svg>
    );
  }
  if (id === "RULES") {
    return (
      <svg className="h-5 w-5 sm:h-6 sm:w-6" style={{ color }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 5h11M9 12h11M9 19h11" />
        <path d="m4 5 1 1 2-2M4 12l1 1 2-2M4 19l1 1 2-2" />
      </svg>
    );
  }
  return (
    <svg className="h-5 w-5 sm:h-6 sm:w-6" style={{ color }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

export default function GlassFolderModal({
  variant,
  titleId,
  folderLabel,
  title,
  category,
  fee,
  files,
  onClose,
}: GlassFolderModalProps) {
  const [openTab, setOpenTab] = useState<FolderTabId | null>(null);
  const [hoveredTab, setHoveredTab] = useState<FolderTabId | null>(null);
  const theme = THEMES[variant];

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      const match = files.find((f) => f.keyNum === event.key);
      if (match) {
        setOpenTab(match.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [files, onClose]);

  const activeFile = openTab ? files.find((f) => f.id === openTab) ?? null : null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#040108]/84 p-3 backdrop-blur-lg sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      style={{
        fontFamily: "var(--font-josefin-sans), sans-serif",
        backgroundImage: theme.backdropGlow,
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {!activeFile ? (
        /* ================= STAGE 1: TRANSLUCENT GLASS FOLDER WITH FANNED FILES ================= */
        <div
          className="glass-folder-enter relative flex w-full max-w-[540px] flex-col items-center justify-center"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          {/* 3D Translucent Glass Folder Assembly */}
          <div
            className="relative h-[320px] w-full max-w-[300px] sm:h-[385px] sm:max-w-[350px]"
            style={{ perspective: "1200px" }}
          >
            {/* Folder Back Plate + Top-Left Folder Tab */}
            <div
              className="absolute inset-x-0 bottom-0 h-[218px] rounded-[26px] border backdrop-blur-md sm:h-[262px] sm:rounded-[32px]"
              style={{
                background: theme.folderBack,
                borderColor: theme.folderBorder,
                boxShadow: theme.folderShadow,
              }}
            >
              {/* Folder Tab */}
              <div
                className="absolute -top-[26px] left-6 flex h-[28px] items-center rounded-t-2xl border border-b-0 px-4 backdrop-blur-md sm:-top-[30px] sm:left-7 sm:h-[32px] sm:px-5"
                style={{
                  background: theme.folderTabBg,
                  borderColor: theme.folderBorder,
                }}
              >
                <span className="text-[9px] font-medium uppercase tracking-[0.24em] text-white/90 sm:text-[10px]">
                  {folderLabel}
                </span>
              </div>
            </div>

            {/* Fanned Interactive File Cards tucked inside the folder */}
            <div className="absolute inset-x-0 bottom-[82px] flex h-[240px] items-end justify-center sm:bottom-[102px] sm:h-[290px]">
              {files.slice(0, 4).map((file, idx) => {
                const slot = FAN_SLOTS[idx] ?? FAN_SLOTS[0];
                const isHovered = hoveredTab === file.id;
                const translateY = isHovered ? slot.ty - 36 : slot.ty;
                const scale = isHovered ? 1.07 : 1;
                const angle = isHovered ? slot.angle * 0.45 : slot.angle;

                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setOpenTab(file.id)}
                    onMouseEnter={() => setHoveredTab(file.id)}
                    onMouseLeave={() => setHoveredTab(null)}
                    onFocus={() => setHoveredTab(file.id)}
                    onBlur={() => setHoveredTab(null)}
                    aria-label={`Open ${file.label} file`}
                    className="group absolute flex h-[176px] w-[98px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-2.5 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none sm:h-[222px] sm:w-[122px] sm:rounded-[20px] sm:p-3.5"
                    style={{
                      transform: `translate3d(${slot.tx * 2.0}%, ${translateY}px, ${isHovered ? 40 : 0}px) rotate(${angle}deg) scale(${scale})`,
                      zIndex: isHovered ? 35 : slot.z,
                      background: theme.cardBg,
                      borderColor: isHovered ? theme.cardBorderActive : theme.cardBorder,
                      boxShadow: theme.cardGlow,
                    }}
                  >
                    {/* File header row */}
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className="text-[9px] font-semibold tracking-[0.2em] sm:text-[10px]"
                          style={{ color: theme.accent }}
                        >
                          0{idx + 1}
                        </span>
                        <FileIcon id={file.id} color={theme.accent} />
                      </div>
                      <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white sm:mt-3 sm:text-sm">
                        {file.label}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[9px] leading-snug text-white/60 sm:text-[10px]">
                        {file.subtitle}
                      </p>
                    </div>

                    {/* Decorative mini document lines inside each file card */}
                    <div className="space-y-1.5 opacity-60">
                      <span className="block h-1 w-full rounded-full bg-white/25" />
                      <span className="block h-1 w-3/4 rounded-full bg-white/15" />
                      <span className="block h-1 w-1/2 rounded-full bg-white/10" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Translucent Frosted Glass Front Flap (tilted slightly open) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex h-[178px] flex-col justify-end overflow-hidden rounded-[26px] border p-5 backdrop-blur-md sm:h-[214px] sm:rounded-[32px] sm:p-7"
              style={{
                background: theme.folderFront,
                borderColor: theme.folderBorder,
                boxShadow:
                  "0 26px 70px rgba(0, 0, 0, 0.55), inset 0 2px 0 rgba(255, 255, 255, 0.52), inset 0 -24px 48px rgba(0, 0, 0, 0.25)",
                transform: "perspective(900px) rotateX(-16deg)",
                transformOrigin: "bottom center",
              }}
            >
              {/* Diagonal glass specular reflection */}
              <span
                className="pointer-events-none absolute -left-12 -top-12 h-40 w-[135%] -rotate-12 opacity-40"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.04) 65%, transparent 100%)",
                }}
              />

              {/* Item name, category & registration fee stamped on the glass front */}
              <div className="relative z-10 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p
                    className="truncate text-[10px] uppercase tracking-[0.2em] sm:text-[11px]"
                    style={{ color: theme.accent }}
                  >
                    {category}
                  </p>
                  <h2
                    id={titleId}
                    className="mt-0.5 truncate text-lg font-semibold uppercase tracking-[0.05em] text-white sm:text-2xl"
                    style={{
                      fontFamily: "var(--font-urbanist), sans-serif",
                      textShadow: theme.textShadow,
                    }}
                  >
                    {title}
                  </h2>
                  <p className="mt-1 truncate text-[11px] tracking-[0.12em] text-white/80 sm:text-xs">
                    Reg. Fee: {fee}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================= STAGE 2: OPENED FILE CARD CONTENT ================= */
        <div
          className="glass-file-open relative flex h-[min(590px,86svh)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border"
          style={{
            background: theme.panelBg,
            borderColor: theme.cardBorderActive,
            boxShadow: theme.folderShadow,
          }}
        >
          {/* Top-right cross to close the opened file card back to the folder */}
          <button
            type="button"
            onClick={() => setOpenTab(null)}
            aria-label="Close file card"
            className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/[0.08] text-white/85 backdrop-blur-md transition hover:scale-105 hover:bg-white/[0.16] hover:text-white sm:right-6 sm:top-5"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>

          {/* Active File Card Body */}
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Subtle watermark */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-6 right-6 select-none text-5xl font-bold uppercase tracking-[0.16em] text-white/[0.03] sm:text-7xl"
            >
              {activeFile.label}
            </span>

            <div className="relative z-10 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.2em]"
                  style={{
                    color: theme.accent,
                    borderColor: theme.accentBorder,
                    background: theme.accentSoft,
                  }}
                >
                  <FileIcon id={activeFile.id} color={theme.accent} />
                  <span>{activeFile.label}</span>
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-white/55">
                  {category}
                </span>
              </div>

              <h2
                id={titleId}
                className="mt-3 text-3xl font-semibold uppercase tracking-[0.06em] text-white sm:text-4xl"
                style={{
                  fontFamily: "var(--font-urbanist), sans-serif",
                  textShadow: theme.textShadow,
                }}
              >
                {title}
              </h2>

              <div
                className="my-4 h-px w-full"
                style={{ background: theme.divider }}
              />

              <div key={activeFile.id} className="card-page-unfold">
                {activeFile.content}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
