export type SceneLayout = "ultrawide" | "desktop" | "tablet" | "mobile";

export function getSceneLayout(width: number, height: number): SceneLayout {
  const aspect = width / Math.max(height, 1);
  if (aspect > 1.9) return "ultrawide";
  if (aspect > 1.45) return "desktop";
  if (aspect >= 0.75) return "tablet";
  return "mobile";
}
