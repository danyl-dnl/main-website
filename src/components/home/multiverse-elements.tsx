"use client";

import { useState } from "react";

interface ElementPulse {
  id: string;
  key: number;
}

export function MultiversePlanets({ active }: { active: boolean }) {
  const [pulse, setPulse] = useState<ElementPulse | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  if (!active) return null;

  const triggerPulse = (id: string) => {
    setPulse({ id, key: Date.now() });
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    >
      {/* Constellation & subtle gravity-arc geometry linking the multiverse */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        fill="none"
      >
        <defs>
          <linearGradient id="mv-arc-pink" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f24dcc" stopOpacity="0" />
            <stop offset="50%" stopColor="#ff9cd8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mv-arc-blue" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
            <stop offset="50%" stopColor="#818cf8" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#d98ab4" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Wide elliptical multiverse trajectory arcs */}
        <ellipse
          cx="800"
          cy="450"
          rx="620"
          ry="290"
          transform="rotate(-14 800 450)"
          stroke="url(#mv-arc-pink)"
          strokeWidth="1"
          strokeDasharray="4 10"
        />
        <ellipse
          cx="800"
          cy="450"
          rx="540"
          ry="340"
          transform="rotate(16 800 450)"
          stroke="url(#mv-arc-blue)"
          strokeWidth="1"
          strokeDasharray="2 12"
        />

        {/* Upper-left constellation cluster (Competitions pink) */}
        <polyline
          points="150,180 235,130 330,175 290,260"
          stroke="#d98ab4"
          strokeOpacity="0.22"
          strokeWidth="0.9"
          strokeDasharray="3 5"
        />
        <circle cx="150" cy="180" r="2.2" fill="#ffdeee" opacity="0.6" />
        <circle cx="235" cy="130" r="2.6" fill="#f24dcc" opacity="0.7" />
        <circle cx="330" cy="175" r="1.9" fill="#ff9cd8" opacity="0.55" />
        <circle cx="290" cy="260" r="2.1" fill="#818cf8" opacity="0.55" />

        {/* Lower-right constellation cluster (Events blue) */}
        <polyline
          points="1260,640 1345,575 1440,615"
          stroke="#818cf8"
          strokeOpacity="0.24"
          strokeWidth="0.9"
          strokeDasharray="3 5"
        />
        <circle cx="1260" cy="640" r="2.2" fill="#a5b4fc" opacity="0.6" />
        <circle cx="1345" cy="575" r="2.6" fill="#6366f1" opacity="0.75" />
        <circle cx="1440" cy="615" r="2.0" fill="#ff9cd8" opacity="0.5" />
      </svg>

      {/* Upper-Right Rotating Spiral Galaxy (Events Blue Arms + Competitions Pink Core) */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Interact with blue-pink spiral galaxy"
        onClick={() => triggerPulse("galaxyUR")}
        onMouseEnter={() => setHovered("galaxyUR")}
        onMouseLeave={() => setHovered(null)}
        className="pointer-events-auto multiverse-planet-drift-b absolute right-[clamp(2%,7vw,11%)] top-[clamp(11%,14svh,18%)] h-[clamp(112px,15vw,210px)] w-[clamp(112px,15vw,210px)] cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none"
        style={{
          translate: "calc(var(--px, 0) * -18px) calc(var(--py, 0) * -11px)",
          transition: "transform 400ms cubic-bezier(0.22, 1, 0.36, 1)",
          transform: hovered === "galaxyUR" ? "scale(1.08)" : "scale(1)",
        }}
      >
        <svg viewBox="0 0 240 240" className="h-full w-full overflow-visible" fill="none">
          <defs>
            <radialGradient id="mv-gal-ur-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffdeee" stopOpacity="0.92" />
              <stop offset="16%" stopColor="#f24dcc" stopOpacity="0.55" />
              <stop offset="44%" stopColor="#6366f1" stopOpacity="0.30" />
              <stop offset="76%" stopColor="#818cf8" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mv-gal-arm-b1" x1="20" y1="40" x2="220" y2="200" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a5b4fc" stopOpacity="0" />
              <stop offset="40%" stopColor="#818cf8" stopOpacity="0.82" />
              <stop offset="72%" stopColor="#f24dcc" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ffdeee" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="mv-gal-arm-b2" x1="220" y1="190" x2="30" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
              <stop offset="45%" stopColor="#818cf8" stopOpacity="0.75" />
              <stop offset="80%" stopColor="#d98ab4" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ff9cd8" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Tilted 3D perspective wrapper */}
          <g transform="translate(120 120) rotate(-22) scale(1 0.56) translate(-120 -120)">
            <circle cx="120" cy="120" r="108" fill="url(#mv-gal-ur-halo)" />

            <g className="multiverse-galaxy-spin">
              {/* Primary swirling spiral arms */}
              <path
                d="M120 120 C 138 98, 174 84, 198 106 C 222 128, 212 174, 166 196 C 128 214, 72 202, 46 164"
                stroke="url(#mv-gal-arm-b1)"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.72"
              />
              <path
                d="M120 120 C 102 142, 66 156, 42 134 C 18 112, 28 66, 74 44 C 112 26, 168 38, 194 76"
                stroke="url(#mv-gal-arm-b2)"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.72"
              />
              {/* Delicate secondary wispy arms */}
              <path
                d="M120 120 C 148 112, 188 126, 186 158 C 184 184, 146 206, 98 194"
                stroke="#a5b4fc"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="6 4"
                opacity="0.65"
              />
              <path
                d="M120 120 C 92 128, 52 114, 54 82 C 56 56, 94 34, 142 46"
                stroke="#ff9cd8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="5 4"
                opacity="0.65"
              />
              {/* Star clusters along arms */}
              <circle cx="176" cy="96" r="2.4" fill="#a5b4fc" />
              <circle cx="188" cy="158" r="2" fill="#f24dcc" />
              <circle cx="64" cy="146" r="2.2" fill="#c7d2fe" />
              <circle cx="82" cy="52" r="2.4" fill="#ff9cd8" />
              <circle cx="144" cy="192" r="1.8" fill="#818cf8" />
            </g>

            {/* Bright galactic nucleus */}
            <circle cx="120" cy="120" r="15" fill="#f24dcc" opacity="0.52" />
            <circle cx="120" cy="120" r="7.5" fill="#ffdeee" opacity="0.95" />
          </g>

          {pulse?.id === "galaxyUR" && (
            <circle
              key={pulse.key}
              cx="120"
              cy="120"
              r="52"
              stroke="#818cf8"
              strokeWidth="2.2"
              className="multiverse-planet-pulse"
            />
          )}
        </svg>
      </button>

      {/* Lower-Right Rotating Spiral Galaxy (Competitions Pink Arms + Events Blue Halo) */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Interact with pink-blue spiral galaxy"
        onClick={() => triggerPulse("galaxyLL")}
        onMouseEnter={() => setHovered("galaxyLL")}
        onMouseLeave={() => setHovered(null)}
        className="pointer-events-auto multiverse-planet-drift-c absolute bottom-[clamp(6%,11svh,16%)] right-[clamp(2%,7vw,12%)] h-[clamp(96px,13.5vw,190px)] w-[clamp(96px,13.5vw,190px)] cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none"
        style={{
          translate: "calc(var(--px, 0) * -20px) calc(var(--py, 0) * -12px)",
          transition: "transform 400ms cubic-bezier(0.22, 1, 0.36, 1)",
          transform: hovered === "galaxyLL" ? "scale(1.08)" : "scale(1)",
        }}
      >
        <svg viewBox="0 0 240 240" className="h-full w-full overflow-visible" fill="none">
          <defs>
            <radialGradient id="mv-gal-ll-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffdeee" stopOpacity="0.9" />
              <stop offset="18%" stopColor="#f24dcc" stopOpacity="0.54" />
              <stop offset="48%" stopColor="#a24476" stopOpacity="0.28" />
              <stop offset="78%" stopColor="#6366f1" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mv-gal-arm-p1" x1="25" y1="50" x2="215" y2="195" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f24dcc" stopOpacity="0" />
              <stop offset="42%" stopColor="#ff9cd8" stopOpacity="0.82" />
              <stop offset="76%" stopColor="#818cf8" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#ffdeee" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          <g transform="translate(120 120) rotate(26) scale(1 0.54) translate(-120 -120)">
            <circle cx="120" cy="120" r="106" fill="url(#mv-gal-ll-halo)" />

            <g className="multiverse-galaxy-spin-rev">
              <path
                d="M120 120 C 146 102, 184 96, 198 124 C 212 152, 186 190, 140 198 C 98 206, 56 184, 42 146"
                stroke="url(#mv-gal-arm-p1)"
                strokeWidth="6.5"
                strokeLinecap="round"
                opacity="0.74"
              />
              <path
                d="M120 120 C 94 138, 56 144, 42 116 C 28 88, 54 50, 100 42 C 142 34, 184 56, 198 94"
                stroke="url(#mv-gal-arm-p1)"
                strokeWidth="6.5"
                strokeLinecap="round"
                opacity="0.74"
              />
              <path
                d="M120 120 C 132 148, 114 186, 78 182"
                stroke="#818cf8"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="4 4"
                opacity="0.68"
              />
              <path
                d="M120 120 C 108 92, 126 54, 162 58"
                stroke="#d98ab4"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="4 4"
                opacity="0.68"
              />
              <circle cx="186" cy="134" r="2.2" fill="#ff9cd8" />
              <circle cx="64" cy="108" r="2.4" fill="#a5b4fc" />
              <circle cx="136" cy="48" r="2" fill="#ffdeee" />
              <circle cx="104" cy="192" r="2.1" fill="#f24dcc" />
            </g>

            <circle cx="120" cy="120" r="14" fill="#818cf8" opacity="0.45" />
            <circle cx="120" cy="120" r="7" fill="#ffdeee" opacity="0.95" />
          </g>

          {pulse?.id === "galaxyLL" && (
            <circle
              key={pulse.key}
              cx="120"
              cy="120"
              r="50"
              stroke="#f24dcc"
              strokeWidth="2.2"
              className="multiverse-planet-pulse"
            />
          )}
        </svg>
      </button>

      {/* Left Hero Ringed Planet (Exact Competitions Pink + Events Indigo-Blue) */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Interact with ringed planet"
        onClick={() => triggerPulse("saturn")}
        onMouseEnter={() => setHovered("saturn")}
        onMouseLeave={() => setHovered(null)}
        className="pointer-events-auto multiverse-planet-drift-a absolute left-[clamp(-20px,2vw,4.5%)] top-[clamp(11%,14svh,18%)] h-[clamp(92px,13.5vw,190px)] w-[clamp(92px,13.5vw,190px)] cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none"
        style={{
          translate: "calc(var(--px, 0) * -28px) calc(var(--py, 0) * -16px)",
          transition: "transform 350ms cubic-bezier(0.22, 1, 0.36, 1)",
          transform: hovered === "saturn" ? "scale(1.07)" : "scale(1)",
        }}
      >
        <svg viewBox="0 0 280 280" className="h-full w-full overflow-visible" fill="none">
          <defs>
            <radialGradient id="mp-saturn-body" cx="68%" cy="46%" r="64%">
              <stop offset="0%" stopColor="#ffdeee" />
              <stop offset="18%" stopColor="#f24dcc" />
              <stop offset="46%" stopColor="#6366f1" />
              <stop offset="76%" stopColor="#120b24" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
            <linearGradient id="mp-saturn-ring" x1="0" y1="140" x2="280" y2="140" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818cf8" stopOpacity="0.14" />
              <stop offset="22%" stopColor="#a5b4fc" stopOpacity="0.68" />
              <stop offset="50%" stopColor="#ffd9ee" stopOpacity="0.92" />
              <stop offset="78%" stopColor="#f24dcc" stopOpacity="0.66" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.12" />
            </linearGradient>
            <clipPath id="mp-saturn-clip">
              <circle cx="140" cy="140" r="68" />
            </clipPath>
            <radialGradient id="mp-saturn-halo" cx="50%" cy="50%" r="50%">
              <stop offset="55%" stopColor="#f24dcc" stopOpacity="0.24" />
              <stop offset="78%" stopColor="#6366f1" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="140" cy="140" r="110" fill="url(#mp-saturn-halo)" />

          {/* Back half of tilted ring */}
          <g transform="rotate(-18 140 140)">
            <path
              d="M 16 140 A 124 30 0 0 1 264 140"
              stroke="url(#mp-saturn-ring)"
              strokeWidth="11"
              strokeOpacity="0.45"
            />
            <path
              d="M 28 140 A 112 24 0 0 1 252 140"
              stroke="#ffd9ee"
              strokeWidth="1.4"
              strokeOpacity="0.45"
            />
          </g>

          {/* Shaded planet sphere with pink/blue cloud bands */}
          <circle cx="140" cy="140" r="68" fill="url(#mp-saturn-body)" />
          <g clipPath="url(#mp-saturn-clip)" opacity="0.52">
            <ellipse cx="148" cy="112" rx="76" ry="11" fill="#ff9cd8" opacity="0.4" />
            <ellipse cx="142" cy="134" rx="82" ry="9" fill="#818cf8" opacity="0.5" />
            <ellipse cx="136" cy="156" rx="80" ry="12" fill="#f24dcc" opacity="0.34" />
            <ellipse cx="144" cy="176" rx="70" ry="9" fill="#6366f1" opacity="0.46" />
          </g>
          <circle
            cx="140"
            cy="140"
            r="67.5"
            stroke="url(#mp-saturn-ring)"
            strokeWidth="1.8"
            opacity="0.72"
          />

          {/* Front half of tilted ring */}
          <g transform="rotate(-18 140 140)">
            <path
              d="M 16 140 A 124 30 0 0 0 264 140"
              stroke="url(#mp-saturn-ring)"
              strokeWidth="12"
              strokeOpacity="0.78"
            />
            <path
              d="M 28 140 A 112 24 0 0 0 252 140"
              stroke="#ffdeee"
              strokeWidth="1.6"
              strokeOpacity="0.88"
            />
            <path
              d="M 4 140 A 136 35 0 0 0 276 140"
              stroke="#a5b4fc"
              strokeWidth="1.1"
              strokeOpacity="0.42"
            />
          </g>

          {pulse?.id === "saturn" && (
            <circle
              key={pulse.key}
              cx="140"
              cy="140"
              r="68"
              stroke="#ff9cd8"
              strokeWidth="2.4"
              className="multiverse-planet-pulse"
            />
          )}
        </svg>
      </button>

      {/* Upper-Left Competitions Pink Planet with orbiting mini moon */}
      <div
        className="multiverse-planet-drift-b absolute left-[clamp(14%,22vw,24%)] top-[clamp(12%,16svh,19%)] h-[clamp(38px,4.8vw,66px)] w-[clamp(38px,4.8vw,66px)]"
        style={{
          translate: "calc(var(--px, 0) * -14px) calc(var(--py, 0) * -9px)",
        }}
      >
        <svg viewBox="0 0 90 90" className="h-full w-full overflow-visible">
          <defs>
            <radialGradient id="mp-moon-ul" cx="72%" cy="66%" r="65%">
              <stop offset="0%" stopColor="#ffdeee" />
              <stop offset="28%" stopColor="#f24dcc" />
              <stop offset="68%" stopColor="#3b1236" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
          </defs>
          <circle cx="45" cy="45" r="36" fill="#f24dcc" opacity="0.16" />
          <circle cx="45" cy="45" r="22" fill="url(#mp-moon-ul)" />
          <circle cx="45" cy="45" r="22" stroke="#ff9cd8" strokeWidth="1" strokeOpacity="0.45" fill="none" />
          {/* Orbiting micro satellite moon */}
          <ellipse cx="45" cy="45" rx="34" ry="11" transform="rotate(-20 45 45)" stroke="#d98ab4" strokeOpacity="0.32" strokeWidth="0.9" fill="none" />
          <circle cx="76" cy="34" r="3.4" fill="#a5b4fc" />
        </svg>
      </div>

      {/* Upper-Center-Right Events Indigo-Blue Ringed Planet */}
      <div
        className="multiverse-planet-drift-c absolute right-[clamp(22%,26vw,30%)] top-[clamp(13%,18svh,22%)] h-[clamp(28px,3.8vw,52px)] w-[clamp(28px,3.8vw,52px)]"
        style={{
          translate: "calc(var(--px, 0) * -12px) calc(var(--py, 0) * -8px)",
        }}
      >
        <svg viewBox="0 0 80 80" className="h-full w-full overflow-visible">
          <defs>
            <radialGradient id="mp-moon-ur" cx="30%" cy="66%" r="68%">
              <stop offset="0%" stopColor="#e0dcff" />
              <stop offset="32%" stopColor="#818cf8" />
              <stop offset="70%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
          </defs>
          <circle cx="40" cy="40" r="30" fill="#6366f1" opacity="0.16" />
          <circle cx="40" cy="40" r="17" fill="url(#mp-moon-ur)" />
          <ellipse cx="40" cy="40" rx="28" ry="7" transform="rotate(22 40 40)" stroke="#a5b4fc" strokeOpacity="0.65" strokeWidth="1.2" fill="none" />
        </svg>
      </div>

      {/* Floating Geometric Multiverse Shards / Asteroids (Pink & Blue) */}
      <div
        className="multiverse-asteroid-float absolute left-[clamp(10%,15vw,19%)] top-[clamp(34%,39svh,44%)] h-8 w-8 opacity-75"
        style={{ translate: "calc(var(--px, 0) * -16px) calc(var(--py, 0) * -10px)" }}
      >
        <svg viewBox="0 0 40 40" className="h-full w-full overflow-visible" fill="none">
          <polygon points="20,4 34,16 26,35 9,28" fill="#180a22" stroke="#f24dcc" strokeWidth="1.2" />
          <polygon points="20,4 34,16 18,20" fill="#f24dcc" fillOpacity="0.28" />
        </svg>
      </div>
      <div
        className="multiverse-asteroid-float absolute right-[clamp(16%,21vw,25%)] top-[clamp(54%,59svh,63%)] h-7 w-7 opacity-75"
        style={{
          animationDelay: "-3.4s",
          translate: "calc(var(--px, 0) * -15px) calc(var(--py, 0) * -10px)",
        }}
      >
        <svg viewBox="0 0 40 40" className="h-full w-full overflow-visible" fill="none">
          <polygon points="18,3 35,14 28,33 10,30 6,14" fill="#0d0e28" stroke="#818cf8" strokeWidth="1.2" />
          <polygon points="18,3 35,14 20,19" fill="#818cf8" fillOpacity="0.32" />
        </svg>
      </div>

      {/* Mid-Right Glowing Rose-Pink Moon */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Interact with rose moon"
        onClick={() => triggerPulse("moonR")}
        onMouseEnter={() => setHovered("moonR")}
        onMouseLeave={() => setHovered(null)}
        className="pointer-events-auto multiverse-planet-drift-b absolute right-[clamp(14%,18vw,22%)] top-[clamp(42%,48svh,52%)] h-[clamp(32px,4.2vw,56px)] w-[clamp(32px,4.2vw,56px)] cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none"
        style={{
          translate: "calc(var(--px, 0) * -22px) calc(var(--py, 0) * -12px)",
          transition: "transform 300ms ease",
          transform: hovered === "moonR" ? "scale(1.1)" : "scale(1)",
        }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
          <defs>
            <radialGradient id="mp-moon-mr" cx="26%" cy="44%" r="68%">
              <stop offset="0%" stopColor="#ffdeee" />
              <stop offset="28%" stopColor="#d98ab4" />
              <stop offset="65%" stopColor="#a24476" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="44" fill="#f24dcc" opacity="0.16" />
          <circle cx="50" cy="50" r="29" fill="url(#mp-moon-mr)" />
          {pulse?.id === "moonR" && (
            <circle
              key={pulse.key}
              cx="50"
              cy="50"
              r="29"
              stroke="#a5b4fc"
              strokeWidth="2.2"
              className="multiverse-planet-pulse"
            />
          )}
        </svg>
      </button>

      {/* Mid-Right Crescent Planet in Outer Space (Events Blue + Competitions Pink) */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Interact with horizon planet"
        onClick={() => triggerPulse("giant")}
        onMouseEnter={() => setHovered("giant")}
        onMouseLeave={() => setHovered(null)}
        className="pointer-events-auto multiverse-planet-drift-a absolute -right-[clamp(48px,4vw,95px)] top-[clamp(28%,36svh,44%)] h-[clamp(140px,21vw,285px)] w-[clamp(140px,21vw,285px)] cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none"
        style={{
          translate: "calc(var(--px, 0) * -36px) calc(var(--py, 0) * -20px)",
          transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          transform: hovered === "giant" ? "scale(1.03)" : "scale(1)",
        }}
      >
        <svg viewBox="0 0 420 420" className="h-full w-full overflow-visible" fill="none">
          <defs>
            <radialGradient id="mp-giant-body" cx="22%" cy="22%" r="72%">
              <stop offset="0%" stopColor="#e0dcff" />
              <stop offset="12%" stopColor="#d98ab4" />
              <stop offset="30%" stopColor="#6366f1" />
              <stop offset="56%" stopColor="#140f2c" />
              <stop offset="86%" stopColor="#04020a" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
            <radialGradient id="mp-giant-glow" cx="24%" cy="24%" r="60%">
              <stop offset="0%" stopColor="#ff9cd8" stopOpacity="0.42" />
              <stop offset="42%" stopColor="#818cf8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mp-giant-rim" x1="40" y1="60" x2="290" y2="290" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffdeee" stopOpacity="0.95" />
              <stop offset="36%" stopColor="#f24dcc" stopOpacity="0.65" />
              <stop offset="76%" stopColor="#818cf8" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </linearGradient>
            <clipPath id="mp-giant-clip">
              <circle cx="210" cy="210" r="172" />
            </clipPath>
          </defs>

          <circle cx="210" cy="210" r="210" fill="url(#mp-giant-glow)" />
          <circle cx="210" cy="210" r="172" fill="url(#mp-giant-body)" />

          <g clipPath="url(#mp-giant-clip)" opacity="0.34">
            <ellipse cx="155" cy="128" rx="190" ry="26" transform="rotate(-22 155 128)" fill="#f24dcc" opacity="0.38" />
            <ellipse cx="170" cy="168" rx="200" ry="22" transform="rotate(-22 170 168)" fill="#818cf8" opacity="0.38" />
            <ellipse cx="185" cy="208" rx="210" ry="28" transform="rotate(-22 185 208)" fill="#6366f1" opacity="0.24" />
          </g>

          <circle cx="210" cy="210" r="171.5" stroke="url(#mp-giant-rim)" strokeWidth="2.6" />

          {pulse?.id === "giant" && (
            <circle
              key={pulse.key}
              cx="210"
              cy="210"
              r="172"
              stroke="#a5b4fc"
              strokeWidth="3"
              className="multiverse-planet-pulse"
            />
          )}
        </svg>
      </button>
    </div>
  );
}

/**
 * Interwoven double tilted orbital rings wrapping behind and in front of the EXCEL wordmark
 * in Competitions pink and Events blue, with an orbiting star and indigo comet node.
 */
export function WordmarkOrbitRings({ layer }: { layer: "back" | "front" }) {
  const isFront = layer === "front";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 860 320"
      fill="none"
      className="pointer-events-none absolute left-1/2 top-1/2 h-[220%] w-[158%] -translate-x-1/2 -translate-y-1/2 overflow-visible"
      style={{ zIndex: isFront ? 3 : 1 }}
    >
      <defs>
        <linearGradient id={`orbit-pink-${layer}`} x1="60" y1="220" x2="800" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.18" />
          <stop offset="38%" stopColor="#ff9cd8" stopOpacity="0.88" />
          <stop offset="68%" stopColor="#ffd9ee" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#f24dcc" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={`orbit-blue-${layer}`} x1="80" y1="80" x2="780" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818cf8" stopOpacity="0.18" />
          <stop offset="42%" stopColor="#a5b4fc" stopOpacity="0.74" />
          <stop offset="76%" stopColor="#6366f1" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0.14" />
        </linearGradient>
        <filter id={`orbit-glow-${layer}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Primary Competitions pink tilted orbit */}
      <g transform="rotate(-11 430 160)">
        {isFront ? (
          <path
            d="M 55 160 A 375 88 0 0 0 805 160"
            stroke={`url(#orbit-pink-${layer})`}
            strokeWidth="2.1"
            filter={`url(#orbit-glow-${layer})`}
          />
        ) : (
          <path
            d="M 55 160 A 375 88 0 0 1 805 160"
            stroke={`url(#orbit-pink-${layer})`}
            strokeWidth="1.6"
            strokeOpacity="0.62"
          />
        )}
      </g>

      {/* Secondary Events indigo-blue counter-tilted orbit */}
      <g transform="rotate(9 430 160)">
        {isFront ? (
          <path
            d="M 95 160 A 335 72 0 0 0 765 160"
            stroke={`url(#orbit-blue-${layer})`}
            strokeWidth="1.5"
            strokeOpacity="0.78"
          />
        ) : (
          <path
            d="M 95 160 A 335 72 0 0 1 765 160"
            stroke={`url(#orbit-blue-${layer})`}
            strokeWidth="1.35"
            strokeOpacity="0.48"
          />
        )}
      </g>

      {/* Orbiting glowing 4-point chrome-pink star */}
      {isFront && (
        <g transform="rotate(-11 430 160)">
          <g filter="url(#orbit-glow-front)">
            <animateMotion
              dur="10.5s"
              repeatCount="indefinite"
              path="M 55 160 A 375 88 0 0 0 805 160 A 375 88 0 0 0 55 160"
            />
            <path
              d="M 0 -13 C 1.8 -3.4 3.4 -1.8 13 0 C 3.4 1.8 1.8 3.4 0 13 C -1.8 3.4 -3.4 1.8 -13 0 C -3.4 -1.8 -1.8 -3.4 0 -13 Z"
              fill="#ffdeee"
            />
          </g>
        </g>
      )}

      {/* Orbiting Events indigo comet dot */}
      {isFront && (
        <g transform="rotate(9 430 160)">
          <g filter="url(#orbit-glow-front)">
            <animateMotion
              dur="13.5s"
              begin="-4s"
              repeatCount="indefinite"
              path="M 765 160 A 335 72 0 0 0 95 160 A 335 72 0 0 0 765 160"
            />
            <circle cx="0" cy="0" r="4.8" fill="#e0dcff" />
            <circle cx="0" cy="0" r="9.5" fill="#818cf8" opacity="0.36" />
          </g>
        </g>
      )}
    </svg>
  );
}
