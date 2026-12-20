import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { SceneLayout } from "./scene-layout";
import { scrollProgress, setScrollProgress } from "./scroll-progress";

gsap.registerPlugin(ScrollTrigger);

const SCROLL_LENGTH_SVH: Record<SceneLayout, number> = {
  ultrawide: 250,
  desktop: 250,
  tablet: 165,
  mobile: 135,
};

export function getHeroScrollLength(layout: SceneLayout) {
  return SCROLL_LENGTH_SVH[layout];
}

export function setupHeroScrollProgress(hero: HTMLElement, onProgress?: (progress: number) => void) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const query = new URLSearchParams(window.location.search);
  const requestedProgress = query.get("debug") === "1" && query.has("p")
    ? Number(query.get("p"))
    : Number.NaN;
  const frozenProgress = Number.isFinite(requestedProgress)
    ? Math.max(0, Math.min(1, requestedProgress))
    : null;
  let lenis: Lenis | null = null;
  let trigger: ScrollTrigger | null = null;
  let tickerCallback: ((time: number) => void) | null = null;

  const updateProgress = (value: number) => {
    setScrollProgress(value);
    onProgress?.(scrollProgress.current);
  };

  const stop = () => {
    trigger?.kill();
    trigger = null;
    if (tickerCallback) gsap.ticker.remove(tickerCallback);
    tickerCallback = null;
    lenis?.destroy();
    lenis = null;
  };

  const start = () => {
    stop();
    if (reducedMotion.matches) {
      updateProgress(1);
      return;
    }

    lenis = new Lenis({ autoRaf: false, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    tickerCallback = (time) => lenis?.raf(time * 1000);
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    if (frozenProgress !== null) {
      updateProgress(frozenProgress);
      return;
    }

    trigger = ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => updateProgress(self.progress),
      onRefresh: (self) => updateProgress(self.progress),
    });
    ScrollTrigger.refresh();
  };

  const onMotionChange = () => start();
  reducedMotion.addEventListener("change", onMotionChange);
  start();

  return () => {
    reducedMotion.removeEventListener("change", onMotionChange);
    stop();
  };
}
