"use client";

import { useEffect, useRef } from "react";

interface DeepStar {
  /** Normalized position across the universe field (0..1). */
  nx: number;
  ny: number;
  depth: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
  twinkleSpeed: number;
  driftVx: number;
  driftVy: number;
  isStar: boolean;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
  color: string;
  width: number;
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const PALETTE = ["#ffdeee", "#ff9cd8", "#f24dcc", "#d98ab4", "#818cf8", "#6366f1", "#a5b4fc"];

/**
 * Vast full-left-side 3D depth starfield & meteor shower engine.
 * Fills the entire left and upper universe organically while carving out a calm
 * pure-black (#000000) zone behind the explorer on the bottom-right.
 */
export default function AmbientParticles({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let alive = true;
    let nextMeteorAt = performance.now() + 600;
    const pointer = { nx: 0, ny: 0, active: false };
    const smoothParallax = { x: 0, y: 0 };
    const meteors: Meteor[] = [];
    const bursts: BurstSpark[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const getKidDarkZone = () => {
      const visorEl = document.querySelector<HTMLElement>("[data-visor-anchor='true']");
      let kx = width * 0.84;
      let ky = height * 0.72;
      if (visorEl) {
        const vr = visorEl.getBoundingClientRect();
        if (vr.left !== 0 || vr.top !== 0) {
          kx = vr.left + width * 0.04;
          ky = vr.top + height * 0.14;
        }
      }
      const rx = width >= 1024 ? width * 0.34 : width * 0.68;
      const ry = width >= 1024 ? height * 0.56 : height * 0.44;
      return { kx, ky, rx, ry };
    };

    const universeVisibility = (x: number, y: number, zone: ReturnType<typeof getKidDarkZone>) => {
      const dx = (x - zone.kx) / zone.rx;
      const dy = (y - zone.ky) / zone.ry;
      const dist = Math.hypot(dx, dy);
      const kidClear =
        dist <= 0.64
          ? 0
          : dist >= 1.24
            ? 1
            : (() => {
                const t = (dist - 0.64) / 0.60;
                return t * t * (3 - 2 * t);
              })();
      if (width >= 1024) {
        const rightLimit = width * 0.78;
        const rightStart = width * 0.60;
        if (x >= rightLimit) return 0;
        if (x > rightStart) {
          const rt = 1 - (x - rightStart) / (rightLimit - rightStart);
          return kidClear * (rt * rt * (3 - 2 * rt));
        }
      }
      return kidClear;
    };

    const spawnMeteor = (fromClick?: { x: number; y: number }) => {
      const wide = width >= 1024;
      const startX = fromClick
        ? fromClick.x + (Math.random() > 0.5 ? 120 : -120)
        : Math.random() * (wide ? width * 0.72 : width * 0.96);
      const startY = fromClick
        ? Math.max(-20, fromClick.y - 140)
        : -20 + Math.random() * height * (wide ? 0.42 : 0.25);
      const speed = 12 + Math.random() * 8;
      const fromRight = startX > width * (wide ? 0.35 : 0.5);
      const angle = fromRight
        ? Math.PI * (0.66 + Math.random() * 0.15)
        : Math.PI * (0.17 + Math.random() * 0.15);
      const isPink = Math.random() > 0.45;
      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 120 + Math.random() * 115,
        life: 0,
        maxLife: 54 + Math.random() * 24,
        color: isPink ? "#f24dcc" : "#818cf8",
        width: 1.7 + Math.random() * 1.4,
      });
    };

    const count = width < 640 ? 150 : 280;
    const stars: DeepStar[] = Array.from({ length: count }, (_, i) => ({
      nx: Math.random(),
      ny: Math.random(),
      depth: 0.25 + Math.random() * 0.95,
      size: i % 10 === 0 ? 1.8 + Math.random() * 1.7 : 0.65 + Math.random() * 1.45,
      color: PALETTE[i % PALETTE.length],
      alpha: 0.28 + Math.random() * 0.68,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.9 + Math.random() * 2.6,
      driftVx: -0.008 - Math.random() * 0.014,
      driftVy: (Math.random() - 0.5) * 0.008,
      isStar: i % 10 === 0,
    }));

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.nx = (event.clientX / Math.max(width, 1) - 0.5) * 2;
      pointer.ny = (event.clientY / Math.max(height, 1) - 0.5) * 2;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("a, button, nav, [role='dialog']")) return;
      spawnMeteor({ x: event.clientX, y: event.clientY });
      const sx = event.clientX;
      const sy = event.clientY;
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
        const speed = 1.4 + Math.random() * 3.2;
        bursts.push({
          x: sx,
          y: sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.4 + Math.random() * 2.1,
          life: 0,
          maxLife: 40 + Math.random() * 22,
          color: PALETTE[i % PALETTE.length],
        });
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    const drawStar = (x: number, y: number, r: number, color: string, a: number) => {
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = color;
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.5);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.25, r * 2.5, 0);
      ctx.quadraticCurveTo(r * 0.25, r * 0.25, 0, r * 2.5);
      ctx.quadraticCurveTo(-r * 0.25, r * 0.25, -r * 2.5, 0);
      ctx.quadraticCurveTo(-r * 0.25, -r * 0.25, 0, -r * 2.5);
      ctx.fill();
      ctx.restore();
    };

    let prev = performance.now();
    const tick = (now: number) => {
      if (!alive) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        prev = now;
        return;
      }

      const dt = Math.min(0.05, (now - prev) * 0.001);
      prev = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "screen";

      const tx = pointer.active ? pointer.nx * 34 : Math.sin(t * 0.32) * 14;
      const ty = pointer.active ? pointer.ny * 20 : Math.cos(t * 0.24) * 9;
      smoothParallax.x += (tx - smoothParallax.x) * 0.06;
      smoothParallax.y += (ty - smoothParallax.y) * 0.06;

      const darkZone = getKidDarkZone();

      if (now >= nextMeteorAt) {
        spawnMeteor();
        nextMeteorAt = now + 1150 + Math.random() * 1750;
      }

      // Render multi-depth 3D stars drifting across the entire expansive left/upper universe
      for (const s of stars) {
        s.nx = (s.nx + s.driftVx * s.depth * dt + 1) % 1;
        s.ny = (s.ny + s.driftVy * s.depth * dt + 1) % 1;

        const sx = s.nx * width - smoothParallax.x * s.depth;
        const sy = s.ny * height - smoothParallax.y * s.depth;

        const vis = universeVisibility(sx, sy, darkZone);
        if (vis <= 0.01) continue;

        const twinkle = 0.45 + 0.55 * Math.sin(t * s.twinkleSpeed + s.phase);
        const a = Math.min(1, s.alpha * vis * twinkle);

        if (s.isStar) {
          drawStar(sx, sy, s.size * (0.7 + s.depth * 0.4), s.color, a);
        } else {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.55, s.size * (0.65 + s.depth * 0.45)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Render corner-to-corner shooting meteors fading smoothly before reaching dark kid zone
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += 1;
        m.x += m.vx;
        m.y += m.vy;

        const progress = m.life / m.maxLife;
        if (
          progress >= 1 ||
          m.x < -250 ||
          m.x > width + 250 ||
          m.y > height + 250
        ) {
          meteors.splice(i, 1);
          continue;
        }

        const vis = universeVisibility(m.x, m.y, darkZone);
        const fade = Math.sin(Math.min(1, progress) * Math.PI) * vis;
        if (fade <= 0.01) continue;

        const speed = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / speed) * m.length;
        const tailY = m.y - (m.vy / speed) * m.length;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
        grad.addColorStop(0.2, m.color);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 14;
        ctx.shadowColor = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (vis > 0.25 && Math.random() < 0.35) {
          bursts.push({
            x: m.x,
            y: m.y,
            vx: -m.vx * 0.08 + (Math.random() - 0.5) * 0.8,
            vy: -m.vy * 0.08 + (Math.random() - 0.5) * 0.8,
            size: 1.0 + Math.random() * 1.3,
            life: 0,
            maxLife: 16 + Math.random() * 12,
            color: m.color,
          });
        }
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += 1;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.96;
        b.vy *= 0.96;
        const fade = 1 - b.life / b.maxLife;
        ctx.save();
        ctx.globalAlpha = fade * 0.92;
        ctx.fillStyle = b.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * fade, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[3]"
    />
  );
}
