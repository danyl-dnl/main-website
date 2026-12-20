/** Mutable scroll progress shared by React effects and the WebGL render loop. */
export const scrollProgress = { current: 0 };

export function setScrollProgress(value: number) {
  scrollProgress.current = Math.max(0, Math.min(1, value));
}
