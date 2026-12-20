export type LetterId = "E1" | "X" | "C" | "E2" | "L";

export interface LetterPose {
  /** Translation as a fraction of the wordmark group's width/height. */
  x: number;
  y: number;
  /** Depth as a fraction of the wordmark group's rendered width. */
  z: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  scale: number;
}

interface LetterPoseTrack {
  /** Delayed progress at the start of the assembly move (0..1). */
  stagger: number;
  start: LetterPose;
  /** Identity preserves the existing p=1 image placement and proportions. */
  end: LetterPose;
}

const ASSEMBLED: LetterPose = {
  x: 0,
  y: 0,
  z: 0,
  rotateX: 0,
  rotateY: 0,
  rotateZ: 0,
  scale: 1,
};

/**
 * Scroll poses for the existing flat letter artwork. Tune the start values here;
 * x/y/z are relative to the wordmark wrapper, while angles are degrees.
 */
export const LETTER_POSE_CONFIG: {
  perspectivePx: number;
  cameraTilt: Record<"desktop" | "tablet" | "mobile", number>;
  scatter: Record<"desktop" | "tablet" | "mobile", number>;
  rotation: Record<"desktop" | "tablet" | "mobile", number>;
  startSize: Record<"desktop" | "tablet" | "mobile", number>;
  letters: Record<LetterId, LetterPoseTrack>;
} = {
  perspectivePx: 1500,
  cameraTilt: { desktop: 38, tablet: 29, mobile: 22 },
  scatter: { desktop: 1, tablet: 0.66, mobile: 0.46 },
  rotation: { desktop: 1, tablet: 0.78, mobile: 0.62 },
  startSize: { desktop: 1, tablet: 0.86, mobile: 0.66 },
  letters: {
    E1: {
      stagger: 0.03,
      start: { x: -0.030, y: -0.065, z: -0.035, rotateX: 12, rotateY: -32, rotateZ: -13, scale: 1.02 },
      end: ASSEMBLED,
    },
    X: {
      stagger: 0.08,
      start: { x: -0.015, y: 0.105, z: 0.025, rotateX: -12, rotateY: 26, rotateZ: 19, scale: 1.0 },
      end: ASSEMBLED,
    },
    C: {
      stagger: 0,
      start: { x: 0.060, y: 0.300, z: 0.15, rotateX: -20, rotateY: 18, rotateZ: 12, scale: 1.42 },
      end: ASSEMBLED,
    },
    E2: {
      stagger: 0.14,
      start: { x: 0.055, y: -0.16, z: -0.10, rotateX: 8, rotateY: -54, rotateZ: -10, scale: 0.82 },
      end: ASSEMBLED,
    },
    L: {
      stagger: 0.20,
      start: { x: 0.10, y: -0.11, z: -0.14, rotateX: -8, rotateY: 56, rotateZ: 12, scale: 0.85 },
      end: ASSEMBLED,
    },
  },
};
