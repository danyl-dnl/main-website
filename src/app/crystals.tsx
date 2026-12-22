"use client";

import { useEffect, useRef } from "react";
import { emitHeroPulse, getHeroIntroElapsed, heroPointer } from "./hero-bus";

const STAGE_W = 1600;
const STAGE_H = 900;

interface CrystalSpec {
  id: "C1" | "C2" | "C3" | "C4" | "C5";
  /** Desktop 1600x900 reference coordinates */
  cordX: number;
  centerX: number;
  centerY: number;
  radius: number;
  /** Compact layout horizontal percentage */
  compactX: number;
  /** Unique seed for crystal facet cut & spin */
  seed: number;
  introDelay: number;
  idleAmp: number;
  idleFreq: number;
  idlePhase: number;
  baseSpinY: number;
  baseSpinX: number;
}

const CRYSTALS: CrystalSpec[] = [
  {
    id: "C1",
    cordX: 157,
    centerX: 151,
    centerY: 186,
    radius: 61,
    compactX: 8,
    seed: 1.3,
    introDelay: 1.25,
    idleAmp: 0.016,
    idleFreq: 0.68,
    idlePhase: -1.2,
    baseSpinY: 0.28,
    baseSpinX: 0.11,
  },
  {
    id: "C2",
    cordX: 329,
    centerX: 328,
    centerY: 224,
    radius: 28,
    compactX: 23,
    seed: 2.7,
    introDelay: 1.48,
    idleAmp: 0.022,
    idleFreq: 0.82,
    idlePhase: -4.5,
    baseSpinY: -0.36,
    baseSpinX: 0.15,
  },
  {
    id: "C3",
    cordX: 261,
    centerX: 262,
    centerY: 374,
    radius: 25,
    compactX: 40,
    seed: 4.1,
    introDelay: 1.66,
    idleAmp: 0.014,
    idleFreq: 0.60,
    idlePhase: -2.8,
    baseSpinY: 0.31,
    baseSpinX: -0.13,
  },
  {
    id: "C4",
    cordX: 1435,
    centerX: 1429,
    centerY: 287,
    radius: 57,
    compactX: 75,
    seed: 5.9,
    introDelay: 1.38,
    idleAmp: 0.015,
    idleFreq: 0.56,
    idlePhase: -6.1,
    baseSpinY: -0.25,
    baseSpinX: 0.10,
  },
  {
    id: "C5",
    cordX: 1300,
    centerX: 1305,
    centerY: 399,
    radius: 28,
    compactX: 92,
    seed: 7.4,
    introDelay: 1.58,
    idleAmp: 0.019,
    idleFreq: 0.74,
    idlePhase: -3.4,
    baseSpinY: 0.34,
    baseSpinX: 0.14,
  },
];

const CRYSTAL_VERT = /* glsl */ `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aBary;

uniform vec2 uRes;
uniform vec2 uCenterPx;
uniform float uRadiusPx;
uniform mat3 uRot;

out vec3 vNormal;
out vec3 vLocalPos;
out vec3 vBary;
out float vDepth;

void main() {
  vec3 rPos = uRot * aPos;
  vec3 rNorm = normalize(uRot * aNormal);

  // Local telephoto perspective so crystals keep crisp 3D volume everywhere on screen
  float camZ = 3.35;
  float persp = camZ / (camZ - rPos.z);
  vec2 screenPx = uCenterPx + rPos.xy * uRadiusPx * persp;

  vec2 ndc = (screenPx / uRes) * 2.0 - 1.0;
  ndc.y = -ndc.y;

  vNormal = rNorm;
  vLocalPos = rPos;
  vBary = aBary;
  vDepth = rPos.z;

  // Map z in [-1.5, 1.5] to clip depth [-0.8, 0.8]
  gl_Position = vec4(ndc, -rPos.z * 0.45, 1.0);
}
`;

