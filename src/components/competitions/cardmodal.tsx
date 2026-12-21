"use client";

import { useEffect, useState } from "react";
import { COMPETITION_DETAILS_DUMMY, type CompetitionItem } from "../../data/competitions";

type ModalTab = "ABOUT" | "FORMAT" | "RULES" | "CONTACT";

const TABS: Array<{ id: ModalTab; keyNum: string }> = [
  { id: "ABOUT", keyNum: "1" },
  { id: "FORMAT", keyNum: "2" },
  { id: "RULES", keyNum: "3" },
  { id: "CONTACT", keyNum: "4" },
];

export default function CompetitionModal({
  item,
  onClose,
}: {
  item: CompetitionItem;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<ModalTab>("ABOUT");
  const details = COMPETITION_DETAILS_DUMMY;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      const tabMatch = TABS.find((tab) => tab.keyNum === event.key);
      if (tabMatch) {
        setActiveTab(tabMatch.id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#040108]/82 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="competition-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="relative flex h-[min(560px,88svh)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border"
        style={{
          fontFamily: "var(--font-josefin-sans), sans-serif",
          background:
            "linear-gradient(180deg, rgba(16, 8, 28, 0.96) 0%, rgba(7, 3, 14, 0.98) 100%)",
          borderColor: "rgba(242, 77, 204, 0.36)",
          boxShadow:
            "0 30px 90px rgba(0, 0, 0, 0.8), 0 0 46px rgba(242, 77, 204, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
        }}
      >
        {/* Top-right cross close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close competition details"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-white/80 backdrop-blur-md transition hover:border-[#f24dcc]/65 hover:bg-[#f24dcc]/20 hover:text-white sm:right-5 sm:top-5"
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

        {/* Main split layout: left section rail + right content */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden sm:flex-row">
          {/* Left Section Rail */}
          <aside
            className="relative z-10 flex shrink-0 flex-row gap-2 overflow-x-auto border-b py-3 pl-3 pr-14 sm:w-52 sm:flex-col sm:justify-center sm:gap-2.5 sm:overflow-visible sm:border-b-0 sm:border-r sm:px-4 sm:py-6"
            style={{
              background:
                "linear-gradient(180deg, rgba(28, 13, 52, 0.90) 0%, rgba(16, 8, 30, 0.94) 100%)",
              borderColor: "rgba(242, 77, 204, 0.22)",
            }}
            role="tablist"
            aria-label="Competition sections"
          >
            {TABS.map(({ id, keyNum }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`group relative flex shrink-0 items-center justify-between overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-[11px] font-medium tracking-[0.15em] transition-all duration-300 ease-out sm:py-3 ${isActive
                      ? "border-[#f24dcc]/80 bg-[#f24dcc]/22 text-white shadow-[0_0_20px_rgba(242,77,204,0.28)] sm:w-[calc(100%+12px)] sm:pl-4 sm:pr-4"
                      : "border-white/12 bg-white/[0.04] text-white/65 hover:border-white/30 hover:bg-white/[0.07] hover:text-white sm:w-full"
                    }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full transition-all duration-300 ${isActive
                          ? "scale-125 bg-[#ffdeee] shadow-[0_0_10px_#f24dcc]"
                          : "bg-white/25 group-hover:bg-white/50"
                        }`}
                    />
                    <span>{id}</span>
                  </span>
                  <span className="ml-2 text-[9px] text-white/45">[{keyNum}]</span>
                </button>
              );
            })}
          </aside>

          {/* Right Inner Multiverse Viewport */}
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Subtle rotating orbital ring watermark */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              fill="none"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 opacity-[0.12] sm:h-[440px] sm:w-[440px]"
            >
              <ellipse
                cx="200"
                cy="200"
                rx="170"
                ry="74"
                transform="rotate(-24 200 200)"
                stroke="#f24dcc"
                strokeWidth="1.5"
              />
              <ellipse
                cx="200"
                cy="200"
                rx="170"
                ry="74"
                transform="rotate(34 200 200)"
                stroke="#818cf8"
                strokeWidth="1.2"
              />
              <circle
                cx="200"
                cy="200"
                r="112"
                stroke="#ffdeee"
                strokeWidth="0.9"
                strokeDasharray="6 10"
              />
            </svg>

            {/* Subtle EXCEL 2026 watermark */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 select-none whitespace-nowrap text-5xl font-bold tracking-[0.22em] text-white/[0.04] sm:text-6xl"
            >
              EXCEL 2026
            </span>



            {/* Active Tab Content */}
            <div className="relative z-10 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
              <h2
                id="competition-modal-title"
                className="text-3xl font-semibold uppercase tracking-[0.06em] text-white sm:text-4xl"
                style={{
                  fontFamily: "var(--font-urbanist), sans-serif",
                  textShadow: "0 0 28px rgba(242, 77, 204, 0.3)",
                }}
              >
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs tracking-[0.16em] text-[#f24dcc]/85">
                CATEGORY: {item.category}
              </p>
              <div className="my-4 h-px w-full bg-gradient-to-r from-[#f24dcc]/45 via-indigo-400/25 to-transparent" />

              <div key={activeTab} className="card-page-unfold">
                {activeTab === "ABOUT" && (
                  <div className="space-y-6">
                    <p className="max-w-3xl text-sm leading-7 text-white/80 sm:text-base">
                      {details.about}
                    </p>

                    <div
                      className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-2xl border p-5 text-sm sm:grid-cols-2 sm:p-6"
                      style={{
                        background: "rgba(18, 9, 32, 0.72)",
                        borderColor: "rgba(255, 222, 238, 0.14)",
                      }}
                    >
                      <div className="flex gap-2">
                        <span className="text-[#e7a8cf]/70">DATE:</span>
                        <span className="text-white">{item.date}, 2027</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-[#e7a8cf]/70">TIME:</span>
                        <span className="text-white">{details.time}</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-[#e7a8cf]/70">VENUE:</span>
                        <span className="text-white">{details.venue}</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-[#e7a8cf]/70">FEE:</span>
                        <span className="text-white">{details.fee}</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-[#e7a8cf]/70">PRIZE POOL:</span>
                        <span className="text-white">{item.prize}</span>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-[#e7a8cf]/70">TEAM SIZE:</span>
                        <span className="text-white">{details.teamSize}</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "FORMAT" && (
                  <div className="grid gap-3.5">
                    {details.format.map(({ phase, title, detail }) => (
                      <div
                        key={phase}
                        className="rounded-2xl border p-4 sm:p-5"
                        style={{
                          background: "rgba(18, 9, 32, 0.72)",
                          borderColor: "rgba(242, 77, 204, 0.18)",
                        }}
                      >
                        <p className="text-[11px] tracking-[0.22em] text-[#f24dcc]">
                          {phase}
                        </p>
                        <h3 className="mt-1 text-lg font-medium text-white">{title}</h3>
                        <p className="mt-1.5 text-sm leading-6 text-white/75">{detail}</p>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "RULES" && (
                  <ul className="space-y-3 text-sm leading-6 text-white/80 sm:text-base">
                    {details.rules.map((rule, idx) => (
                      <li
                        key={rule}
                        className="flex items-start gap-3 rounded-xl border px-4 py-3"
                        style={{
                          background: "rgba(18, 9, 32, 0.64)",
                          borderColor: "rgba(255, 222, 238, 0.12)",
                        }}
                      >
                        <span className="mt-0.5 text-xs font-semibold text-[#f24dcc]">
                          0{idx + 1}
                        </span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {activeTab === "CONTACT" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {details.contacts.map(({ name, role, phone }) => (
                      <div
                        key={name}
                        className="rounded-2xl border p-5"
                        style={{
                          background: "rgba(18, 9, 32, 0.72)",
                          borderColor: "rgba(129, 140, 248, 0.28)",
                        }}
                      >
                        <p className="text-[11px] uppercase tracking-[0.2em] text-indigo-300/80">
                          {role}
                        </p>
                        <h3 className="mt-1.5 text-lg font-medium text-white">{name}</h3>
                        <p className="mt-2 text-sm text-[#ff9cd8]">{phone}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>


          </div>
        </div>
      </div>
    </div>
  );
}
