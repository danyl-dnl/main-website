export interface HeroPulse {
  /** Normalized viewport X in [0, 1] (left -> right) */
  x: number;
  /** Normalized viewport Y in [0, 1] (bottom -> top, WebGL UV convention) */
  y: number;
  /** performance.now() timestamp */
  time: number;
  /** Visual strength multiplier (0.5 .. 1.6) */
  strength: number;
}

type PulseListener = (pulse: HeroPulse) => void;
type IntroListener = (startTime: number, skipped: boolean) => void;

const pulseListeners = new Set<PulseListener>();
const introListeners = new Set<IntroListener>();

let introStartTime = 0;
let introSkipped = false;

export const heroPointer = {
  /** Normalized cursor [-1, 1] from viewport center */
  nx: 0,
  ny: 0,
  /** Screen client coordinates */
  clientX: 0,
  clientY: 0,
  /** Smoothed cursor velocity in px/frame */
  vx: 0,
  vy: 0,
  active: false,
};

export function initHeroIntro(skip = false): number {
  introSkipped = skip;
  introStartTime = skip ? performance.now() - 10_000 : performance.now();
  introListeners.forEach((fn) => fn(introStartTime, introSkipped));
  return introStartTime;
}

export function replayHeroIntro(): number {
  return initHeroIntro(false);
}

export function skipHeroIntro(): void {
  if (introSkipped) return;
  introSkipped = true;
  introStartTime = performance.now() - 10_000;
  introListeners.forEach((fn) => fn(introStartTime, true));
}

export function getHeroIntroElapsed(now = performance.now()): number {
  if (introSkipped) return 10;
  if (introStartTime === 0) introStartTime = now;
  return Math.max(0, (now - introStartTime) * 0.001);
}

export function onHeroIntroChange(listener: IntroListener): () => void {
  introListeners.add(listener);
  return () => introListeners.delete(listener);
}

export function emitHeroPulse(clientX: number, clientY: number, strength = 1.0): void {
  const w = Math.max(window.innerWidth, 1);
  const h = Math.max(window.innerHeight, 1);
  const pulse: HeroPulse = {
    x: Math.min(1, Math.max(0, clientX / w)),
    y: Math.min(1, Math.max(0, 1 - clientY / h)),
    time: performance.now(),
    strength,
  };
  pulseListeners.forEach((fn) => fn(pulse));
}

export function onHeroPulse(listener: PulseListener): () => void {
  pulseListeners.add(listener);
  return () => pulseListeners.delete(listener);
}
