"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  twinkleSpeed: number;
  color: string;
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

// Exact Competitions pink (#f24dcc, #ff9cd8, #d98ab4, #ffdeee) & Events blue (#6366f1, #818cf8, #a5b4fc)
const PALETTE = ["#ffdeee", "#ff9cd8", "#f24dcc", "#d98ab4", "#818cf8", "#6366f1", "#a5b4fc"];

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
    let nextMeteorAt = performance.now() + 900;
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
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

    const spawnMeteor = (fromClick?: { x: number; y: number }) => {
      const fromRight = Math.random() > 0.35;
      const startX = fromClick
        ? fromClick.x - (fromRight ? -180 : 180)
        : fromRight
          ? width * (0.65 + Math.random() * 0.45)
          : width * (-0.05 + Math.random() * 0.35);
      const startY = fromClick
        ? Math.max(-40, fromClick.y - 160)
        : -40 - Math.random() * 120;
      const speed = 13 + Math.random() * 8;
      const angle = fromRight
        ? Math.PI * (0.68 + Math.random() * 0.12)
        : Math.PI * (0.18 + Math.random() * 0.12);
      const isPink = Math.random() > 0.45;
      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 140 + Math.random() * 120,
        life: 0,
        maxLife: 62 + Math.random() * 28,
        color: isPink ? "#f24dcc" : "#818cf8",
        width: 1.8 + Math.random() * 1.4,
      });
    };

    const count = width < 640 ? 52 : 96;
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -(0.04 + Math.random() * 0.14),
      size: i % 10 === 0 ? 1.6 + Math.random() * 1.6 : 0.7 + Math.random() * 1.4,
      alpha: 0.25 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 1.0 + Math.random() * 2.4,
      color: PALETTE[i % PALETTE.length],
      isStar: i % 10 === 0,
    }));

    const onPointerMove = (event: PointerEvent) => {
      if (pointer.active) {
        pointer.vx = Math.max(-18, Math.min(18, event.clientX - pointer.x));
        pointer.vy = Math.max(-18, Math.min(18, event.clientY - pointer.y));
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("a, button, nav, [role='dialog']")) return;
      const sx = event.clientX;
      const sy = event.clientY;
      spawnMeteor({ x: sx, y: sy });
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.3;
        const speed = 1.4 + Math.random() * 3.4;
        bursts.push({
          x: sx,
          y: sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          size: 1.5 + Math.random() * 2.2,
          life: 0,
          maxLife: 44 + Math.random() * 24,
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
      ctx.quadraticCurveTo(r * 0.26, -r * 0.26, r * 2.5, 0);
      ctx.quadraticCurveTo(r * 0.26, r * 0.26, 0, r * 2.5);
      ctx.quadraticCurveTo(-r * 0.26, r * 0.26, -r * 2.5, 0);
      ctx.quadraticCurveTo(-r * 0.26, -r * 0.26, 0, -r * 2.5);
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      if (!alive) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "screen";
      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      // Auto-spawn diagonal shooting meteors from corner to corner
      if (now >= nextMeteorAt) {
        spawnMeteor();
        nextMeteorAt = now + 1900 + Math.random() * 2100;
      }

      // Render cosmic starfield & interactive drifting dust motes
      for (const p of particles) {
        p.x += p.vx + Math.sin(t * 0.6 + p.phase) * 0.08;
        p.y += p.vy;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          const radius = 150;
          if (distSq < radius * radius && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / radius;
            p.x += (dx / dist) * falloff * 1.1 + pointer.vx * falloff * 0.14;
            p.y += (dy / dist) * falloff * 1.1 + pointer.vy * falloff * 0.14;
          }
        }

        if (p.y < -16) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -16) p.x = width + 12;
        if (p.x > width + 16) p.x = -12;

        const twinkle = 0.45 + 0.55 * Math.sin(t * p.twinkleSpeed + p.phase);
        const a = p.alpha * twinkle;

        if (p.isStar) {
          drawStar(p.x, p.y, p.size, p.color, a);
        } else {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Render blazing corner-to-corner shooting meteors with tapered plasma tails
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += 1;
        m.x += m.vx;
        m.y += m.vy;

        const progress = m.life / m.maxLife;
        if (
          progress >= 1 ||
          m.x < -300 ||
          m.x > width + 300 ||
          m.y > height + 300
        ) {
          meteors.splice(i, 1);
          continue;
        }

        const speed = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / speed) * m.length;
        const tailY = m.y - (m.vy / speed) * m.length;
        const fade = Math.sin(Math.min(1, progress) * Math.PI);

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
        grad.addColorStop(0.18, m.color);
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

        // Glowing meteor head
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 16;
        ctx.shadowColor = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Occasional trailing ember spark
        if (Math.random() < 0.35) {
          bursts.push({
            x: m.x,
            y: m.y,
            vx: -m.vx * 0.08 + (Math.random() - 0.5) * 0.8,
            vy: -m.vy * 0.08 + (Math.random() - 0.5) * 0.8,
            size: 1.0 + Math.random() * 1.3,
            life: 0,
            maxLife: 18 + Math.random() * 14,
            color: m.color,
          });
        }
      }

      // Render click spark bursts & meteor ember trails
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