const CRYSTAL_FRAG = /* glsl */ `#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vLocalPos;
in vec3 vBary;
in float vDepth;

uniform vec3 uBeamDir;
uniform vec3 uPointerDir;
uniform float uEnergy;
uniform float uAlpha;
uniform float uTime;
uniform float uSeed;

out vec4 outColor;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 Lbeam = normalize(uBeamDir);
  vec3 Ltop = normalize(vec3(-0.25, 0.88, 0.42));
  vec3 Lptr = normalize(uPointerDir);

  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.35);

  // Diffuse & crisp gem speculars
  float diffBeam = max(dot(N, Lbeam), 0.0);
  float diffTop = max(dot(N, Ltop), 0.0);
  float diffPtr = max(dot(N, Lptr), 0.0);

  vec3 Hbeam = normalize(Lbeam + V);
  vec3 Htop = normalize(Ltop + V);
  vec3 Hptr = normalize(Lptr + V);

  float specBeam = pow(max(dot(N, Hbeam), 0.0), 42.0);
  float specTop = pow(max(dot(N, Htop), 0.0), 28.0);
  float specPtr = pow(max(dot(N, Hptr), 0.0), 32.0);

  // Internal amethyst translucency + facet-to-facet tonal variation
  float facetId = hash31(floor(N * 14.0 + uSeed));
  vec3 deepObsidian = vec3(0.07, 0.025, 0.12);
  vec3 amethyst = vec3(0.42, 0.14, 0.56);
  vec3 roseQuartz = vec3(0.95, 0.46, 0.82);
  vec3 iceHighlight = vec3(1.00, 0.90, 0.98);

  // Simulated refracted core glow (stronger near center of stone, tinted by beam direction)
  float coreMask = exp(-dot(vLocalPos.xy, vLocalPos.xy) * 2.1);
  float internalVeins = 0.5 + 0.5 * sin(vLocalPos.x * 7.0 + vLocalPos.y * 5.0 + uSeed + uTime * 0.4);

  vec3 col = mix(deepObsidian, amethyst, 0.28 + 0.52 * diffBeam + 0.20 * facetId);
  col += roseQuartz * coreMask * (0.28 + 0.24 * internalVeins + 0.45 * uEnergy);
  col += vec3(0.66, 0.36, 0.88) * diffTop * 0.36;
  col += roseQuartz * diffBeam * 0.48;
  col += vec3(0.88, 0.52, 0.96) * diffPtr * (0.18 + 0.42 * uEnergy);

  // Razor-sharp crystalline facet edges via barycentric coordinates
  float minBary = min(vBary.x, min(vBary.y, vBary.z));
  float edgeWidth = max(fwidth(minBary) * 1.4, 0.022);
  float edgeLine = 1.0 - smoothstep(0.0, edgeWidth, minBary);
  col += mix(roseQuartz, iceHighlight, 0.65) * edgeLine * (0.34 + 0.48 * fresnel + 0.55 * uEnergy);

  // Fresnel rim + chrome specular flashes
  col += mix(vec3(0.75, 0.48, 0.95), iceHighlight, 0.45) * fresnel * (0.72 + 0.45 * uEnergy);
  col += iceHighlight * (specBeam * 1.25 + specTop * 0.65 + specPtr * (0.35 + 0.85 * uEnergy));

  // Subtle crystalline twinkle on bright facets
  float glint = pow(specBeam, 4.0) * (0.65 + 0.35 * sin(uTime * 3.0 + uSeed * 5.0));
  col += iceHighlight * glint * 0.9;

  // Soft translucent alpha: bright edges & speculars stay solid, dark interior slightly glassy
  float lum = max(col.r, max(col.g, col.b));
  float alpha = clamp(0.82 + 0.18 * fresnel + 0.16 * lum, 0.0, 1.0) * uAlpha;

  // Tone-compress peaks gently
  col = vec3(1.0) - exp(-col * 1.25);
  outColor = vec4(col * alpha, alpha);
}
`;

