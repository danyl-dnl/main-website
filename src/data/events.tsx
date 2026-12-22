import type { ReactNode } from "react";

export type EventCategory = "WORKSHOP" | "TALK" | "EXHIBITION" | "PROSHOW";

export interface EventDetails {
  code: string;
  status: string;
  date: string;
  time: string;
  venue: string;
  fee: string;
  capacity: string;
  about: string;
  format: Array<{ phase: string; title: string; detail: string }>;
  rules: string[];
  contacts: Array<{ name: string; role: string; phone: string }>;
}

export const EVENT_DETAILS_DUMMY: EventDetails = {
  code: "EV-024",
  status: "REGISTRATION OPEN",
  date: "January 10, 2027",
  time: "11:00 AM",
  venue: "Main Auditorium, MEC",
  fee: "₹250",
  capacity: "120 Seats",
  about:
    "An immersive multiverse showcase bringing together hands-on sessions, live demonstrations, and visionary speakers across emerging technology and creative engineering.",
  format: [
    {
      phase: "SESSION 01",
      title: "Opening Keynote & Portal Brief",
      detail:
        "Introduction to the core theme, live architecture walkthrough, and interactive Q&A.",
    },
    {
      phase: "SESSION 02",
      title: "Hands-On Exploration",
      detail:
        "Guided practical lab and live experimentation with mentors and industry specialists.",
    },
    {
      phase: "SESSION 03",
      title: "Showcase & Networking",
      detail:
        "Open floor demos, creator spotlight, and community networking session.",
    },
  ],
  rules: [
    "Valid college or government ID is required for entry at the venue.",
    "Participants are requested to arrive at least 15 minutes before the scheduled start.",
    "Workshop attendees should bring a charged laptop if specified in the confirmation mail.",
    "Respectful conduct and adherence to campus safety guidelines are mandatory.",
  ],
  contacts: [
    { name: "Meera Krishnan", role: "Events Lead", phone: "+91 98470 11223" },
    { name: "Arjun Varma", role: "Hospitality Coordinator", phone: "+91 94471 22334" },
  ],
};

export interface EventItem {
  id: string;
  title: string;
  category: EventCategory;
  date: string;
  venue: string;
  description: string;
  artwork: ReactNode;
}

