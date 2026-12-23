"use client";

import type { MutableRefObject } from "react";
import { useEffect, useRef } from "react";

export interface VortexOriginState {
  /** Normalized screen X [0..1] matching WebGL wc.x */
  nx: number;
  /** Normalized screen Y [0..1] from top, matching (1 - WebGL wc.y) */
  ny: number;
  /** Whether new stones should continuously cycle out of the crater */
  spawning: boolean;
  /** Overall opacity multiplier [0..1] used to fade smoothly as portal centers/zooms */
  opacity: number;
}

interface RockParticle {
  angle: number;
  angVel: number;
  radius: number;
  radialSpeed: number;
  maxDist: number;
  baseSize: number;
  rot: number;
  rotSpeed: number;
  vertices: Array<{ a: number; r: number }>;
  tone: "pink" | "blue";
  depth: number;
  alpha: number;
  alive: boolean;
}

interface EmberAsh {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  alpha: number;
  color: string;
}

const CYCLONE_TILT = 0.34;
const COS_TILT = Math.cos(CYCLONE_TILT);
const SIN_TILT = Math.sin(CYCLONE_TILT);

function makeRockVertices(sides = 6) {
  const verts: Array<{ a: number; r: number }> = [];
  for (let i = 0; i < sides; i++) {
    const a = (Math.PI * 2 * i) / sides + (Math.random() - 0.5) * 0.24;
    const r = 0.68 + Math.random() * 0.34;
    verts.push({ a, r });
  }
  return verts;
}

/**
 * Maps local cyclone-plane polar coordinates (radius, angle) to 2D tilted ellipse
 * coordinates aligned with the shader's swirling vortex disc (`tiltAngle = 0.34`, `squash = 0.50`).
 */
function projectToVortexPlane(radius: number, angle: number, verticalOpen = 0.52) {
  const lx = Math.cos(angle) * radius;
  const ly = Math.sin(angle) * radius * verticalOpen;
  return {
    dx: lx * COS_TILT - ly * SIN_TILT,
    dy: lx * SIN_TILT + ly * COS_TILT,
  };
}

/**
 * Refined canvas particle emitter synced pixel-for-pixel to the WebGL2 vortex core (`originRef`),
 * erupting a balanced stream of pink and indigo-blue faceted basalt rocks out of the swirling center.
 */