/** Builds a flat-shaded icosahedron with organic gem-cut radial facets + barycentric coords. */
function buildCrystalGeometry(seed: number): Float32Array {
  const t = (1 + Math.sqrt(5)) / 2;
  const rawVerts: Array<[number, number, number]> = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];

  // Normalize and apply subtle deterministic facet sculpting per crystal
  const verts = rawVerts.map(([x, y, z], idx) => {
    const len = Math.hypot(x, y, z);
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const radialJitter = 0.93 + 0.13 * Math.sin(idx * 2.31 + seed * 4.17);
    const yStretch = 1.06; // Slightly elongated gem silhouette
    return [nx * radialJitter, ny * radialJitter * yStretch, nz * radialJitter] as [number, number, number];
  });

  const faces: Array<[number, number, number]> = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  // 20 triangles * 3 vertices * (3 pos + 3 normal + 3 bary) = 540 floats
  const data = new Float32Array(faces.length * 3 * 9);
  let ptr = 0;

  for (const [i0, i1, i2] of faces) {
    const v0 = verts[i0];
    const v1 = verts[i1];
    const v2 = verts[i2];

    const ux = v1[0] - v0[0];
    const uy = v1[1] - v0[1];
    const uz = v1[2] - v0[2];
    const vx = v2[0] - v0[0];
    const vy = v2[1] - v0[1];
    const vz = v2[2] - v0[2];

    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;

    // Ensure outward facing normal
    const cx = (v0[0] + v1[0] + v2[0]) / 3;
    const cy = (v0[1] + v1[1] + v2[1]) / 3;
    const cz = (v0[2] + v1[2] + v2[2]) / 3;
    if (nx * cx + ny * cy + nz * cz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }

    const tri: Array<[[number, number, number], [number, number, number]]> = [
      [v0, [1, 0, 0]],
      [v1, [0, 1, 0]],
      [v2, [0, 0, 1]],
    ];

    for (const [pos, bary] of tri) {
      data[ptr++] = pos[0];
      data[ptr++] = pos[1];
      data[ptr++] = pos[2];
      data[ptr++] = nx;
      data[ptr++] = ny;
      data[ptr++] = nz;
      data[ptr++] = bary[0];
      data[ptr++] = bary[1];
      data[ptr++] = bary[2];
    }
  }

  return data;
}