export const EVENTS_DATA: EventItem[] = [
  {
    id: "ai-nexus",
    title: "AI Nexus",
    category: "WORKSHOP",
    date: "08 Jan",
    venue: "SDPK Hall",
    description: "Build autonomous multi-agent workflows and real-time inference pipelines.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ev-ai-glow" cx="50%" cy="78%" r="48%">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ev-ai-node" x1="65" y1="30" x2="155" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#c7d2fe" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#6366f1" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#31105c" stopOpacity="0.98" />
          </linearGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="80" ry="18" fill="url(#ev-ai-glow)" />
        <g stroke="#a5b4fc" strokeOpacity="0.65" strokeWidth="1.4">
          <line x1="110" y1="42" x2="64" y2="82" />
          <line x1="110" y1="42" x2="156" y2="82" />
          <line x1="64" y1="82" x2="110" y2="112" />
          <line x1="156" y1="82" x2="110" y2="112" />
          <line x1="64" y1="82" x2="156" y2="82" strokeOpacity="0.4" />
        </g>
        <circle cx="110" cy="42" r="12" fill="url(#ev-ai-node)" stroke="#e0e7ff" strokeOpacity="0.7" />
        <circle cx="64" cy="82" r="10" fill="url(#ev-ai-node)" stroke="#c7d2fe" strokeOpacity="0.6" />
        <circle cx="156" cy="82" r="10" fill="url(#ev-ai-node)" stroke="#c7d2fe" strokeOpacity="0.6" />
        <circle cx="110" cy="112" r="12" fill="url(#ev-ai-node)" stroke="#e0e7ff" strokeOpacity="0.7" />
      </svg>
    ),
  },
  {
    id: "quantum-lab",
    title: "Quantum Lab",
    category: "WORKSHOP",
    date: "08 Jan",
    venue: "CL - 1",
    description: "Explore quantum circuits, superposition gates, and simulation labs.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ev-q-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.54" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="82" ry="18" fill="url(#ev-q-glow)" />
        <ellipse cx="110" cy="76" rx="58" ry="22" transform="rotate(-24 110 76)" stroke="#a78bfa" strokeOpacity="0.75" strokeWidth="1.5" />
        <ellipse cx="110" cy="76" rx="58" ry="22" transform="rotate(24 110 76)" stroke="#818cf8" strokeOpacity="0.75" strokeWidth="1.5" />
        <ellipse cx="110" cy="76" rx="22" ry="56" stroke="#c4b5fd" strokeOpacity="0.5" strokeWidth="1.2" />
        <circle cx="110" cy="76" r="11" fill="#8b5cf6" stroke="#ede9fe" strokeWidth="1.5" />
        <circle cx="62" cy="54" r="3.5" fill="#e0e7ff" />
        <circle cx="158" cy="98" r="3.5" fill="#a78bfa" />
      </svg>
    ),
  },
  {
    id: "cyber-synth",
    title: "Cyber Synth",
    category: "EXHIBITION",
    date: "09 Jan",
    venue: "Atrium",
    description: "Interactive audio-reactive installations, spatial shaders, and synth rigs.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ev-syn-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="84" ry="18" fill="url(#ev-syn-glow)" />
        <rect x="48" y="48" width="124" height="66" rx="12" fill="rgba(24, 16, 56, 0.9)" stroke="#818cf8" strokeOpacity="0.65" strokeWidth="1.5" />
        <path
          d="M64 84 L80 68 L94 94 L110 60 L126 90 L140 72 L156 82"
          stroke="#c7d2fe"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="110" cy="60" r="3.5" fill="#a78bfa" />
      </svg>
    ),
  },
  {
    id: "founder-talk",
    title: "Founder Talk",
    category: "TALK",
    date: "09 Jan",
    venue: "Main Audi",
    description: "Candid stories on scaling deep-tech products from campus prototypes.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ev-talk-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="80" ry="18" fill="url(#ev-talk-glow)" />
        <rect x="94" y="34" width="32" height="52" rx="16" fill="rgba(76, 48, 148, 0.85)" stroke="#c4b5fd" strokeWidth="1.6" />
        <path d="M78 72a32 32 0 0 0 64 0" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" />
        <line x1="110" y1="104" x2="110" y2="120" stroke="#c4b5fd" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="88" y1="120" x2="132" y2="120" stroke="#818cf8" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "holo-expo",
    title: "Holo Expo",
    category: "EXHIBITION",
    date: "10 Jan",
    venue: "Gallery",
    description: "Volumetric displays, spatial computing prototypes, and XR experiences.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ev-holo-glow" cx="50%" cy="80%" r="50%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="124" rx="80" ry="18" fill="url(#ev-holo-glow)" />
        <polygon points="110,32 152,56 152,96 110,120 68,96 68,56" fill="rgba(99, 102, 241, 0.14)" stroke="#a5b4fc" strokeWidth="1.5" />
        <polyline points="68,56 110,80 152,56" stroke="#c4b5fd" strokeOpacity="0.8" strokeWidth="1.3" />
        <line x1="110" y1="80" x2="110" y2="120" stroke="#c4b5fd" strokeOpacity="0.8" strokeWidth="1.3" />
      </svg>
    ),
  },
  {
    id: "starlight-live",
    title: "Starlight Live",
    category: "PROSHOW",
    date: "10 Jan",
    venue: "Open Stage",
    description: "An electrifying audiovisual finale lighting up the EXCEL night sky.",
    artwork: (
      <svg viewBox="0 0 220 150" className="h-full w-full" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ev-star-glow" cx="50%" cy="76%" r="50%">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="0.56" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="122" rx="82" ry="18" fill="url(#ev-star-glow)" />
        <path
          d="M110 26 C113 62 124 73 160 76 C124 79 113 90 110 126 C107 90 96 79 60 76 C96 73 107 62 110 26 Z"
          fill="rgba(129, 140, 248, 0.28)"
          stroke="#e0e7ff"
          strokeWidth="1.6"
        />
        <circle cx="110" cy="76" r="8" fill="#a78bfa" />
      </svg>
    ),
  },
];
