import type { ReactNode } from "react";

export type CompetitionCategory = "GEN TECH" | "CS TECH" | "NON TECH" | "OTHERS";

export interface CompetitionDetails {
  code: string;
  status: string;
  date: string;
  time: string;
  venue: string;
  fee: string;
  prizePool: string;
  teamSize: string;
  about: string;
  format: Array<{ phase: string; title: string; detail: string }>;
  rules: string[];
  contacts: Array<{ name: string; role: string; phone: string }>;
  resultsMessage: string;
}

export const COMPETITION_DETAILS_DUMMY: CompetitionDetails = {
  code: "EX-013",
  status: "REGISTRATION OPEN",
  date: "January 9, 2027",
  time: "01:30 PM",
  venue: "SDPK, Media Hall",
  fee: "₹350",
  prizePool: "₹6,000",
  teamSize: "Up to 5",
  about:
    "A strategic multiverse-inspired challenge where squads acquire resources, decode cross-dimensional briefs, and build functional prototypes under tight time constraints.",
  format: [
    {
      phase: "PHASE 01",
      title: "Portal Briefing & Prelims",
      detail:
        "Teams receive the mission brief and clear a rapid-fire strategy round to unlock their build coordinates.",
    },
    {
      phase: "PHASE 02",
      title: "Bidding & Core Build",
      detail:
        "Qualified squads bid for limited modules and assemble a working solution within the allotted window.",
    },
    {
      phase: "PHASE 03",
      title: "Final Convergence",
      detail:
        "Live demos before the judges focusing on innovation, execution, feasibility, and presentation.",
    },
  ],
  rules: [
    "Each team can have up to 5 participants from any recognized institution.",
    "Valid college ID cards are mandatory during on-site check-in.",
    "All builds must be created strictly during the official event window.",
    "External pre-built kits or unauthorized assistance will result in disqualification.",
    "Judges' decisions on scoring and tie-breakers are final and binding.",
  ],
  contacts: [
    { name: "Ananya Nair", role: "Event Head", phone: "+91 98765 43210" },
    { name: "Rohan Menon", role: "Technical Coordinator", phone: "+91 91234 56789" },
  ],
  resultsMessage:
    "Transmission pending — final standings will be beamed here once the convergence concludes.",
};

export interface CompetitionItem {
  id: string;
  title: string;
  category: CompetitionCategory;
  date: string;
  prize: string;
  description: string;
  artwork: ReactNode;
}