function makeEulerMat3(rx: number, ry: number, rz: number): Float32Array {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  // R = Rz * Ry * Rx (column-major for WebGL)
  return new Float32Array([
    cy * cz, cy * sz, -sy,
    sx * sy * cz - cx * sz, sx * sy * sz + cx * cz, sx * cy,
    cx * sy * cz + sx * sz, cx * sy * sz - sx * cz, cx * cy,
  ]);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface CrystalState {
  angle: number;
  angVel: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinX: number;
  spinY: number;
  energy: number;
  // Live screen coordinates (in viewport CSS px)
  anchorX: number;
  anchorY: number;
  centerX: number;
  centerY: number;
  radiusPx: number;
  cordLen: number;
}

/** Computes responsive rest coordinates for all 5 crystals without overlapping navbar/cloud/wordmark. */
function computeCrystalRestLayout(
  stageRect: DOMRect,
  viewW: number,
  viewH: number,
): Array<{ anchorX: number; anchorY: number; restY: number; radiusPx: number }> {
  const aspect = viewW / Math.max(viewH, 1);
  const navSelector = viewW >= 1024 ? ".navbar-wide-header nav" : ".navbar-compact-header nav";
  const navBottom = document.querySelector(navSelector)?.getBoundingClientRect().bottom ?? (viewW >= 1024 ? 95 : 68);

  const stageScale = stageRect.width / STAGE_W;

  // Compact safe band above cloud
  const compactProgress = Math.max(0, Math.min(1, (aspect - 0.75) / 0.7));
  let cloudRatio = 0.96 + (0.9 - 0.96) * smoothstep(0.75, 0.8, aspect);
  cloudRatio += (859 / 1600 - cloudRatio) * smoothstep(1.35, 1.45, aspect);
  const mobileShift = viewW < 768 ? 0.08 : 0;
  const compactCloudTop =
    (0.3 + 0.0101 * compactProgress + mobileShift) * viewH - (cloudRatio * (287 / 859) * viewW) / 2;

  const wideCloudTop = stageRect.top + 97 * stageScale;
  const gap = Math.max(0, (aspect <= 1.45 ? compactCloudTop : wideCloudTop) - navBottom);
  const compactMaxR = Math.max(10, Math.min(27, (gap - 12) / 2));
  const compactCenterY = navBottom + Math.max(compactMaxR + 6, gap / 2);

  // Smooth transition between 1.45 and 16/9
  const blend = smoothstep(1.45, 16 / 9, aspect);

  return CRYSTALS.map((c) => {
    const wideAnchorX = stageRect.left + c.cordX * stageScale;
    const wideRestY = stageRect.top + c.centerY * stageScale;
    const wideRadius = c.radius * stageScale;

    const compactAnchorX = stageRect.left + (c.compactX / 100) * stageRect.width;
    const compactRadius = Math.min(compactMaxR, Math.max(12, wideRadius * (viewW < 768 ? 1.15 : 0.85)));

    const anchorX = compactAnchorX + (wideAnchorX - compactAnchorX) * blend;
    const restY = compactCenterY + (wideRestY - compactCenterY) * blend;
    const radiusPx = compactRadius + (wideRadius - compactRadius) * blend;

    return {
      anchorX,
      anchorY: stageRect.top,
      restY,
      radiusPx,
    };
  });
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("Crystal shader error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/** Renders 5 interactive procedural 3D WebGL2 faceted amethyst crystals with spring-pendulum cords. */
export default function Crystals() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cordRefs = useRef<Array<SVGLineElement | null>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, CRYSTAL_VERT);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, CRYSTAL_FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("Crystal program link error:", gl.getProgramInfoLog(prog));
      return;
    }

    gl.useProgram(prog);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uCenterPx = gl.getUniformLocation(prog, "uCenterPx");
    const uRadiusPx = gl.getUniformLocation(prog, "uRadiusPx");
    const uRot = gl.getUniformLocation(prog, "uRot");
    const uBeamDir = gl.getUniformLocation(prog, "uBeamDir");
    const uPointerDir = gl.getUniformLocation(prog, "uPointerDir");
    const uEnergy = gl.getUniformLocation(prog, "uEnergy");
    const uAlpha = gl.getUniformLocation(prog, "uAlpha");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uSeed = gl.getUniformLocation(prog, "uSeed");

    // Upload a distinct sculpted geometry VAO per crystal
    const meshes = CRYSTALS.map((c) => {
      const vao = gl.createVertexArray()!;
      const vbo = gl.createBuffer()!;
      const verts = buildCrystalGeometry(c.seed);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      const stride = 9 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 6 * 4);
      return { vao, vbo, count: verts.length / 9 };
    });

    const states: CrystalState[] = CRYSTALS.map((c, idx) => ({
      angle: 0,
      angVel: 0,
      rotX: 0.35 + idx * 0.4,
      rotY: c.seed * 1.1,
      rotZ: 0,
      spinX: 0,
      spinY: 0,
      energy: 0,
      anchorX: 0,
      anchorY: 0,
      centerX: 0,
      centerY: 0,
      radiusPx: 30,
      cordLen: 180,
    }));

    let draggedIndex = -1;
    let hoveredIndex = -1;
    let dragStartX = 0;
    let dragMoved = false;
    let dpr = 1;
    let width = 1;
    let height = 1;
    let alive = true;
    let rafId = 0;
    let lastTime = performance.now();

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const hitTest = (clientX: number, clientY: number): number => {
      if (window.scrollY > window.innerHeight * 0.85) return -1;
      for (let i = states.length - 1; i >= 0; i--) {
        const st = states[i];
        const hitR = Math.max(st.radiusPx * 1.25, 28);
        const dx = clientX - st.centerX;
        const dy = clientY - st.centerY;
        if (dx * dx + dy * dy <= hitR * hitR) return i;
      }
      return -1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest("nav, a, button, section:not(#home)")) {
        return;
      }
      const hit = hitTest(e.clientX, e.clientY);
      if (hit >= 0) {
        draggedIndex = hit;
        dragStartX = e.clientX;
        dragMoved = false;
        states[hit].energy = 1.0;
        document.body.style.cursor = "grabbing";
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (draggedIndex >= 0) {
        const st = states[draggedIndex];
        if (Math.abs(e.clientX - dragStartX) > 4) dragMoved = true;
        const dx = e.clientX - st.anchorX;
        const targetAngle = Math.max(-0.55, Math.min(0.55, Math.atan2(dx, Math.max(st.cordLen, 80))));
        const delta = targetAngle - st.angle;
        st.angle = targetAngle;
        st.angVel = delta * 14;
        st.spinY += delta * 18;
        st.energy = 1.0;
        return;
      }

      const prevHover = hoveredIndex;
      hoveredIndex = hitTest(e.clientX, e.clientY);
      if (hoveredIndex !== prevHover) {
        document.body.style.cursor = hoveredIndex >= 0 ? "grab" : "";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggedIndex < 0) return;
      const idx = draggedIndex;
      draggedIndex = -1;
      document.body.style.cursor = hoveredIndex >= 0 ? "grab" : "";

      const st = states[idx];
      if (!dragMoved) {
        // Click / tap impulse: spin burst + swing kick + global shockwave
        st.spinY += (idx % 2 === 0 ? 1 : -1) * 7.5;
        st.spinX += 3.2;
        st.angVel += (st.centerX < width * 0.5 ? 1 : -1) * 0.45;
        st.energy = 1.35;
        emitHeroPulse(st.centerX, st.centerY, 1.15);
      } else {
        emitHeroPulse(e.clientX, e.clientY, 0.75);
      }
    };

    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = ev.matches;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    reducedMotionQuery.addEventListener("change", onMotionChange);

    const frame = (now: number) => {
      rafId = 0;
      if (!alive) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      // Pause rendering when hero is scrolled out of view
      if (document.hidden || window.scrollY > window.innerHeight * 1.15) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const stage = document.querySelector<HTMLElement>(".scene-stage");
      const stageRect = stage?.getBoundingClientRect() ?? new DOMRect(0, 0, width, height);
      const restLayouts = computeCrystalRestLayout(stageRect, width, height);
      const introElapsed = getHeroIntroElapsed(now);
      const tSec = now * 0.001;
      const scrollNorm = Math.min(1, window.scrollY / Math.max(window.innerHeight, 1));

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, tSec);

      for (let i = 0; i < CRYSTALS.length; i++) {
        const spec = CRYSTALS[i];
        const st = states[i];
        const rest = restLayouts[i];

        // Intro drop-in curve with slight elastic overshoot
        const rawP = reducedMotion ? 1 : Math.max(0, Math.min(1, (introElapsed - spec.introDelay) / 1.15));
        const easeOutBack = rawP >= 1
          ? 1
          : 1 + 2.15 * Math.pow(rawP - 1, 3) + 1.15 * Math.pow(rawP - 1, 2);
        const alpha = smoothstep(0.0, 0.25, rawP) * (1 - scrollNorm * 0.75);

        // Parallax shifts anchor slightly with cursor for 3D sanctuary depth
        const depthFactor = spec.radius > 40 ? 14 : 8;
        const pxParallax = reducedMotion ? 0 : -heroPointer.nx * depthFactor;
        const pyParallax = reducedMotion ? 0 : -heroPointer.ny * (depthFactor * 0.5) - scrollNorm * 65;

        const targetAnchorX = rest.anchorX + pxParallax;
        const targetAnchorY = rest.anchorY;
        const dropOffsetY = (1 - easeOutBack) * -(rest.restY + rest.radiusPx * 2.4);
        const cordLen = Math.max(24, rest.restY + pyParallax + dropOffsetY - targetAnchorY);

        st.anchorX = targetAnchorX;
        st.anchorY = targetAnchorY;
        st.cordLen = cordLen;
        st.radiusPx = rest.radiusPx;

        // Pendulum spring simulation + pointer proximity repulsion
        if (draggedIndex !== i) {
          const idleAngle = reducedMotion
            ? 0
            : Math.sin(tSec * spec.idleFreq + spec.idlePhase) * spec.idleAmp;

          // Subtle magnetic push when cursor sweeps near a crystal
          let repelForce = 0;
          if (heroPointer.active && !reducedMotion && rawP > 0.8) {
            const dx = st.centerX - heroPointer.clientX;
            const dy = st.centerY - heroPointer.clientY;
            const dist = Math.hypot(dx, dy);
            const influenceR = Math.max(st.radiusPx * 3.2, 130);
            if (dist < influenceR && dist > 1) {
              const falloff = Math.pow(1 - dist / influenceR, 2);
              repelForce = (dx / dist) * falloff * 1.45 + heroPointer.vx * falloff * 0.018;
              st.energy = Math.max(st.energy, falloff * 0.78);
              st.spinY += heroPointer.vx * falloff * 0.0025;
            }
          }

          const kSpring = 7.2;
          const damping = 2.6;
          const acc = -kSpring * (st.angle - idleAngle) - damping * st.angVel + repelForce;
          st.angVel += acc * dt;
          st.angle += st.angVel * dt;
        }

        // 3D rotation with extra spin during intro descent and click kicks
        const introSpinBoost = (1 - rawP) * 4.5;
        if (!reducedMotion) {
          st.rotY += (spec.baseSpinY + st.spinY + introSpinBoost) * dt;
          st.rotX += (spec.baseSpinX + st.spinX) * dt;
          st.rotZ = -st.angle * 0.9;
        }
        st.spinX *= Math.exp(-dt * 2.2);
        st.spinY *= Math.exp(-dt * 1.8);
        st.energy *= Math.exp(-dt * 2.6);
        if (hoveredIndex === i) {
          st.energy = Math.max(st.energy, 0.72);
        }

        // Compute live pendulum bob position
        const cx = targetAnchorX + Math.sin(st.angle) * cordLen;
        const cy = targetAnchorY + Math.cos(st.angle) * cordLen;
        st.centerX = cx;
        st.centerY = cy;

        // Sync hanging cord SVG line directly to top apex of crystal
        const cordEl = cordRefs.current[i];
        if (cordEl) {
          const apexX = cx - Math.sin(st.angle) * (rest.radiusPx * 0.88);
          const apexY = cy - Math.cos(st.angle) * (rest.radiusPx * 0.88);
          cordEl.setAttribute("x1", targetAnchorX.toFixed(1));
          cordEl.setAttribute("y1", Math.max(0, targetAnchorY).toFixed(1));
          cordEl.setAttribute("x2", apexX.toFixed(1));
          cordEl.setAttribute("y2", Math.max(0, apexY).toFixed(1));
          cordEl.setAttribute("stroke-opacity", (alpha * (0.52 + 0.35 * st.energy)).toFixed(3));
        }

        if (alpha <= 0.005) continue;

        // Direction from this crystal toward the central light beam
        const bx = width * 0.5 - cx;
        const by = height * 0.42 - cy;
        const bLen = Math.hypot(bx, by, 260);
        gl.uniform3f(uBeamDir, bx / bLen, -by / bLen, 260 / bLen);

        // Direction toward cursor for interactive specular shimmer
        const px = (heroPointer.active ? heroPointer.clientX : width * 0.5) - cx;
        const py = (heroPointer.active ? heroPointer.clientY : height * 0.3) - cy;
        const pLen = Math.hypot(px, py, 320);
        gl.uniform3f(uPointerDir, px / pLen, -py / pLen, 320 / pLen);

        gl.uniform2f(uCenterPx, cx * dpr, cy * dpr);
        gl.uniform1f(uRadiusPx, rest.radiusPx * dpr);
        gl.uniformMatrix3fv(uRot, false, makeEulerMat3(st.rotX, st.rotY, st.rotZ));
        gl.uniform1f(uEnergy, st.energy);
        gl.uniform1f(uAlpha, alpha);
        gl.uniform1f(uSeed, spec.seed);

        gl.bindVertexArray(meshes[i].vao);
        gl.drawArrays(gl.TRIANGLES, 0, meshes[i].count);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      alive = false;
      if (rafId) cancelAnimationFrame(rafId);
      document.body.style.cursor = "";
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      for (const m of meshes) {
        gl.deleteVertexArray(m.vao);
        gl.deleteBuffer(m.vbo);
      }
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-10"
    >
      {/* Synced 1px hanging cords */}
      <svg className="fixed inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id="crystal-cord-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d7bee1" stopOpacity="0.18" />
            <stop offset="85%" stopColor="#e8c8e8" stopOpacity="0.50" />
            <stop offset="100%" stopColor="#ffdeee" stopOpacity="0.82" />
          </linearGradient>
        </defs>
        {CRYSTALS.map((c, idx) => (
          <line
            key={c.id}
            ref={(el) => {
              cordRefs.current[idx] = el;
            }}
            data-cord={c.id}
            x1="0"
            y1="0"
            x2="0"
            y2="0"
            stroke="url(#crystal-cord-grad)"
            strokeWidth={1}
          />
        ))}
      </svg>

      {/* Procedural 3D WebGL2 faceted amethyst polyhedra */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 h-full w-full"
        style={{ mixBlendMode: "screen" }}
      />
    </div>
  );
}