export default function VortexRocks({
  active,
  originRef,
}: {
  active: boolean;
  originRef: MutableRefObject<VortexOriginState>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let alive = true;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const rockCount = width < 640 ? 10 : 12;

    const createRock = (index: number, staggeredStart: boolean): RockParticle => {
      const wide = width >= 1024;
      const maxDist = Math.min(width, height) * (wide ? 0.27 : 0.30);
      const tone: "pink" | "blue" = index % 2 === 0 ? "pink" : "blue";
      const depth = 0.72 + (index % 4) * 0.14;
      // Stagger along the first quarter of the spiral at t=0 so stones visually emerge from the core
      const startProgress = staggeredStart ? (index / rockCount) * 0.28 : 0.0;
      const baseAngle =
        ((index % 6) / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;

      return {
        angle: baseAngle,
        angVel: 1.55 + (index % 3) * 0.28,
        radius: 3 + startProgress * maxDist,
        radialSpeed: (46 + (index % 4) * 14) * depth,
        maxDist,
        baseSize: (8.5 + (index % 3) * 4.0) * depth,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (index % 2 === 0 ? 1 : -1) * (1.2 + Math.random() * 1.1),
        vertices: makeRockVertices(6 + (index % 2)),
        tone,
        depth,
        alpha: 0.96,
        alive: true,
      };
    };

    const spawnEmber = (index: number, initialSpread: boolean): EmberAsh => {
      const colors = ["#ffdeee", "#ff9cd8", "#f24dcc", "#a5b4fc", "#818cf8"];
      return {
        angle: Math.random() * Math.PI * 2,
        radius: initialSpread ? Math.random() * 110 : 2 + Math.random() * 8,
        speed: 48 + Math.random() * 64,
        size: 1.1 + Math.random() * 1.8,
        alpha: 0.45 + Math.random() * 0.4,
        color: colors[index % colors.length],
      };
    };

    const rocks: RockParticle[] = Array.from({ length: rockCount }, (_, i) =>
      createRock(i, true),
    );
    const embers: EmberAsh[] = Array.from({ length: 14 }, (_, i) =>
      spawnEmber(i, true),
    );

    const drawScene = (dt: number) => {
      const state = originRef.current;
      ctx.clearRect(0, 0, width, height);

      if (state.opacity <= 0.01) return;

      const ox = state.nx * width;
      const oy = state.ny * height;
      const masterAlpha = state.opacity;

      // Subtle inner volcanic embers near the glowing caldera mouth
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < embers.length; i++) {
        const em = embers[i];
        if (!reduced) {
          em.radius += em.speed * dt;
          em.angle += 0.95 * dt;
        }
        const maxR = Math.min(width, height) * 0.16;
        const eT = em.radius / maxR;
        if (eT >= 1) {
          if (state.spawning) {
            embers[i] = spawnEmber(i, false);
          } else {
            continue;
          }
        }
        const fade = Math.min(1, eT / 0.12) * (1 - eT);
        const { dx, dy } = projectToVortexPlane(em.radius, em.angle, 0.54);
        ctx.globalAlpha = em.alpha * fade * masterAlpha;
        ctx.fillStyle = em.color;
        ctx.beginPath();
        ctx.arc(ox + dx, oy + dy, em.size * (0.6 + eT * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Balanced stream of 3D-faceted pink and blue rocks erupting strictly out of the center
      rocks.sort((a, b) => a.radius - b.radius);

      for (let i = 0; i < rocks.length; i++) {
        const rk = rocks[i];
        if (!rk.alive) continue;

        if (!reduced) {
          const outAccel = 0.72 + (rk.radius / Math.max(rk.maxDist, 1)) * 1.15;
          rk.radius += rk.radialSpeed * outAccel * dt;
          rk.angle += (rk.angVel / (0.55 + rk.radius * 0.014)) * dt;
          rk.rot += rk.rotSpeed * dt;
        }

        const t = rk.radius / rk.maxDist;
        if (t >= 1) {
          if (state.spawning) {
            rocks[i] = createRock(i, false);
          } else {
            rk.alive = false;
          }
          continue;
        }

        const { dx, dy } = projectToVortexPlane(
          rk.radius,
          rk.angle,
          0.5 + t * 0.18,
        );
        const rx = ox + dx;
        const ry = oy + dy;

        // Grow organically as each stone emerges from deep inside the vortex eye
        const perspScale = 0.18 + Math.pow(t, 0.75) * 1.18;
        const rSize = rk.baseSize * perspScale;
        const enterFade = Math.min(1, Math.max(0, (t - 0.01) / 0.12));
        const exitFade = 1 - Math.max(0, (t - 0.68) / 0.32);
        const alpha = enterFade * exitFade * rk.alpha * masterAlpha;
        if (alpha <= 0.01) continue;

        const isPink = rk.tone === "pink";
        const glowColor = isPink ? "#f24dcc" : "#6366f1";
        const rimColor = isPink ? "#ff9cd8" : "#a5b4fc";

        // Soft luminous wake trailing toward the vortex mouth
        const tailLen = Math.min(rk.radius * 0.48, 22 * perspScale);
        const toCenterX = ox - rx;
        const toCenterY = oy - ry;
        const distCenter = Math.hypot(toCenterX, toCenterY);
        if (distCenter > 4 && tailLen > 3) {
          const ux = toCenterX / distCenter;
          const uy = toCenterY / distCenter;
          ctx.save();
          ctx.globalAlpha = alpha * 0.45;
          const wakeGrad = ctx.createLinearGradient(
            rx,
            ry,
            rx + ux * tailLen,
            ry + uy * tailLen,
          );
          wakeGrad.addColorStop(
            0,
            isPink ? "rgba(242, 77, 204, 0.48)" : "rgba(99, 102, 241, 0.48)",
          );
          wakeGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.strokeStyle = wakeGrad;
          ctx.lineWidth = Math.max(2, rSize * 0.42);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + ux * tailLen, ry + uy * tailLen);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(rx, ry);
        ctx.rotate(rk.rot);

        // Dark cosmic basalt core
        ctx.beginPath();
        rk.vertices.forEach((v, idx) => {
          const px = Math.cos(v.a) * v.r * rSize;
          const py = Math.sin(v.a) * v.r * rSize;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();

        const stoneGrad = ctx.createLinearGradient(-rSize, -rSize, rSize, rSize);
        stoneGrad.addColorStop(0, isPink ? "#3f173c" : "#1c1f4a");
        stoneGrad.addColorStop(0.55, isPink ? "#1a0c1d" : "#0e1026");
        stoneGrad.addColorStop(1, "#06040b");
        ctx.fillStyle = stoneGrad;
        ctx.fill();

        // Molten dual-tone edge catchlight
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = Math.max(0.85, 1.3 * Math.min(1.35, perspScale));
        ctx.shadowBlur = 9;
        ctx.shadowColor = glowColor;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Primary illuminated crystal/rock facet
        const v0 = rk.vertices[0];
        const v1 = rk.vertices[1];
        const v2 = rk.vertices[2];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(v0.a) * v0.r * rSize, Math.sin(v0.a) * v0.r * rSize);
        ctx.lineTo(Math.cos(v1.a) * v1.r * rSize, Math.sin(v1.a) * v1.r * rSize);
        ctx.lineTo(Math.cos(v2.a) * v2.r * rSize, Math.sin(v2.a) * v2.r * rSize);
        ctx.closePath();
        ctx.fillStyle = isPink
          ? "rgba(255, 156, 216, 0.34)"
          : "rgba(165, 180, 252, 0.34)";
        ctx.fill();

        // Secondary darker bevel facet for 3D depth
        const v3 = rk.vertices[3];
        const v4 = rk.vertices[4];
        if (v3 && v4) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(v2.a) * v2.r * rSize, Math.sin(v2.a) * v2.r * rSize);
          ctx.lineTo(Math.cos(v3.a) * v3.r * rSize, Math.sin(v3.a) * v3.r * rSize);
          ctx.lineTo(Math.cos(v4.a) * v4.r * rSize, Math.sin(v4.a) * v4.r * rSize);
          ctx.closePath();
          ctx.fillStyle = isPink
            ? "rgba(242, 77, 204, 0.16)"
            : "rgba(99, 102, 241, 0.16)";
          ctx.fill();
        }

        ctx.restore();
      }
    };

    if (reduced) {
      drawScene(0);
      const onReducedResize = () => {
        resize();
        drawScene(0);
      };
      window.addEventListener("resize", onReducedResize);
      return () => {
        window.removeEventListener("resize", onReducedResize);
      };
    }

    let prev = performance.now();
    const tick = (now: number) => {
      if (!alive) return;
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        prev = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) * 0.001));
      prev = now;
      drawScene(dt);
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, originRef]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
      style={{ width: "100%", height: "100%", display: "block" }}
    />
  );
}