export const COMPETITIONS_DATA: CompetitionItem[] = [
  {
    id: "build",
    title: "Build",
    category: "GEN TECH",
    date: "08 Jan",
    prize: "₹ 6,000",
    description: "Strategize, prototype, and outsmart opponents in an engineering design showdown.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="build-glow" cx="50%" cy="78%" r="48%">
            <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#f24dcc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="chess-body" x1="85" y1="22" x2="140" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffdeee" stopOpacity="0.72" />
            <stop offset="45%" stopColor="#7a2a6b" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#1b0a24" stopOpacity="0.98" />
          </linearGradient>
        </defs>
        <ellipse cx="110" cy="122" rx="76" ry="18" fill="url(#build-glow)" />
        <path
          d="M110 18v14M103 25h14"
          stroke="#ffdeee"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M95 38c0-5 7-8 15-8s15 3 15 8c0 4-4 8-7 11l4 9H98l4-9c-3-3-7-7-7-11Z"
          fill="url(#chess-body)"
          stroke="rgba(255,222,238,0.4)"
          strokeWidth="1.2"
        />
        <path
          d="M95 58h30c-4 17-3 36 8 49H87c11-13 12-32 8-49Z"
          fill="url(#chess-body)"
          stroke="rgba(255,222,238,0.32)"
          strokeWidth="1.2"
        />
        <rect
          x="80"
          y="107"
          width="60"
          height="10"
          rx="5"
          fill="url(#chess-body)"
          stroke="rgba(255,222,238,0.4)"
          strokeWidth="1.2"
        />
        <rect
          x="72"
          y="117"
          width="76"
          height="12"
          rx="6"
          fill="#220d2c"
          stroke="rgba(242,77,204,0.45)"
          strokeWidth="1.2"
        />
      </svg>
    ),
  },
  {
    id: "abracadabra",
    title: "abraCADabra",
    category: "GEN TECH",
    date: "08 Jan",
    prize: "₹ 3,000",
    description: "Turn geometric precision into structural art using rapid CAD modeling.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="cad-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#f24dcc" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="84" ry="18" fill="url(#cad-glow)" />
        <g stroke="#ff96df" strokeOpacity="0.78" strokeWidth="1.2">
          <polygon points="46,72 110,48 174,72 110,96" fill="rgba(242,77,204,0.06)" />
          <polygon points="46,72 46,114 110,136 110,96" fill="rgba(242,77,204,0.04)" />
          <polygon points="174,72 174,114 110,136 110,96" fill="rgba(160,60,220,0.05)" />
          <polygon points="74,46 118,30 162,46 118,62" fill="rgba(255,222,238,0.05)" />
          <line x1="74" y1="46" x2="74" y2="82" />
          <line x1="162" y1="46" x2="162" y2="82" />
          <line x1="118" y1="62" x2="118" y2="96" />
          <line x1="68" y1="80" x2="68" y2="121" strokeOpacity="0.45" />
          <line x1="89" y1="88" x2="89" y2="129" strokeOpacity="0.45" />
          <line x1="132" y1="88" x2="132" y2="129" strokeOpacity="0.45" />
          <line x1="152" y1="80" x2="152" y2="121" strokeOpacity="0.45" />
          <line x1="46" y1="93" x2="110" y2="116" strokeOpacity="0.45" />
          <line x1="174" y1="93" x2="110" y2="116" strokeOpacity="0.45" />
        </g>
        <rect x="103" y="108" width="14" height="23" stroke="#ffdeee" strokeWidth="1.3" fill="rgba(242,77,204,0.18)" />
      </svg>
    ),
  },
  {
    id: "catapult-challenge",
    title: "Catapult Challenge",
    category: "GEN TECH",
    date: "09 Jan",
    prize: "₹ 2,500",
    description: "Calibrate tension, launch angle, and mechanics to hit distant targets.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="catapult-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f24dcc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wood-pink" x1="50" y1="40" x2="165" y2="130" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff9bd6" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#892d65" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#260c20" stopOpacity="0.98" />
          </linearGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="84" ry="18" fill="url(#catapult-glow)" />
        {/* Launch arm */}
        <line x1="100" y1="102" x2="156" y2="45" stroke="#ffdeee" strokeWidth="5.5" strokeLinecap="round" />
        <line x1="100" y1="102" x2="156" y2="45" stroke="url(#wood-pink)" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="160" cy="41" r="10" fill="url(#wood-pink)" stroke="#ffdeee" strokeOpacity="0.65" strokeWidth="1.4" />
        {/* A-frame */}
        <path
          d="M66 116 L96 58 L126 116"
          stroke="url(#wood-pink)"
          strokeWidth="7"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M90 116 L116 64 L142 116"
          stroke="rgba(255,222,238,0.35)"
          strokeWidth="3.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* Base rail */}
        <rect x="48" y="112" width="114" height="10" rx="4" fill="url(#wood-pink)" stroke="rgba(255,222,238,0.38)" strokeWidth="1.2" />
        {/* Wheels */}
        <circle cx="62" cy="124" r="9" fill="#2a0d26" stroke="#ff9bd6" strokeWidth="2" />
        <circle cx="148" cy="124" r="9" fill="#2a0d26" stroke="#ff9bd6" strokeWidth="2" />
        <circle cx="96" cy="84" r="5" fill="#ffdeee" fillOpacity="0.8" />
      </svg>
    ),
  },
  {
    id: "decode-the-die",
    title: "Decode the Die",
    category: "CS TECH",
    date: "09 Jan",
    prize: "₹ 4,000",
    description: "Crack probabilistic puzzles, ciphers, and logic twists under pressure.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="dice-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#f24dcc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="die-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5e1f53" />
            <stop offset="100%" stopColor="#1b081f" />
          </linearGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="82" ry="18" fill="url(#dice-glow)" />
        {/* Left die */}
        <g transform="translate(52 64) rotate(-8)">
          <rect width="50" height="50" rx="10" fill="url(#die-face)" stroke="#ff8cd8" strokeOpacity="0.6" strokeWidth="1.5" />
          <circle cx="14" cy="14" r="3.4" fill="#ffdeee" />
          <circle cx="36" cy="14" r="3.4" fill="#ffdeee" />
          <circle cx="25" cy="25" r="3.4" fill="#ffdeee" />
          <circle cx="14" cy="36" r="3.4" fill="#ffdeee" />
          <circle cx="36" cy="36" r="3.4" fill="#ffdeee" />
        </g>
        {/* Right die */}
        <g transform="translate(116 48) rotate(14)">
          <rect width="54" height="54" rx="11" fill="url(#die-face)" stroke="#ffdeee" strokeOpacity="0.55" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="3.6" fill="#ffdeee" />
          <circle cx="38" cy="16" r="3.6" fill="#ffdeee" />
          <circle cx="16" cy="38" r="3.6" fill="#ffdeee" />
          <circle cx="38" cy="38" r="3.6" fill="#ffdeee" />
        </g>
      </svg>
    ),
  },
  {
    id: "pixel-play",
    title: "Pixel Play",
    category: "NON TECH",
    date: "10 Jan",
    prize: "₹ 1,500",
    description: "Battle in high-octane console and arcade arenas for the ultimate crown.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="pad-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#f24dcc" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pad-body" x1="55" y1="45" x2="165" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6a2c6b" />
            <stop offset="100%" stopColor="#1b0a22" />
          </linearGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="80" ry="18" fill="url(#pad-glow)" />
        <path
          d="M72 58h76c14 0 24 12 27 28l4 21c2 10-7 17-16 12l-18-11c-4-2-9-4-14-4H89c-5 0-10 2-14 4l-18 11c-9 5-18-2-16-12l4-21c3-16 13-28 27-28Z"
          fill="url(#pad-body)"
          stroke="#ff96df"
          strokeOpacity="0.6"
          strokeWidth="1.5"
        />
        {/* D-pad */}
        <path d="M72 72v18M63 81h18" stroke="#ffdeee" strokeWidth="4.5" strokeLinecap="round" />
        {/* Analog sticks */}
        <circle cx="92" cy="96" r="7" fill="#17081d" stroke="#ff96df" strokeWidth="1.6" />
        <circle cx="128" cy="96" r="7" fill="#17081d" stroke="#ff96df" strokeWidth="1.6" />
        {/* Face buttons */}
        <circle cx="148" cy="73" r="3" fill="#ffdeee" />
        <circle cx="156" cy="81" r="3" fill="#f24dcc" />
        <circle cx="148" cy="89" r="3" fill="#ff96df" />
        <circle cx="140" cy="81" r="3" fill="#ffdeee" />
      </svg>
    ),
  },
  {
    id: "code-relay",
    title: "Code Relay",
    category: "CS TECH",
    date: "10 Jan",
    prize: "₹ 5,000",
    description: "Pass the keyboard mid-sprint and ship clean algorithms as a synced squad.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="code-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#f24dcc" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#f24dcc" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="80" ry="18" fill="url(#code-glow)" />
        <rect x="48" y="42" width="124" height="74" rx="10" fill="rgba(34, 12, 42, 0.9)" stroke="#ff8cd8" strokeOpacity="0.55" strokeWidth="1.5" />
        <path d="M84 68 L68 80 L84 92" stroke="#ffdeee" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M136 68 L152 80 L136 92" stroke="#ffdeee" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="118" y1="62" x2="102" y2="98" stroke="#f24dcc" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    ),
  },
];
