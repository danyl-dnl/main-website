"use client";

import { useEffect, useRef } from "react";
import wordmarkReflectionTexture from "./assets/wordmark-reflection-texture.webp";
import excelLogoImg from "./assets/excel-2026-logo.webp";
import cloudsImg from "./assets/petals/clouds.webp";
import letterELeftImage from "./assets/letters/letter-e-left.png";
import letterXImage from "./assets/letters/letter-x.png";
import letterCImage from "./assets/letters/letter-c.png";
import letterERightImage from "./assets/letters/letter-e-right.png";
import letterLImage from "./assets/letters/letter-l.png";
import { getSceneLayout, type SceneLayout } from "./scene-layout";
import { SpacePlasmaFluid } from "./fluid-sim";

const STAGE_W = 1600;
const STAGE_H = 900;
const BOX_X = 508;
const BOX_Y = 421;
const BOX_W = 605;
const BOX_H = 169;
const STRING_TOP_Y = 330;

const CONFIG = {
  horizon: 0.2295,
  cameraHeight: 0.1,
  exposure: 1.12,
  seed: 12.0,
  maxDpr: 1.5,
  mobileMaxDpr: 1.25,
};

const CRYSTAL_SPECS = [
  {
    id: "C1",
    cordX: 157,
    centerY: 186,
    radius: 60,
    compactX: 8,
    seed: 1.3,
    introDelay: 3.55,
    idleAmp: 0.015,
    idleFreq: 0.65,
    idlePhase: -1.2,
    spinY: 0.22,
    spinX: 0.08,
  },
  {
    id: "C2",
    cordX: 329,
    centerY: 224,
    radius: 28,
    compactX: 23,
    seed: 2.7,
    introDelay: 3.72,
    idleAmp: 0.02,
    idleFreq: 0.78,
    idlePhase: -4.5,
    spinY: -0.28,
    spinX: 0.11,
  },
  {
    id: "C3",
    cordX: 261,
    centerY: 374,
    radius: 25,
    compactX: 40,
    seed: 4.1,
    introDelay: 3.86,
    idleAmp: 0.014,
    idleFreq: 0.58,
    idlePhase: -2.8,
    spinY: 0.25,
    spinX: -0.1,
  },
  {
    id: "C4",
    cordX: 1435,
    centerY: 287,
    radius: 56,
    compactX: 75,
    seed: 5.9,
    introDelay: 3.64,
    idleAmp: 0.014,
    idleFreq: 0.54,
    idlePhase: -6.1,
    spinY: -0.2,
    spinX: 0.08,
  },
  {
    id: "C5",
    cordX: 1300,
    centerY: 399,
    radius: 27,
    compactX: 92,
    seed: 7.4,
    introDelay: 3.80,
    idleAmp: 0.018,
    idleFreq: 0.72,
    idlePhase: -3.4,
    spinY: 0.27,
    spinX: 0.11,
  },
] as const;

const LETTER_SPECS = [
  {
    id: "E1",
    img: letterELeftImage,
    core: { x: 77, y: 51, w: 401, h: 405 },
    target: { x: 508, y: 421, w: 135, h: 132 },
    scaleX: 1.033,
    offsetX: -7,
    offsetY: 3,
    introDelay: 2.48,
    strings: [
      { x: 528, attachY: 438, cloudEdgeY: 330 },
      { x: 586, attachY: 435, cloudEdgeY: 330 },
      { x: 620, attachY: 430.5, cloudEdgeY: 335 },
    ],
  },
  {
    id: "X",
    img: letterXImage,
    core: { x: 168, y: 182, w: 492, h: 373 },
    target: { x: 658, y: 444, w: 128, h: 124 },
    scaleX: 0.782,
    offsetX: 0,
    offsetY: 0,
    introDelay: 2.58,
    strings: [
      { x: 695, attachY: 458, cloudEdgeY: 365 },
      { x: 750, attachY: 458, cloudEdgeY: 368 },
    ],
  },
  {
    id: "C",
    img: letterCImage,
    core: { x: 58, y: 211, w: 363, h: 308 },
    target: { x: 785, y: 473, w: 104, h: 86 },
    scaleX: 1.026,
    offsetX: 0,
    offsetY: 0,
    introDelay: 2.68,
    strings: [{ x: 852, attachY: 475, cloudEdgeY: 376 }],
  },
  {
    id: "E2",
    img: letterERightImage,
    core: { x: 85, y: 166, w: 351, h: 380 },
    target: { x: 900, y: 443, w: 103, h: 128 },
    scaleX: 0.871,
    offsetX: 4,
    offsetY: 4,
    introDelay: 2.78,
    strings: [
      { x: 914, attachY: 463.5, cloudEdgeY: 374 },
      { x: 985, attachY: 449, cloudEdgeY: 379 },
    ],
  },
  {
    id: "L",
    img: letterLImage,
    core: { x: 4, y: 199, w: 349, h: 361 },
    target: { x: 1018, y: 498, w: 95, h: 92 },
    scaleX: 1.068,
    offsetX: 11,
    offsetY: 0,
    introDelay: 2.88,
    strings: [
      { x: 1040, attachY: 501, cloudEdgeY: 366 },
      { x: 1069, attachY: 567.5, cloudEdgeY: 348 },
    ],
  },
] as const;

/* ========================================================================== */
/*  SHADERS                                                                   */
/* ========================================================================== */

const QUAD_VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Pass 1A: Cosmic Smoke-Fluid Simulation for Bottom Disc (256x256 ping-pong).
 * Uses incompressible-style curl advection & high vorticity so magenta/violet/cyan
 * cosmic smoke folds, billows, and mixes naturally instead of behaving like water.
 */
const FLUID_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform float uDt;
uniform float uTime;
uniform vec4 uPtr;      // xy = fluid UV, z = active, w = local click impulse
uniform vec2 uPtrVel;   // velocity impulse
uniform float uImpact;  // gentle settle swirl [0..1]

out vec4 outState;

float sHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float sNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x),
    mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
vec2 smokeCurl(vec2 p) {
  float e = 0.05;
  float n1 = sNoise(p + vec2(0.0, e)) - sNoise(p - vec2(0.0, e));
  float n2 = sNoise(p + vec2(e, 0.0)) - sNoise(p - vec2(e, 0.0));
  return vec2(n1, -n2) / (2.0 * e);
}

void main() {
  vec4 c = texture(uPrev, vUv);
  vec2 vel = (c.rg - 0.5) * 2.0;

  // Multi-step back-trace advection for silky cosmic smoke trails
  vec2 advUv = clamp(vUv - vel * uDt * 0.52, uTexel, 1.0 - uTexel);
  vec4 adv = texture(uPrev, advUv);

  // 4-tap neighbor sampling + local incompressibility (eliminates messy compression smudges!)
  vec4 l = texture(uPrev, clamp(vUv - vec2(uTexel.x, 0.0), 0.0, 1.0));
  vec4 r = texture(uPrev, clamp(vUv + vec2(uTexel.x, 0.0), 0.0, 1.0));
  vec4 b = texture(uPrev, clamp(vUv - vec2(0.0, uTexel.y), 0.0, 1.0));
  vec4 t = texture(uPrev, clamp(vUv + vec2(0.0, uTexel.y), 0.0, 1.0));

  vec2 vAdv = (adv.rg - 0.5) * 2.0;
  vec2 vAvg = ((l.rg + r.rg + b.rg + t.rg) * 0.25 - 0.5) * 2.0;
  vAdv = mix(vAdv, vAvg, 0.09);

  // Local Helmholtz divergence removal so velocity smoothly rolls around obstacles instead of bunching up
  float dR = (r.r - c.r) * 2.0;
  float dL = (c.r - l.r) * 2.0;
  float dT = (t.g - c.g) * 2.0;
  float dB = (c.g - b.g) * 2.0;
  vec2 gradDiv = vec2(dR - dL, dT - dB) * 0.35;
  vAdv -= gradDiv;

  // Laminar vorticity confinement produces clean rolling mushroom-cap vortex pairs on hover
  float curlC = ((r.g - l.g) - (t.r - b.r)) * 0.5;
  vec2 curlGrad = vec2(abs(t.g - b.g), -abs(r.r - l.r));
  float cgLen = length(curlGrad);
  if (cgLen > 0.0005) {
    vAdv += (curlGrad / cgLen) * curlC * 0.95 * uDt;
  }

  // Calm divergence-free cosmic plasma drift
  vec2 pField = (vUv - 0.5) * 3.6 + vec2(uTime * 0.06, -uTime * 0.045);
  vec2 ambientCurl = smokeCurl(pField) * 0.14;
  vec2 fromCenter = vUv - vec2(0.5);
  float distC = length(fromCenter);
  vec2 tangent = vec2(-fromCenter.y, fromCenter.x) / max(distC, 0.02);
  vAdv += (ambientCurl + tangent * exp(-pow((distC - 0.22) / 0.24, 2.0)) * 0.08) * uDt;

  // Smooth dye & height diffusion (silky trails, zero muddy buildup)
  float h = mix((adv.a - 0.5) * 2.0, ((l.a + r.a + b.a + t.a) * 0.25 - 0.5) * 2.0, 0.16) * exp(-uDt * 1.15);
  float dye = mix(adv.b, (l.b + r.b + b.b + t.b) * 0.25, 0.045) * exp(-uDt * 0.62);

  // Clean dipole vortex splat on pointer hover so plasma curls gracefully around the cursor
  if (uPtr.z > 0.01) {
    vec2 dp = vUv - uPtr.xy;
    float d2 = dot(dp, dp);
    float splat = exp(-d2 / 0.0048);
    float speed = length(uPtrVel);
    if (speed > 0.01) {
      vec2 dir = uPtrVel / speed;
      vec2 perp = vec2(-dir.y, dir.x);
      float side = dot(dp, perp);
      // Dipole curl pushes plasma smoothly around BOTH sides of the cursor path like real fluid!
      vec2 vortexPair = dir * splat * min(speed, 0.75) * 0.95 + perp * sign(side) * exp(-d2 / 0.0075) * min(speed, 0.6) * 0.28;
      vAdv += vortexPair;
      dye = min(1.0, dye + splat * min(speed * 0.42, 0.30));
      h += splat * min(speed * 0.22, 0.18);
    }
    if (uPtr.w > 0.01) {
      // Soft radial curl bloom on click
      vec2 localCurl = vec2(-dp.y, dp.x) / max(sqrt(d2), 0.025);
      float puff = exp(-d2 / 0.0085);
      vAdv += (localCurl * 0.55 + (dp / max(sqrt(d2), 0.02)) * 0.22) * puff * uPtr.w;
      dye = min(1.0, dye + puff * uPtr.w * 0.35);
      h += puff * uPtr.w * 0.28;
    }
  }

  // Gentle touchdown smoke swirl when the 3D disc lands on the floor
  if (uImpact > 0.01) {
    float puff = exp(-pow((distC - 0.14) / 0.10, 2.0));
    vAdv += (tangent * 0.55 + ambientCurl * 0.4) * puff * uImpact;
    dye = min(1.0, dye + puff * uImpact * 0.45);
  }

  vAdv *= exp(-uDt * 0.92);
  vAdv = clamp(vAdv, vec2(-1.0), vec2(1.0));
  h = clamp(h, -1.0, 1.0);

  outState = vec4(vAdv * 0.5 + 0.5, clamp(dye, 0.0, 1.0), h * 0.5 + 0.5);
}
`;

/**
 * Pass 1B: Dedicated Smoke-Fluid Simulation for Top Cloud Canopy (192x96).
 * Pure elusive incense/nebula smoke — wide soft curl advection, ZERO circular pinch holes!
 */
const TOP_FLUID_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform float uDt;
uniform float uTime;
uniform vec4 uPtr;      // xy = cloud UV, z = active ONLY when pointer is over cloud, w = local click puff
uniform vec2 uPtrVel;   // velocity impulse

out vec4 outState;

float tHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float tNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(tHash(i), tHash(i + vec2(1.0, 0.0)), u.x),
    mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
vec2 tCurl(vec2 p) {
  float e = 0.06;
  return vec2(
    tNoise(p + vec2(0.0, e)) - tNoise(p - vec2(0.0, e)),
    -(tNoise(p + vec2(e, 0.0)) - tNoise(p - vec2(e, 0.0)))
  ) / (2.0 * e);
}

void main() {
  vec4 c = texture(uPrev, vUv);
  vec2 vel = (c.rg - 0.5) * 2.0;

  vec2 advUv = clamp(vUv - vel * uDt * 0.34, uTexel, 1.0 - uTexel);
  vec4 adv = texture(uPrev, advUv);

  vec4 l = texture(uPrev, clamp(vUv - vec2(uTexel.x, 0.0), 0.0, 1.0));
  vec4 r = texture(uPrev, clamp(vUv + vec2(uTexel.x, 0.0), 0.0, 1.0));
  vec4 b = texture(uPrev, clamp(vUv - vec2(0.0, uTexel.y), 0.0, 1.0));
  vec4 t = texture(uPrev, clamp(vUv + vec2(0.0, uTexel.y), 0.0, 1.0));

  vec2 vAdv = (adv.rg - 0.5) * 2.0;
  vec2 vAvg = ((l.rg + r.rg + b.rg + t.rg) * 0.25 - 0.5) * 2.0;
  vAdv = mix(vAdv, vAvg, 0.16);

  // Soft curling smoke drift so tendrils gently billow upward & outward in zero gravity
  vec2 sc = tCurl(vUv * vec2(4.2, 2.4) + vec2(uTime * 0.06, -uTime * 0.09)) * 0.11;
  float fromBeam = vUv.x - 0.5;
  vec2 riseDrift = vec2(sign(fromBeam) * exp(-abs(fromBeam) * 4.0) * 0.025, -0.022 * sin(vUv.x * 6.0 + uTime * 0.28));
  vAdv += (sc + riseDrift) * uDt;

  // Curl confinement keeps smoke silky without sharp folds
  float curlC = ((r.g - l.g) - (t.r - b.r)) * 0.5;
  vec2 curlGrad = vec2(abs(t.g - b.g), -abs(r.r - l.r));
  float cgLen = length(curlGrad);
  if (cgLen > 0.0005) {
    vAdv += (curlGrad / cgLen) * curlC * 0.55 * uDt;
  }

  float sheen = mix(adv.b, (l.b + r.b + b.b + t.b) * 0.25, 0.09) * exp(-uDt * 0.75);
  float wisp = mix((adv.a - 0.5) * 2.0, ((l.a + r.a + b.a + t.a) * 0.25 - 0.5) * 2.0, 0.16) * exp(-uDt * 0.85);

  if (uPtr.z > 0.01) {
    vec2 dp = vUv - uPtr.xy;
    dp.x *= 1.65;
    float d2 = dot(dp, dp);
    float splat = exp(-d2 / 0.055);
    float speed = length(uPtrVel);
    vec2 swirl = vec2(-dp.y, dp.x) / max(sqrt(d2), 0.06);
    vAdv += (uPtrVel * 0.38 + swirl * 0.08 * uPtr.w) * splat;
    sheen = min(1.0, sheen + splat * (min(speed * 0.45, 0.48) + uPtr.w * 0.38));
    wisp += splat * (min(speed * 0.32, 0.36) + uPtr.w * 0.32);
  }

  vAdv *= exp(-uDt * 0.62);
  vAdv = clamp(vAdv, vec2(-0.52), vec2(0.52));
  wisp = clamp(wisp, -1.0, 1.0);

  outState = vec4(vAdv * 0.5 + 0.5, clamp(sheen, 0.0, 1.0), wisp * 0.5 + 0.5);
}
`;

/**
 * Pass 2: Unified HDR Scene Shader
 * Renders Galaxy Intro, Living Fluid Obsidian Floor, Upward Holographic Beam,
 * Cloud Veil, Holographic Exact EXCEL Chrome Letters + Strings, and Analytic
 * Raytraced Dark Obsidian-Amethyst Hanging Crystals into one HDR buffer.
 */
const SCENE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;

uniform vec2  uRes;
uniform float uTime;
uniform float uMotion;
uniform float uIntro;
uniform float uScroll;
uniform float uMobile;
uniform float uLayout;
uniform float uDpr;
uniform float uHorizon;
uniform float uCamH;
uniform float uExposure;
uniform float uNavBottom;
uniform vec2  uParallax;
uniform vec3  uPointer;        // xy = uv, z = strength
uniform vec4  uPulses[4];      // xy = uv, z = age, w = strength

// 3D Quaternion-Rotated Fluid Disc Intro State
uniform mat3  uDiscRot;
uniform vec3  uDiscPos;
uniform float uDiscScale;
uniform float uDiscAlpha;
uniform float uDiscMode; // 0 = resting exact floor, 1 = 3D quaternion flight

// 5 Analytic Raytraced Crystals
uniform vec4  uCrystalGeom[5];  // xy = centerUV, z = radiusV, w = anchorU
uniform vec4  uCrystalMeta[5];  // x = anchorV, y = energy, z = alpha, w = seed
uniform vec4  uCrystalSmoke[5]; // xy = laggingSmokeUV, zw = velTrailUV
uniform vec4  uSmokeTrail[20];  // 20 stationary world-space smoke puffs: xy = uv, z = life(1->0), w = radiusV
uniform mat3  uCrystalRot[5];

// 5 Interactive Holographic EXCEL Letters
uniform vec4  uLetterRect[5];  // xy = centerUV, zw = halfSizeUV
uniform vec4  uLetterState[5]; // x = swingRad, y = tiltX, z = tiltY, w = reveal(0..1)
uniform vec4  uLetterFx[5];    // x = flare, y = sweepGlint, z = isL, w = hologramScan

// 10 Live-Tracked EXCEL Hanging Strings (including 2 on X!)
uniform vec4  uStringA[10];     // xy = topUV, zw = endUV
uniform vec4  uStringB[10];     // x = emergeV, y = fadeEndV, z = alpha, w = 0
uniform vec2  uRimSway;         // smooth inertial hover sway for bottom rim smoke

uniform sampler2D uFluidTex;
uniform sampler2D uDyeTex;
uniform sampler2D uTopFluidTex;
uniform sampler2D uTextTex;
uniform float uHasText;
uniform sampler2D uCloudsTex;
uniform float uHasClouds;
uniform sampler2D uLettersTex;
uniform float uHasLetters;
uniform sampler2D uLogoTex;
uniform float uHasLogo;

out vec4 outColor;

/* ---------- Noise & Math Helpers ---------- */
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = ROT * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}
float fbm3(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = ROT * p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}
float ridged(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);
    v += a * n * n;
    p = ROT * p * 2.1 + 9.2;
    a *= 0.5;
  }
  return v;
}
float ring(float r, float R, float w, float rFw) {
  float fw = max(w, rFw * 1.25);
  float d = (r - R) / fw;
  return exp(-d * d) * (w / fw);
}
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}

/* ---------- Palette ---------- */
const vec3 MAGENTA = vec3(0.95, 0.30, 0.80);
const vec3 PINK    = vec3(1.00, 0.42, 0.68);
const vec3 PURPLE  = vec3(0.50, 0.17, 0.74);
const vec3 VIOLET  = vec3(0.45, 0.22, 0.88);
const vec3 INDIGO  = vec3(0.22, 0.25, 0.88);
const vec3 CYAN    = vec3(0.25, 0.82, 1.00);
const vec3 RED     = vec3(0.95, 0.16, 0.24);
const vec3 EMBER   = vec3(1.00, 0.42, 0.26);

vec3 palette(float h) {
  vec3 c = mix(INDIGO, VIOLET, smoothstep(0.00, 0.16, h));
  c = mix(c, PURPLE,  smoothstep(0.14, 0.30, h));
  c = mix(c, MAGENTA, smoothstep(0.30, 0.46, h));
  c = mix(c, PINK,    smoothstep(0.46, 0.60, h));
  c = mix(c, RED,     smoothstep(0.62, 0.78, h));
  c = mix(c, EMBER,   smoothstep(0.93, 1.00, h) * 0.7);
  return c;
}

/* ---------- 4-Point Chrome Star Glint ---------- */
float starGlint(vec2 d, float radius, float rot) {
  float c = cos(rot), s = sin(rot);
  vec2 p = mat2(c, -s, s, c) * d / max(radius, 1e-4);
  float core = exp(-dot(p, p) * 14.0);
  float rayH = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 2.4);
  float rayV = exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 2.4);
  float diag = (exp(-abs(p.x + p.y) * 22.0) + exp(-abs(p.x - p.y) * 22.0)) * exp(-length(p) * 4.5) * 0.32;
  return core + (rayH + rayV) * 0.85 + diag;
}

/* ---------- Ethereal Filamentous Plasma-Smoke Field (Matches Magic Smoke Refs) ---------- */
vec3 plasmaSmoke(vec2 p, float tSec, float seed) {
  // Two-pass curl-like domain warp producing delicate glowing silk filaments & wisps
  vec2 q = p + vec2(seed * 1.7, -tSec * 0.14);
  vec2 w = vec2(
    fbm3(q * 1.45 + vec2(0.0, tSec * 0.08)),
    fbm3(q * 1.45 + vec2(5.2, 1.3 - tSec * 0.07))
  );
  vec2 w2 = vec2(
    fbm3(q * 2.2 + w * 1.9 + vec2(1.7, 9.2)),
    fbm3(q * 2.2 - w * 1.6 + vec2(8.3, 2.8))
  );
  // Ridged noise along the warped coordinates creates ultra-fine bright smoke tendrils
  float fil1 = ridged(q * 2.1 + w * 2.2 + w2 * 0.9);
  float fil2 = ridged(q * 3.8 - w * 1.7 + w2 * 1.2 + 4.1);
  float silk = pow(fil1, 2.6) * 0.72 + pow(fil2, 3.8) * 0.58;
  float body = smoothstep(0.32, 0.85, fbm3(q * 1.9 + w * 1.6));

  vec3 deepViolet = vec3(0.32, 0.08, 0.62);
  vec3 arcaneLav  = vec3(0.68, 0.32, 0.98);
  vec3 roseCore   = vec3(0.98, 0.68, 1.00);

  vec3 col = deepViolet * body * 0.42;
  col += mix(arcaneLav, roseCore, smoothstep(0.35, 0.95, silk)) * silk * 0.92;
  return col;
}

/* ---------- Floating Plasma Micro-Particles ---------- */
float plasmaSparks(vec2 uv, float scale, float tSec, float seed) {
  vec2 g = uv * scale + vec2(sin(tSec * 0.22 + seed) * 0.4, -tSec * 0.16);
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;
  vec2 rnd = hash22(cell + seed * 13.7);
  vec2 pos = (rnd - 0.5) * 0.68 + vec2(sin(tSec * (0.9 + rnd.x) + rnd.y * 12.0) * 0.14, cos(tSec * 0.7 + rnd.x * 9.0) * 0.10);
  float d = length(f - pos);
  float twinkle = 0.45 + 0.55 * sin(tSec * (1.8 + rnd.y * 2.4) + rnd.x * 19.0);
  return exp(-d * d / 0.0009) * step(0.84, rnd.y) * twinkle;
}

/* ---------- 3D Internal Bokeh Starlight Helper for Amethyst Crystals ---------- */
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

vec3 internalBokeh(vec3 p, float seed, float tSec) {
  vec3 acc = vec3(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    float scale = mix(5.8, 9.6, fl);
    vec3 sp = p * scale + vec3(seed * 2.7 + fl * 5.3, tSec * 0.08 * (fl + 1.0), -seed * 1.9);
    vec3 cell = floor(sp);
    vec3 f = fract(sp) - 0.5;
    float h1 = hash31(cell);
    float h2 = hash31(cell + 17.3);
    float h3 = hash31(cell + 43.1);
    vec3 off = (vec3(h1, h2, h3) - 0.5) * 0.58;
    float d = length(f - off);
    float size = mix(0.11, 0.075, h2);
    float twinkle = 0.55 + 0.45 * sin(tSec * (1.2 + h3 * 2.0) + h1 * 18.0);
    float speck = smoothstep(size, size * 0.12, d) * step(0.46, h1) * twinkle;
    // Amethyst / rose / subtle sapphire internal micro-bokeh matching target gem
    vec3 col = mix(vec3(0.55, 0.28, 0.92), vec3(1.0, 0.52, 0.82), h2);
    col = mix(col, vec3(1.0, 0.92, 0.98), smoothstep(0.82, 0.98, h3));
    col = mix(col, vec3(0.32, 0.62, 1.0), step(0.86, h1) * 0.55);
    acc += col * speck * mix(0.85, 0.55, fl);
  }
  return acc;
}

/* ---------- Analytic 20-Facet Dark Obsidian-Amethyst Glass Crystal ---------- */
// Exact 10 antipodal unit normals of a regular icosahedron (norm = sqrt(3))
const float INV_SQRT3 = 0.577350269;
const float PHI_N     = 0.934172359; // phi / sqrt(3)
const float INV_PHI_N = 0.356822090; // (1/phi) / sqrt(3)

vec3 getIcoNormal(int k) {
  if (k == 0) return vec3( INV_SQRT3,  INV_SQRT3,  INV_SQRT3);
  if (k == 1) return vec3(-INV_SQRT3,  INV_SQRT3,  INV_SQRT3);
  if (k == 2) return vec3( INV_SQRT3, -INV_SQRT3,  INV_SQRT3);
  if (k == 3) return vec3( INV_SQRT3,  INV_SQRT3, -INV_SQRT3);
  if (k == 4) return vec3(0.0,  INV_PHI_N,  PHI_N);
  if (k == 5) return vec3(0.0, -INV_PHI_N,  PHI_N);
  if (k == 6) return vec3( INV_PHI_N,  PHI_N, 0.0);
  if (k == 7) return vec3(-INV_PHI_N,  PHI_N, 0.0);
  if (k == 8) return vec3( PHI_N, 0.0,  INV_PHI_N);
  return vec3( PHI_N, 0.0, -INV_PHI_N);
}

vec4 shadeCrystal(
  vec2 localP,
  mat3 rotMat,
  vec3 beamDir,
  vec3 ptrDir,
  float energy,
  float seed,
  float tSec
) {
  // Local telephoto ray in crystal space (slightly taller gem proportion)
  vec3 roWorld = vec3(localP * 0.92, 3.2);
  vec3 rdWorld = normalize(vec3(localP * 0.20, -1.0));

  mat3 invRot = transpose(rotMat);
  vec3 ro = invRot * roWorld;
  vec3 rd = normalize(invRot * rdWorld);

  float tNear = -1e5;
  float tNear2 = -1e5;
  float tFar = 1e5;
  vec3 nNear = vec3(0.0, 0.0, 1.0);
  vec3 nNear2 = vec3(0.0, 0.0, 1.0);
  vec3 nFar = vec3(0.0, 0.0, -1.0);
  int idNear = 0;
  int idFar = 0;

  for (int k = 0; k < 10; k++) {
    vec3 n = getIcoNormal(k);
    float dSlab = 0.78 + 0.025 * sin(float(k) * 2.13 + seed * 3.7);
    float a = dot(ro, n);
    float b = dot(rd, n);
    if (abs(b) < 1e-5) {
      if (abs(a) > dSlab) return vec4(0.0);
      continue;
    }
    float t0 = (-dSlab - a) / b;
    float t1 = ( dSlab - a) / b;
    float sgn = 1.0;
    if (t0 > t1) {
      float tmp = t0; t0 = t1; t1 = tmp;
      sgn = -1.0;
    }
    vec3 entryN = -sgn * n;
    vec3 exitN  =  sgn * n;
    if (t0 > tNear) {
      tNear2 = tNear;
      nNear2 = nNear;
      tNear = t0;
      nNear = entryN;
      idNear = k * 2 + (sgn > 0.0 ? 0 : 1);
    } else if (t0 > tNear2) {
      tNear2 = t0;
      nNear2 = entryN;
    }
    if (t1 < tFar) {
      tFar = t1;
      nFar = exitN;
      idFar = k * 2 + (sgn > 0.0 ? 1 : 0);
    }
  }

  float thickness = tFar - tNear;
  if (thickness <= 0.0) return vec4(0.0);

  // Crisp glass silhouette AA
  float cov = smoothstep(0.0, 0.032, thickness);

  // Ultra-fine optical facet edge (no thick white ridge paint stripe!)
  float edgeGap = max(tNear - tNear2, 0.0);
  float edgeMask = 1.0 - smoothstep(0.0, 0.011, edgeGap);
  vec3 nObj = normalize(mix(nNear, nNear2, edgeMask * 0.22));

  vec3 N = normalize(rotMat * nObj);
  vec3 Nback = normalize(rotMat * nFar);
  vec3 V = -rdWorld;
  vec3 Lkey = normalize(vec3(-0.62, 0.52, 0.58)); // soft upper-left key matching target crystal
  vec3 Lbeam = normalize(beamDir);
  vec3 Lbot = normalize(vec3(0.05, -0.82, 0.56));
  vec3 Lptr = normalize(ptrDir);

  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 3.8);

  // True multi-depth Snell refraction inside smoky obsidian-amethyst glass
  vec3 hitObj = ro + rd * tNear;
  vec3 refrR = refract(rd, nObj, 1.0 / 1.54);
  vec3 refrG = refract(rd, nObj, 1.0 / 1.58);
  vec3 refrB = refract(rd, nObj, 1.0 / 1.63);
  vec3 midR = hitObj + refrR * (thickness * 0.38);
  vec3 midG = hitObj + refrG * (thickness * 0.42);
  vec3 midB = hitObj + refrB * (thickness * 0.46);
  vec3 deepObj = hitObj + refrG * (thickness * 0.80);

  // Subtle internal crystal facet ID tinting for authentic cut-glass plane contrast
  float frontFacetTone = hash31(vec3(float(idNear) * 1.7, seed, 1.0));
  float backFacetTone = hash31(vec3(float(idFar) * 2.3, seed, 3.0));

  // Rich smoky obsidian absorption (deep near-black core, translucent rose-plum edges)
  vec3 absorption = exp(-thickness * vec3(2.35, 4.10, 2.05));
  vec3 baseObsidian = vec3(0.015, 0.005, 0.026) * (0.65 + 0.7 * frontFacetTone);

  // Multi-layer internal bokeh starlight inside the dark glass crystal
  float cloud1 = fbm3(midG.xy * 3.8 + vec2(midG.z * 2.2 + seed, tSec * 0.08));
  float cloud2 = fbm3(deepObj.yz * 5.2 - vec2(deepObj.x * 2.8, seed));
  vec3 bokeh = internalBokeh(midG * 1.15, seed, tSec) * 1.35
             + internalBokeh(deepObj * 1.45 + 0.35, seed + 3.1, tSec) * 0.95;
  // Fine crystalline glitter facets suspended inside the stone
  float glitter = pow(hash31(floor(midG * 14.0 + vec3(seed, tSec * 0.05, 0.0))), 14.0);
  bokeh += vec3(1.0, 0.78, 0.94) * glitter * 1.65;

  // Subtle chromatic dispersion across refracted interior
  vec3 chromaVeil = vec3(
    fbm3(midR.xy * 4.2 + seed),
    cloud1,
    fbm3(midB.xy * 4.2 + seed + 0.5)
  );

  // Internal bounce illumination from back facets catching lower glow & central beam
  float backLitBeam = pow(max(dot(-Nback, Lbeam), 0.0), 2.0);
  float backLitBot  = pow(max(dot(-Nback, Lbot), 0.0), 1.8);
  float frontDiffBeam = max(dot(N, Lbeam), 0.0);
  float frontDiffKey  = max(dot(N, Lkey), 0.0);

  vec3 col = baseObsidian;
  vec3 amethyst = mix(vec3(0.20, 0.04, 0.34), vec3(0.78, 0.24, 0.60), cloud1 * 0.60 + cloud2 * 0.40);
  col += amethyst * absorption * (0.24 + 0.92 * backLitBot + 0.68 * backLitBeam + 0.28 * backFacetTone + 0.25 * energy);
  // Warm rose-magenta internal caustic glow along lower facets (matches image 3)
  col += vec3(0.95, 0.38, 0.66) * backLitBot * absorption * (0.58 + 0.42 * cloud2);
  // Refracted internal chromatic shimmer & glowing starlight bokeh visible through glass
  col += chromaVeil * vec3(0.30, 0.14, 0.48) * absorption * 0.32;
  col += bokeh * (0.28 + 0.72 * absorption) * (1.15 + 0.55 * backLitBeam + 0.35 * energy);

  // Delicate glassy facet-edge refraction highlight
  float edgeGlow = edgeMask * (0.16 + 0.38 * fresnel + 0.22 * frontDiffBeam);
  col += mix(vec3(0.58, 0.22, 0.68), vec3(1.0, 0.72, 0.90), frontDiffKey) * edgeGlow;

  // Fresnel glassy rim
  col += mix(vec3(0.36, 0.14, 0.60), vec3(0.98, 0.58, 0.84), frontDiffKey * 0.65 + frontDiffBeam * 0.35) * fresnel * (0.34 + 0.50 * frontDiffKey + 0.22 * energy);

  // Tight luminous pink-white specular glint on key facet (NO solid flat opaque grey triangle!)
  vec3 Hkey = normalize(Lkey + V);
  vec3 Hbeam = normalize(Lbeam + V);
  vec3 Hptr = normalize(Lptr + V);
  float keyAlign = pow(max(dot(N, Hkey), 0.0), 18.0);
  // Modulate specular by internal micro-caustics so it reads like shimmering glass, not matte plastic
  float specCaustic = 0.55 + 0.65 * fbm3(hitObj.xy * 7.5 + seed * 1.9);
  float sharpKey  = pow(max(dot(N, Hkey), 0.0), 96.0);
  float specBeam  = pow(max(dot(N, Hbeam), 0.0), 72.0) * 0.68;
  float specPtr   = pow(max(dot(N, Hptr), 0.0), 80.0) * (0.16 + 0.30 * energy);

  col += mix(vec3(1.0, 0.70, 0.90), vec3(1.0, 0.96, 1.0), 0.58) * (keyAlign * specCaustic * 0.78 + sharpKey * 1.65 + specBeam + specPtr);

  // Soft internal caustic sheen along lower-left silhouette matching target crystal
  float lowerRim = smoothstep(0.0, 0.5, -localP.y) * fresnel;
  col += vec3(0.92, 0.42, 0.70) * lowerRim * 0.48;

  return vec4(col, cov);
}

/* ---------- Reusable Magical Fluid Disc Shader (Used for 3D Intro Flight & Resting Floor) ---------- */
vec3 shadeFluidDisc(
  vec2 p,
  float r,
  float rFw,
  float z,
  float t,
  float aspect,
  float beamRise,
  float shadowFade,
  float introSwirlBoost,
  float discFade
) {
  // True advected UV field from incompressible Navier-Stokes solver:
  // swirls the ACTUAL cyan veins & magenta clouds on the floor directly (zero overlay, zero jelly snap-back!)
  vec2 fuv = clamp(p * 0.46 + 0.5, 0.01, 0.99);
  vec2 advUv = texture(uDyeTex, fuv).rg; // bound to plasmaFluid.warpTexture
  vec2 advP = (advUv - 0.5) / 0.46;
  vec2 waveGrad = vec2(0.0);
  float fDye = clamp(length(advUv - fuv) * 6.5, 0.0, 1.0);
  vec3 mixedDye = vec3(0.0);

  // Move the ACTUAL floor coordinates directly with the advected Navier-Stokes field!
  float rotA = introSwirlBoost;
  mat2 flowRot = mat2(cos(rotA), -sin(rotA), sin(rotA), cos(rotA));
  vec2 pFluid = flowRot * advP;
  vec2 q = pFluid + vec2(t * 0.731, t * 0.417) + vec2(uMotion * 0.022, -uMotion * 0.014);

  vec2 w = vec2(fbm(q * 1.85), fbm(q * 1.85 + vec2(5.2, 1.3)));
  float neb  = fbm(q * 2.6 + w * 1.85);
  float neb2 = fbm(q * 5.2 - w * 1.35 + 3.7);
  float fil  = ridged(q * 3.1 + w * 2.3);

  float h1 = fbm(q * 2.2 + w * 2.0 + 21.0);
  float h2 = fbm(q * 3.4 - w * 1.5 + 57.0);
  float hA = clamp((h1 - 0.30) / 0.46 + 0.08 * p.x, 0.0, 0.85);
  float hB = clamp((h2 - 0.30) / 0.46 - 0.08 * p.x, 0.0, 0.85);
  vec3 colA = palette(hA);
  vec3 colB = palette(0.85 - hB);
  float splashMix = smoothstep(0.40, 0.64, fbm(q * 2.8 + w * 2.5 + 90.0));
  vec3 hue = mix(colA, colB, splashMix);

  float redAmt = smoothstep(0.60, 0.76, fbm(q * 3.0 + w * 1.8 + 310.0));
  hue = mix(hue, RED, redAmt * 0.48);
  float blueAmt = smoothstep(0.58, 0.74, fbm(q * 2.7 - w * 1.6 + 420.0));
  hue = mix(hue, INDIGO, blueAmt * 0.55);
  float cy = fbm(q * 2.6 + w * 2.2 + 140.0);
  float cyAmt = smoothstep(0.42, 0.68, cy + 0.18 * smoothstep(0.24, 0.68, abs(p.x)));
  hue = mix(hue, CYAN, cyAmt * 0.84 * smoothstep(0.16, 0.50, abs(p.x)));

  float centerMix = exp(-r * r / 0.095);
  vec3 centerHue = mix(MAGENTA * 0.95, mix(MAGENTA, PINK, 0.72), smoothstep(0.30, 0.72, neb));
  hue = mix(hue, centerHue, centerMix * 0.90);

  float glow  = exp(-r * 2.4);
  float rb    = (r - 0.56) / 0.18;
  float band  = exp(-rb * rb) * 0.95 + 0.28 * smoothstep(0.12, 0.30, r) * (1.0 - smoothstep(0.42, 0.62, r));
  float ex    = abs(p.x) - 0.60;
  float ey    = (p.y + 0.06) / (p.y > -0.06 ? 0.16 : 0.26);
  float edges = exp(-(ex * ex / 0.022 + ey * ey));
  float farDim  = mix(1.18, 0.24, smoothstep(-0.1, 0.4, p.y));
  float sideOut = 1.0 - 0.88 * smoothstep(0.72, 1.02, abs(p.x));
  float disc  = 1.0 - smoothstep(0.62, 0.98, r);
  float mask  = ((glow * 0.72 + disc * 0.20 + band * 0.28) * farDim + edges * 0.62) * sideOut;

  float cloud = smoothstep(0.38, 0.80, neb);
  float blot  = smoothstep(0.48, 0.80, fbm(q * 4.0 + w * 3.0 + 200.0));
  float gate2 = smoothstep(0.34, 0.68, neb2);
  float intensity = mask * (0.04 + 0.98 * cloud * cloud + 0.78 * blot * blot) * gate2 * 1.28;
  float filaments = pow(fil, 3.2) * ((band * 0.58 + disc * 0.24 + glow * 0.42) * farDim + edges * 1.25) * sideOut * gate2;

  float zap = ridged(q * 8.4 + w * 3.4);
  float zapFine = ridged(q * 14.5 - w * 2.6 + 19.0);
  float cyanWisp = (pow(zap, 4.4) * 0.75 + pow(zapFine, 5.2) * 0.65) * (edges * 1.45 + cyAmt * disc * farDim * 0.82) * sideOut * 2.15;

  float marble = fbm(pFluid * vec2(7.0, 9.0) + 11.0);
  vec3 base = vec3(0.006, 0.002, 0.011) * (0.35 + 0.85 * marble);
  base += vec3(0.045, 0.008, 0.052) * exp(-r * 2.2);

  // Glowing inner ring + very faint ethereal perimeter circles during 3D intro flight, brightening smoothly on landing
  float rFluid = r;
  float settled = 1.0 - uDiscMode;
  float innerRingVis = mix(0.72, 1.0, settled);
  float outerRingVis = mix(0.24, 1.0, settled);
  float innerRing = ring(rFluid, 0.141, 0.0030, rFw) * 0.68 * innerRingVis;
  float bevel1 = ring(rFluid, 0.176, 0.0014, rFw) * 0.36 * mix(0.45, 1.0, settled);
  float bevel2 = ring(rFluid, 0.214, 0.0014, rFw) * 0.38 * mix(0.42, 1.0, settled);
  float midRing = ring(rFluid, 0.390, 0.0012, rFw) * 0.14 * outerRingVis;
  float outerRing1 = ring(rFluid, 0.585, 0.0013, rFw) * 0.52 * outerRingVis;
  float outerRing2 = ring(rFluid, 0.820, 0.0012, rFw) * 0.44 * outerRingVis;
  float grooveMask = (ring(rFluid, 0.173, 0.0018, rFw) * 0.45
                    + ring(rFluid, 0.211, 0.0020, rFw) * 0.52
                    + ring(rFluid, 0.581, 0.0022, rFw) * 0.54
                    + ring(rFluid, 0.816, 0.0022, rFw) * 0.44) * settled;
  float seamX = (p.x - 0.025) / 0.0020;
  float centerSeam = exp(-(seamX * seamX)) * smoothstep(0.15, 0.24, r) * smoothstep(0.0, -0.15, p.y) * 0.38 * settled;
  vec3 ringCol = mix(hue, vec3(1.0, 0.86, 0.96), 0.38);

  // Glowing center energy pool (always alive, warms further as hologram beam ignites)
  float poolPower = 0.72 + 0.35 * beamRise + 0.06 * sin(uMotion * 1.4);
  float pool = (exp(-pow(r / 0.133, 4.0)) * 0.85
             + exp(-r * r / 0.0035) * 2.25
             + exp(-r * r / 0.035) * 0.44) * poolPower;
  vec3 poolCol = mix(vec3(1.0, 0.38, 0.78), vec3(1.0, 0.96, 1.0), exp(-r * r / 0.006));

  vec3 floorCol = base;
  floorCol += hue * intensity * 0.96;
  floorCol += mix(hue, vec3(0.9, 0.85, 1.0), 0.15) * filaments * 0.90;
  floorCol += mix(CYAN, vec3(0.32, 0.68, 1.0), 0.22) * cyanWisp;

  // No separate dye overlay — the ACTUAL cyan veins, magenta clouds, and filaments swirl directly!

  // Living obsidian fluid swirls (integer harmonic 3.0 eliminates the atan wrap seam!)
  float swirlAngle = atan(pFluid.y, pFluid.x + 0.0001);
  float swirlNoise = fbm(q * vec2(3.0, 5.0) + vec2(13.4, -7.2));
  float swirlPhase = swirlAngle * 3.0 - r * 14.0 + (swirlNoise - 0.5) * 4.2 - uMotion * 0.68;
  float swirlWave = 0.5 + 0.5 * sin(swirlPhase);
  float swirlBands = pow(smoothstep(0.35, 0.92, swirlWave), 1.25);
  float swirlExtent = smoothstep(0.13, 0.25, r) * (1.0 - smoothstep(0.67, 0.91, r));
  float swirls = swirlBands * swirlExtent * (0.28 + 0.72 * neb2);
  float swirlShade = smoothstep(0.58, 0.96, 0.5 + 0.5 * sin(swirlPhase - 1.1)) * swirlExtent;
  vec3 swirlColor = mix(vec3(0.20, 0.08, 0.46), vec3(0.39, 0.065, 0.36), smoothstep(0.35, 0.72, neb));
  floorCol *= 1.0 - swirlShade * 0.26;

  float reflectionFade = (1.0 - smoothstep(-0.08, 0.10, p.y)) * exp(max(-p.y - 0.30, 0.0) * -0.35);
  float reflectionWobble = 0.006 * sin(p.y * 8.0 + swirlNoise * 5.0 + uMotion * 0.65);
  float centerReflection = exp(-pow((p.x - 0.024 - reflectionWobble) / 0.062, 2.0));
  float leftReflection = exp(-pow((p.x + 0.20 + reflectionWobble * 0.5) / 0.047, 2.0));
  float rightReflection = exp(-pow((p.x - 0.19 + reflectionWobble * 0.5) / 0.052, 2.0));
  float farLeftReflection = exp(-pow((p.x + 0.31 + reflectionWobble * 0.35) / 0.040, 2.0));
  float farRightReflection = exp(-pow((p.x - 0.30 + reflectionWobble * 0.35) / 0.042, 2.0));
  float reflectionGrain = 0.55 + 0.45 * fbm(pFluid * vec2(10.0, 2.6) + vec2(4.3, 19.0));
  float softReflections = (centerReflection * 0.62 + (leftReflection + rightReflection) * 0.40
                         + (farLeftReflection + farRightReflection) * 0.25)
                        * reflectionFade * reflectionGrain;

  floorCol *= (1.0 - clamp(grooveMask + centerSeam, 0.0, 0.84));
  float outerFloorTone = mix(0.32, 0.43, smoothstep(-0.20, 0.20, p.x));
  float sideGlassFade = mix(1.0, outerFloorTone, smoothstep(0.16, 0.55, abs(p.x)));
  floorCol *= sideGlassFade;
  floorCol = pow(max(floorCol, vec3(0.0)), vec3(1.22));

  floorCol += swirlColor * swirls * sideGlassFade * 1.18;
  floorCol += vec3(0.26, 0.12, 0.45) * softReflections * sideGlassFade * 0.74;
  floorCol += vec3(0.46, 0.12, 0.32) * centerReflection * reflectionFade * reflectionGrain * 0.20;

  floorCol += ringCol * innerRing;
  floorCol += mix(vec3(0.92, 0.52, 0.82), vec3(1.0, 0.88, 0.96), 0.55) * (bevel1 + bevel2);
  floorCol += mix(hue * 1.15 + vec3(0.14, 0.08, 0.18), vec3(0.94, 0.72, 0.92), 0.32) * midRing;
  floorCol += mix(hue * 1.1 + vec3(0.18, 0.12, 0.22), CYAN * 0.9 + vec3(0.24), smoothstep(0.38, 0.62, abs(p.x))) * outerRing1 * (0.34 + 0.48 * edges + 0.26 * intensity) * 0.45;
  floorCol += mix(hue * 1.1 + vec3(0.10, 0.08, 0.14), CYAN * 0.65 + vec3(0.12), smoothstep(0.35, 0.70, abs(p.x))) * outerRing2 * (0.28 + 0.36 * edges);
  vec3 perimeterGlowColor = mix(vec3(0.55, 0.20, 0.78), vec3(0.24, 0.58, 0.90), smoothstep(0.20, 0.60, abs(p.x)));
  floorCol += perimeterGlowColor * (ring(rFluid, 0.141, 0.012, rFw) * 0.18 + (ring(rFluid, 0.585, 0.014, rFw) * 0.16 + ring(rFluid, 0.820, 0.016, rFw) * 0.12) * 0.38) * settled;
  floorCol += poolCol * pool;

  float specRipple = 0.50 + 0.50 * fbm(pFluid * vec2(22.0, 5.5) + 3.7);
  float pyNeg = min(p.y, 0.0);
  float spillY = max(-p.y - 0.04, 0.0);
  float floorSpill = exp(-(p.x * p.x * 4.0 + spillY * spillY * 10.5)) * smoothstep(0.02, -0.08, p.y);
  floorCol += mix(vec3(0.54, 0.12, 0.52), vec3(0.88, 0.28, 0.70), exp(-r * 2.6)) * floorSpill * 0.30;

  float bxRef = (p.x - 0.024) / 0.044;
  float sxL = (p.x + 0.25) / 0.032;
  float sxR = (p.x - 0.22) / 0.036;
  float beamRefl = exp(-(bxRef * bxRef)) * smoothstep(0.0, -0.08, p.y) * exp(pyNeg * 2.0) * specRipple;
  float sideRefl = (exp(-(sxL * sxL)) + exp(-(sxR * sxR))) * smoothstep(-0.04, -0.18, p.y) * exp(pyNeg * 2.4) * specRipple * 0.56;
  floorCol += vec3(0.96, 0.34, 0.70) * (beamRefl * 0.42 + sideRefl) * beamRise;

  // Smoke-coupled EXCEL floor shadow (visibly drifts, stretches & billows WITH the cosmic smoke!)
  float textShadow = 0.0;
  if (uHasText > 0.5 && shadowFade > 0.005 && p.y < -0.02 && p.y > -0.56) {
    float desktopMix = smoothstep(0.5, 1.3, aspect);
    float ty = (-p.y - 0.050) / 0.405;
    float txScale = mix(mix(0.66, 0.475, desktopMix), 0.78, uMobile);
    float txOffset = mix(mix(0.0, 0.065, desktopMix), 0.0, uMobile);
    float tx = p.x / txScale + 0.5 + txOffset;
    if (tx > -0.10 && tx < 1.10 && ty > -0.10 && ty < 1.10) {
      // Calm shadow — stays locked in place while softly dissolving into mixed glow on hover (no jelly wobble!)
      vec2 tuv = vec2(tx, ty);
      float churn = fDye * 0.42;
      vec2 r1 = vec2(0.00825, 0.0150) * (1.0 + churn * 0.9);
      vec2 r2 = vec2(0.01875, 0.0345) * (1.0 + churn * 1.1);
      float textAlpha = texture(uTextTex, clamp(tuv, 0.0, 1.0)).a * 0.22;
      textAlpha += (texture(uTextTex, clamp(tuv + vec2( r1.x,  0.0), 0.0, 1.0)).a
                  + texture(uTextTex, clamp(tuv + vec2(-r1.x,  0.0), 0.0, 1.0)).a
                  + texture(uTextTex, clamp(tuv + vec2( 0.0,  r1.y), 0.0, 1.0)).a
                  + texture(uTextTex, clamp(tuv + vec2( 0.0, -r1.y), 0.0, 1.0)).a) * 0.11;
      textAlpha += (texture(uTextTex, clamp(tuv + vec2( r2.x,  r2.y * 0.7), 0.0, 1.0)).a
                  + texture(uTextTex, clamp(tuv + vec2(-r2.x,  r2.y * 0.7), 0.0, 1.0)).a
                  + texture(uTextTex, clamp(tuv + vec2( r2.x, -r2.y * 0.7), 0.0, 1.0)).a
                  + texture(uTextTex, clamp(tuv + vec2(-r2.x, -r2.y * 0.7), 0.0, 1.0)).a) * 0.085;
      float shFade = smoothstep(-0.02, 0.10, ty) * (1.0 - smoothstep(0.82, 1.02, ty));
      float shadow = clamp(textAlpha * (1.42 - churn * 0.55), 0.0, 1.0) * shFade * shadowFade;
      floorCol *= (1.0 - 0.88 * shadow);
      floorCol += mixedDye * shadow * 0.24;
      textShadow = shadow;
    }
  }

  floorCol += vec3(1.00, 0.72, 0.88) * beamRefl * 0.18 * beamRise;
  floorCol *= (1.0 - 0.55 * textShadow) * discFade;
  return floorCol;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  float viewportWidthCss = uRes.x / max(uDpr, 0.001);
  float belowMd = 1.0 - step(768.0, viewportWidthCss);
  float compactLayout = step(0.5, uLayout);
  float t = uTime;

  /* ---------- 5-Act Multiverse Intro Choreography Timings ---------- */
  // Act I & II (0.0 - 2.18s): Singularity seed -> smoky 3D disc quaternion-rotates to floor
  // Act III (2.16 - 2.46s): Starts strictly from the bottom floor core (poolY) & rockets upward!
  float beamT = clamp((uIntro - 2.16) / 0.30, 0.0, 1.0);
  float beamRise = beamT * beamT * (2.2 - 1.2 * beamT); // crisp bottom-up launch (never jumps to center!)
  // Act IV (2.32 - 3.58s): Top smoke canopy rises calmly upward from inside the hologram beam
  float cloudRiseT = smoothstep(2.32, 3.58, uIntro);
  float cloudBloom = smoothstep(2.32, 3.45, uIntro);
  // Act V (3.35 - 4.40s): EXCEL letters fall down from behind the canopy on their threads
  float shadowFade = smoothstep(3.55, 4.45, uIntro);
  float scrollDim = 1.0 - smoothstep(0.15, 0.95, uScroll) * 0.58;

  float fit = pow(min(1.0, aspect / 1.78), 0.55);
  float ax = aspect / fit;
  float compactProgress = clamp((aspect - 0.75) / 0.70, 0.0, 1.0);
  float responsiveCloudRatio = mix(0.93, 0.90, smoothstep(0.75, 0.80, aspect));
  responsiveCloudRatio = mix(responsiveCloudRatio, 859.0 / 1600.0, smoothstep(1.35, 1.45, aspect));
  float responsiveCloudTop = mix(0.30, 0.3101, compactProgress) - 0.025 * belowMd;
  float sceneScaleX = mix(1.0, responsiveCloudRatio * ax / 0.9544444, compactLayout);
  float floorAx = mix(ax, ax / sceneScaleX, compactLayout);

  float camH = uCamH + uParallax.y * 0.004;
  float poolY = uHorizon - camH;
  float below = uHorizon - uv.y;

  vec3 col = vec3(0.0);

  /* ================= 0. PURE OBSIDIAN VOID ================= */
  // Keep background clean black so the glowing smoke & crystals stand out sharply (zero blurry dots!)

  /* ================= 1. LIVING FLUID DISC (3D QUATERNION INTRO -> EXACT FLOOR) ================= */
  float zSafe = min(camH / max(below, 0.035), 4.0);
  float rSafe = length(vec2((uv.x - 0.5 - uParallax.x * 0.012) * floorAx * zSafe, zSafe - 1.0));
  float rFw = clamp(fwidth(rSafe), 0.0, 0.25);

  if (uDiscMode > 0.5) {
    // True 3D ray-plane intersection against the quaternion-rotated fluid disc!
    vec3 ro = vec3(0.0, camH, 0.0);
    vec3 rd = vec3((uv.x - 0.5 - uParallax.x * 0.012) * floorAx, uv.y - uHorizon, 1.0);
    vec3 discNormal = uDiscRot * vec3(0.0, 1.0, 0.0);
    float denom = dot(rd, discNormal);
    if (abs(denom) > 0.0005) {
      float tHit = dot(uDiscPos - ro, discNormal) / denom;
      if (tHit > 0.08 && tHit < 12.0) {
        vec3 hitWorld = ro + rd * tHit;
        vec3 local = transpose(uDiscRot) * (hitWorld - uDiscPos) / max(uDiscScale, 0.05);
        vec2 p = local.xz;
        float r = length(p);
        if (r < 1.38) {
          float discRfw = clamp(fwidth(r), 0.001, 0.06);
          // Organic billowing smoke boundary (Cartesian coords so there is ZERO atan seam!)
          float edgeNoise = fbm3(p * 2.8 + vec2(uMotion * 0.14, -uMotion * 0.11));
          float edgeWisp = fbm3(p * 4.6 - vec2(uMotion * 0.12, uMotion * 0.16) + 7.3);
          float raggedR = r + (edgeNoise - 0.5) * 0.42 + (edgeWisp - 0.5) * 0.24;
          float discEdge = 1.0 - smoothstep(0.46, 1.02, raggedR);
          float introSpin = (1.0 - smoothstep(0.88, 2.18, uIntro)) * 0.35 * uMotion;
          vec3 discCol = shadeFluidDisc(p, r, discRfw, tHit, t, aspect, beamRise, shadowFade, introSpin, uDiscAlpha * discEdge);
          // Quiet central singularity seed bloom as the multiverse begins to unfold
          float seedGlow = exp(-r * r * 14.0) * (1.0 - smoothstep(0.15, 1.15, uIntro)) * smoothstep(0.0, 0.25, uIntro);
          discCol += mix(vec3(0.95, 0.52, 0.88), vec3(1.0, 0.96, 1.0), exp(-r * r * 35.0)) * seedGlow * 1.35;
          col += discCol;
        }
      }
    }
  } else if ((compactLayout < 0.5 && below > 0.040) || (compactLayout > 0.5 && below > 0.0)) {
    float z = zSafe;
    vec2 p = vec2((uv.x - 0.5 - uParallax.x * 0.012) * floorAx * z, z - 1.0);
    float r = length(p);
    vec3 floorCol = shadeFluidDisc(p, r, rFw, z, t, aspect, beamRise, shadowFade, 0.0, 1.0);

    float horizonFade = mix(smoothstep(0.045, 0.075, below), smoothstep(0.0, 0.085, below), compactLayout);
    float distFade = exp(-max(z - 1.05, 0.0) * 1.3);
    float nearFade = mix(0.5, 1.0, smoothstep(0.3, 0.8, z));
    floorCol *= horizonFade * mix(0.08, 1.0, distFade) * nearFade;

    // Flowing side cyan veins & crimson sheen coupled directly with persistent Navier-Stokes warp field
    {
      vec2 fuvS = clamp(p * 0.46 + 0.5, 0.01, 0.99);
      vec2 advUvS = texture(uDyeTex, fuvS).rg;
      vec2 warpOffsetS = (advUvS - fuvS) / 0.46;
      vec2 s = vec2((uv.x - 0.5) * ax * 900.0 + 800.0, (1.0 - uv.y) * 900.0);
      vec2 sFlow = s + warpOffsetS * vec2(ax * 420.0, 260.0) + vec2(uMotion * 16.0, -uMotion * 7.0);
      vec2 warp = vec2(fbm(sFlow / vec2(90.0, 30.0)), fbm(sFlow / vec2(90.0, 30.0) + 7.3)) - 0.5;
      vec2 v = sFlow / vec2(62.0, 17.0) + warp * 3.2;
      float veins = pow(ridged(v), 3.0) * 1.5 + pow(ridged(v * 2.3 + 4.0), 5.0);
      vec2 dl = (s - vec2(205.0, 826.0)) / vec2(150.0, 40.0);
      vec2 dr = (s - vec2(1320.0, 830.0)) / vec2(165.0, 40.0);
      float left = exp(-dot(dl, dl));
      float right = exp(-dot(dr, dr));
      floorCol += vec3(0.08, 0.62, 0.82) * veins * (left + right * 0.9) * 1.15;
      floorCol += vec3(0.02, 0.09, 0.15) * (left + right);

      vec2 dc = (s - vec2(1110.0, 812.0)) / vec2(230.0, 38.0);
      floorCol += vec3(0.95, 0.10, 0.18) * exp(-dot(dc, dc)) * (0.45 + veins * 0.7);
    }

    col += floorCol;
  }

  /* ================= 2. UPWARD HOLOGRAPHIC LIGHT RAYS (FLOOR -> SKY) ================= */
  vec3 beamCol = vec3(0.0);
  float beamFront = 0.0;
  {
    float bx = (uv.x - 0.5 - uParallax.x * 0.006) * ax;
    float beamScale = sceneScaleX;
    float fieldOffset = mix(0.00111, 0.0, compactLayout);
    float bxCol = (bx - fieldOffset) / beamScale;
    float beamY = (1.0 - uv.y) * 900.0;
    float coreShiftPx = mix(4.0, 5.0, smoothstep(20.0, 150.0, beamY));
    coreShiftPx = mix(coreShiftPx, 8.0, smoothstep(150.0, 600.0, beamY));
    float coreOffset = mix(0.03556 + coreShiftPx / 900.0, 0.0, compactLayout);
    float bxCore = (bx - coreOffset * beamScale) / beamScale;

    // Beam launches strictly UPWARD from the bottom floor core (poolY) to top (1.10)
    float beamTopY = mix(poolY, 1.10, beamRise);
    float riseMask = 1.0 - smoothstep(beamTopY - 0.05, beamTopY + 0.01, uv.y);
    float riseHead = exp(-pow((uv.y - beamTopY) / 0.038, 2.0)) * smoothstep(0.0, 0.08, beamRise) * (1.0 - smoothstep(0.90, 1.0, beamRise));

    if (uv.y > poolY - 0.02 && abs(bxCol) < 0.30 && beamRise > 0.001) {
      float vMask = smoothstep(poolY - 0.016, poolY + 0.018, uv.y) * riseMask;

      // Upward-streaming fine holographic photon rays
      float yDrift = uv.y * 1.4 - uMotion * 0.16 - (1.0 - beamRise) * 2.5;
      float r1 = pow(noise(vec2(bxCol * 75.0,  yDrift * 0.45)), 2.0);
      float r2 = pow(noise(vec2(bxCol * 185.0 + 17.3, -yDrift * 0.55)), 2.8);
      float r3 = pow(noise(vec2(bxCol * 380.0 + 43.1,  yDrift * 0.35)), 3.6);
      float r4 = pow(noise(vec2(bxCol * 680.0 + 89.7, -yDrift * 0.50)), 4.2);
      float r5 = pow(noise(vec2(bxCol * 1050.0 + 131.2, yDrift * 0.30)), 4.8);
      float rays = r1 * 0.38 + r2 * 0.48 + r3 * 0.78 + r4 * 0.84 + r5 * 0.74;

      float sideBreak = smoothstep(0.22, 0.74, noise(vec2(bxCol * 42.0 + 6.7, uv.y * 2.2 - 0.06 * uMotion)));
      float edgeHair  = pow(noise(vec2(bxCol * 240.0 + 13.1, uv.y * 0.75 - 0.05 * uMotion)), 2.6);
      float yTop  = smoothstep(0.60, 0.98, uv.y);
      float yPool = exp(-max(uv.y - poolY, 0.0) / 0.13);

      float coreLeftPx = mix(84.0, 46.0, smoothstep(20.0, 150.0, beamY));
      float coreRightPx = mix(48.0, 46.0, smoothstep(20.0, 150.0, beamY));
      float lowerCoreMix = smoothstep(150.0, 600.0, beamY);
      coreLeftPx = mix(coreLeftPx, 14.0, lowerCoreMix);
      coreRightPx = mix(coreRightPx, 23.0, lowerCoreMix);
      float floorCoreMix = smoothstep(650.0, 710.0, beamY);
      coreLeftPx = mix(coreLeftPx, 20.0, floorCoreMix);
      coreRightPx = mix(coreRightPx, 20.0, floorCoreMix);
      float coreScale = mix(0.84, 0.95, lowerCoreMix);
      float responsiveCoreScale = aspect < 1.45 ? 0.75 : mix(0.75, 1.0, smoothstep(1.45, 1.70, aspect));
      float coreSigma = (bxCore < 0.0 ? coreLeftPx : coreRightPx) * coreScale * responsiveCoreScale / 900.0;

      float spineProfile = exp(-bxCore * bxCore / (coreSigma * coreSigma));
      float spineHalo = exp(-bxCore * bxCore / (coreSigma * coreSigma * 3.0));
      float spineTight = exp(-bxCore * bxCore / 0.00048);
      float curtain = exp(-bxCol * bxCol / 0.0115);
      float atmo = exp(-bxCol * bxCol / 0.0260) * 0.09;
      float sideThreadL = exp(-pow((bxCol + 0.124) / 0.020, 2.0)) * (0.18 + 0.82 * sideBreak) * (0.35 + 0.85 * edgeHair);
      float sideThreadR = exp(-pow((bxCol - 0.122) / 0.020, 2.0)) * (0.16 + 0.84 * sideBreak) * (0.35 + 0.85 * edgeHair);

      float edgeWaver = (noise(vec2(uv.y * 22.0 - uMotion * 0.08, 6.7)) - 0.5) * 0.045;
      float mobileBeamWidth = mix(1.0, 1.12, belowMd);
      float outerFade = 1.0 - smoothstep((0.108 + edgeWaver) * mobileBeamWidth, (0.195 + edgeWaver) * mobileBeamWidth, abs(bxCol));

      float coreVert = 0.48 + 1.15 * yTop + 1.45 * yPool;
      float sideVert = (0.34 + 0.56 * yTop + 0.90 * yPool) * (0.52 + 0.48 * sideBreak);

      vec3 rayCore  = vec3(1.00, 0.92, 0.97);
      vec3 rayMid   = vec3(0.98, 0.40, 0.74);
      vec3 rayOuter = vec3(0.84, 0.34, 0.76);
      vec3 rayCol = mix(rayMid, rayOuter, smoothstep(0.025, 0.13, abs(bxCol)));

      vec3 sideCol = rayCol * ((curtain * rays * 0.90 + (sideThreadL + sideThreadR) * (0.38 + 0.62 * rays) + atmo) * sideVert * outerFade) * 1.12;
      float fineStriation = 0.24 * r3 + 0.34 * r4 + 0.42 * r5;
      vec3 spineTint = mix(rayCore, rayMid, (1.0 - spineTight) * 0.12);
      vec3 spineCol = spineTint * ((spineProfile * 1.18 * (0.92 + 0.10 * rays) + spineHalo * 0.24) * coreVert);
      spineCol += vec3(1.00, 0.80, 0.92) * spineHalo * (0.08 + 0.12 * fineStriation) * coreVert;
      spineCol *= 0.72 * outerFade;

      beamCol = (sideCol * 0.94 + spineCol) * vMask;
      beamCol += rayCore * spineHalo * riseHead * 1.45;
      beamCol *= 1.0 - smoothstep(mix(0.120, 0.134, belowMd), mix(0.218, 0.244, belowMd), abs(bxCol));
      float navBeamFade = mix(0.18, 1.0, smoothstep(uNavBottom, uNavBottom + 20.0, beamY));
      beamCol *= navBeamFade;
      beamFront = smoothstep(0.024, 0.008, abs(bxCore));
    }
  }
    // Fine-scale luminous plasma smoke rising calmly across the bottom rim (no elastic curtain snap!)
    vec2 ambientP = (uv - 0.5) * vec2(aspect, 1.0);
    vec3 rimSmoke1 = plasmaSmoke(ambientP * 5.6 + vec2(0.0, -uMotion * 0.24), uMotion * 1.12, 1.1);
    vec3 rimSmoke2 = plasmaSmoke(ambientP * 8.2 + vec2(3.7, -uMotion * 0.34), uMotion * 1.32, 4.6);
    float rimY = smoothstep(poolY - 0.06, poolY + 0.015, uv.y) * exp(-max(uv.y - (poolY + 0.01), 0.0) * 17.0);
    float rimX = exp(-pow((uv.x - 0.5) * 1.35, 2.0));
    float rimMask = rimY * rimX;
    // Subtle cyan tint at outer edges matching the floor veins, lavender/magenta toward center
    vec3 rimTint = mix(vec3(1.0), vec3(0.45, 0.85, 1.0), smoothstep(0.24, 0.52, abs(uv.x - 0.5)) * 0.55);
    col += (rimSmoke1 * 0.88 + rimSmoke2 * 0.50) * rimTint * rimMask * 0.78 * smoothstep(1.8, 3.0, uIntro);

    col += beamCol * (1.0 - beamFront);

  /* ================= 3. ELUSIVE SMOKE-FLUID TOP CLOUD CANOPY ================= */
  if (uHasClouds > 0.5 && cloudBloom > 0.001) {
    float mobileMix = compactLayout;
    float cloudCx = mix(0.0150000, 0.0, compactLayout);
    float cloudW  = mix(0.9544444, responsiveCloudRatio * ax, compactLayout);
    float desktopStageScale = min(uRes.x / 1600.0, uRes.y / 900.0);
    float desktopStageTop = (uRes.y - 900.0 * desktopStageScale) * 0.5;
    float desktopCloudCy = 1.0 - (desktopStageTop + 240.5 * desktopStageScale) / uRes.y;
    float desktopCloudH = 287.0 * desktopStageScale / uRes.y;
    // Calmly rises ALL THE WAY UP from the exact bottom center of the liquid layer (poolY) to its resting height!
    float restCloudCy = mix(desktopCloudCy, 1.0 - responsiveCloudTop, mobileMix);
    float cloudCy = mix(poolY - 0.02, restCloudCy, cloudRiseT);
    float responsiveCloudH = responsiveCloudRatio * (287.0 / 859.0) * aspect;
    float cloudH = mix(desktopCloudH, responsiveCloudH, mobileMix);
    float cloudAx = mix(uRes.x / (900.0 * desktopStageScale), ax, mobileMix);

    float cloudBx = (uv.x - 0.5) * cloudAx;
    float unfurlScale = mix(0.14, 1.0, cloudBloom);
    // Calm continuous zero-gravity auto-floating levitation for the main canopy
    float floatX = sin(uMotion * 0.26) * 0.014;
    float floatY = sin(uMotion * 0.38) * 0.018 + cos(uMotion * 0.19) * 0.008;
    float qx = (cloudBx - cloudCx) / (cloudW * unfurlScale) + 0.5 + floatX;
    float qy = (cloudCy - uv.y) / (cloudH * unfurlScale) + 0.5 + floatY;

    if (qx > -0.10 && qx < 1.10 && qy > -0.15 && qy < 1.15) {
      vec2 tFuv = clamp(vec2(qx, qy), 0.01, 0.99);
      vec4 tFl = texture(uTopFluidTex, tFuv);
      vec2 tVel = (tFl.rg - 0.5) * 2.0;
      float tSheen = tFl.b;
      float tWisp = (tFl.a - 0.5) * 2.0;

      // Thick, continuously auto-floating dual-layer smoke curl (no circular water pinch holes!)
      float ct = uMotion * 0.48;
      float animMask = smoothstep(-0.08, 0.14, qx) * smoothstep(1.08, 0.86, qx)
                     * smoothstep(-0.12, 0.16, qy) * smoothstep(1.12, 0.84, qy);

      vec2 pC = vec2(qx * 2.4, qy * 1.9) + vec2(ct * 0.16, -ct * 0.12);
      float cU = fbm3(pC + vec2(0.0, 0.09));
      float cD = fbm3(pC - vec2(0.0, 0.09));
      float cR = fbm3(pC + vec2(0.09, 0.0));
      float cL = fbm3(pC - vec2(0.09, 0.0));
      vec2 smokeCurl = vec2(cU - cD, -(cR - cL)) * 0.072 * animMask;
      // Smooth slow-moving vertical billowing wave along wings of the canopy
      float wingBillow = sin(qx * 5.8 - ct * 0.85) * 0.024 * animMask;
      vec2 smokeDrift = clamp(tVel * 0.042, vec2(-0.048), vec2(0.048)) * animMask;

      vec2 flowA = vec2(qx, qy) + smokeCurl + smokeDrift + vec2(0.0, wingBillow);
      vec2 flowB = vec2(qx, qy) - smokeCurl * 0.78 + smokeDrift * 1.35 + vec2(sin(ct * 0.55 + qy * 3.0) * 0.016, -wingBillow * 0.85) * animMask;
      vec2 uvA = vec2(0.0942383 + flowA.x * 0.8354492, 0.0494792 + flowA.y * 0.7408854);
      vec2 uvB = vec2(0.0942383 + flowB.x * 0.8354492, 0.0494792 + flowB.y * 0.7408854);

      if (uvA.x > 0.004 && uvA.x < 0.996 && uvA.y > 0.004 && uvA.y < 0.996) {
        vec3 colA = texture(uCloudsTex, uvA).rgb;
        vec3 colB = (uvB.x > 0.004 && uvB.x < 0.996 && uvB.y > 0.004 && uvB.y < 0.996)
                  ? texture(uCloudsTex, uvB).rgb
                  : colA;
        vec3 rawCloud = mix(colA, colB, 0.42);

        float texEdge = smoothstep(0.005, 0.045, uvA.x) * smoothstep(0.995, 0.955, uvA.x)
                      * smoothstep(0.005, 0.045, uvA.y) * smoothstep(0.995, 0.955, uvA.y);
        float rawLum = max(rawCloud.r, max(rawCloud.g, rawCloud.b));
        float blackClean = smoothstep(0.008, 0.032, rawLum);

        float qDist = length(vec2((qx - 0.5) * 1.12, (qy - 0.62) * 1.65));
        float bloomR = cloudBloom * 1.08;
        float radialReveal = smoothstep(bloomR + 0.18, bloomR - 0.14, qDist) * smoothstep(0.0, 0.25, cloudBloom);

        // Volumetric cosmic smoke wisp layered softly over the canopy & stirred by pointer
        float mist = fbm3(vec2(qx * 4.2, qy * 3.2) - smokeDrift * 14.0 + vec2(ct * 0.22, -ct * 0.18));
        vec3 mistCol = mix(vec3(0.46, 0.18, 0.72), vec3(0.96, 0.42, 0.78), smoothstep(0.32, 0.72, mist));
        float foldLight = 1.0 + 0.08 * sin(qx * 7.0 - ct * 0.6) + tSheen * 0.28;
        vec3 cloudRgb = rawCloud * (texEdge * blackClean * radialReveal) * foldLight;
        cloudRgb += mistCol * (tSheen * 0.34 + max(tWisp, 0.0) * 0.14) * rawLum * texEdge * radialReveal;
        cloudRgb += mistCol * pow(mist, 2.2) * (0.14 + tSheen * 0.25) * texEdge * radialReveal * animMask;

        // EXACT silhouette edge-hugging smoke halo from dilated cloud alpha taps — ZERO rectangle border!
        vec2 dil = vec2(0.022, 0.042);
        vec3 s1 = texture(uCloudsTex, clamp(uvA + vec2( dil.x,  0.0), 0.0, 1.0)).rgb;
        vec3 s2 = texture(uCloudsTex, clamp(uvA + vec2(-dil.x,  0.0), 0.0, 1.0)).rgb;
        vec3 s3 = texture(uCloudsTex, clamp(uvA + vec2( 0.0,  dil.y), 0.0, 1.0)).rgb;
        vec3 s4 = texture(uCloudsTex, clamp(uvA + vec2( 0.0, -dil.y), 0.0, 1.0)).rgb;
        vec2 dil2 = dil * 2.1;
        vec3 s5 = texture(uCloudsTex, clamp(uvA + vec2( dil2.x,  dil2.y * 0.7), 0.0, 1.0)).rgb;
        vec3 s6 = texture(uCloudsTex, clamp(uvA + vec2(-dil2.x,  dil2.y * 0.7), 0.0, 1.0)).rgb;
        vec3 s7 = texture(uCloudsTex, clamp(uvA + vec2( dil2.x, -dil2.y * 0.7), 0.0, 1.0)).rgb;
        vec3 s8 = texture(uCloudsTex, clamp(uvA + vec2(-dil2.x, -dil2.y * 0.7), 0.0, 1.0)).rgb;
        vec3 blurredCol = (s1 + s2 + s3 + s4) * 0.16 + (s5 + s6 + s7 + s8) * 0.09;
        float dilLum = max(blurredCol.r, max(blurredCol.g, blurredCol.b));
        // Strongest right along the outer organic edges of the cloud silhouette, zero inside flat black void!
        float edgeAura = smoothstep(0.012, 0.18, dilLum) * (1.0 - smoothstep(0.18, 0.58, rawLum)) * texEdge * radialReveal;
        float bodyWisp = smoothstep(0.02, 0.28, rawLum) * texEdge * radialReveal;

        // Match exact local cloud color right along the silhouette!
        vec3 localTint = normalize(blurredCol + vec3(0.05, 0.02, 0.08)) * 1.15;
        vec3 canopyPlasma1 = plasmaSmoke(vec2(qx * 5.2, qy * 3.6) - smokeDrift * 10.0, uMotion * 1.12, 5.1);
        vec3 canopyPlasma2 = plasmaSmoke(vec2(qx * 7.8, qy * 5.2 + uMotion * 0.24), uMotion * 1.32, 8.7);
        col += (canopyPlasma1 * 0.96 + canopyPlasma2 * 0.56) * localTint * edgeAura * (1.15 + tSheen * 0.72);
        cloudRgb += (canopyPlasma1 * 0.56 + canopyPlasma2 * 0.32) * localTint * bodyWisp * (0.72 + tSheen * 0.68);

        float cloudVeil = smoothstep(0.025, 0.22, rawLum) * texEdge * radialReveal;
        col *= (1.0 - 0.62 * cloudVeil);
        vec3 cloudHdr = -log(max(vec3(1.0) - clamp(cloudRgb, 0.0, 0.96), vec3(0.04))) / uExposure;
        cloudHdr.b *= 0.92;
        col += cloudHdr;
      }
    }
  }

  col += beamCol * beamFront;

  /* ================= 5. INNER BEAM SMOKE & RISING MOTES ================= */
  {
    float wideSceneScale = min(uRes.x / 1600.0, uRes.y / 900.0);
    float wideStageTop = (uRes.y - 900.0 * wideSceneScale) * 0.5;
    float wideSmokeCenterY = wideStageTop + 686.0 * wideSceneScale;
    float compactCloudWidth = responsiveCloudRatio * uRes.x / uDpr;
    float compactSceneScale = compactCloudWidth / 859.0 * uDpr;
    float compactSmokeCenterY = mix(0.76, wideSmokeCenterY / uRes.y, compactProgress) * uRes.y;
    float ringCenterY = (1.0 - poolY) * uRes.y;
    compactSmokeCenterY = mix(compactSmokeCenterY, ringCenterY - 118.0 * uDpr, belowMd);
    float smokeScale = mix(wideSceneScale, compactSceneScale, compactLayout) * mix(1.0, 1.30, belowMd);
    float smokeCenterY = mix(wideSmokeCenterY, compactSmokeCenterY, compactLayout);
    float smokeOffsetX = mix(29.0 * wideSceneScale, 0.0, compactLayout);
    vec2 smokeP = vec2(
      ((uv.x - 0.5) * uRes.x - smokeOffsetX) / max(smokeScale, 0.0001),
      ((1.0 - uv.y) * uRes.y - smokeCenterY) / max(smokeScale, 0.0001)
    );
    float smokeReveal = smoothstep(2.10, 2.85, uIntro);
    if (smokeReveal > 0.01 && abs(smokeP.x) < 70.0 && abs(smokeP.y) < 78.0) {
      float warpA = fbm(smokeP * vec2(0.028, 0.034) + vec2(8.1, 2.7 + uMotion * 0.14));
      float warpB = fbm(smokeP * vec2(0.037, 0.029) + vec2(-4.2, 11.6 + uMotion * 0.11));
      vec2 warped = smokeP + vec2((warpA - 0.5) * 30.0, (warpB - 0.5) * 24.0);
      float n1 = fbm(warped * vec2(0.036, 0.029) + vec2(1.3, 8.2));
      float n2 = fbm(warped * vec2(0.061, 0.046) + vec2(7.4, -2.1));
      float n3 = fbm(warped * vec2(0.091, 0.067) + vec2(-5.6, 3.9));
      float bodyRadius = length(vec2(warped.x / 54.0, warped.y / 64.0));
      float edgeNoise = fbm(warped * vec2(0.075, 0.052) + vec2(4.9, -6.3));
      float smokeShape = 1.0 - smoothstep(0.76 + (edgeNoise - 0.5) * 0.26, 1.12 + (edgeNoise - 0.5) * 0.30, bodyRadius);
      float verticalFade = smoothstep(-68.0, -52.0, smokeP.y) * (1.0 - smoothstep(48.0, 68.0, smokeP.y));
      float smokeAlpha = min(smokeShape * verticalFade * mix(0.15, 0.35, smoothstep(0.12, 0.74, (n1 + n2 + n3) / 3.0)) * smokeReveal * 1.18, 0.42);
      vec3 smokeTint = mix(vec3(0.58, 0.38, 0.48), vec3(0.88, 0.70, 0.78), clamp(n1 * 0.62 + n3 * 0.38, 0.0, 1.0));
      col += smokeTint * smokeAlpha * 0.65;
    }

    // Curved Morphing Holographic Beam Projection:
    // EXCEL Logo Mark -> INSPIRE (JAN 15) -> INNOVATE (JAN 16) -> ENGINEER (JAN 17) -> loop!
    // Wraps around the curved 3D volume of the hologram beam and smoothly morphs between slots.
    if (uHasLogo > 0.5 && beamRise > 0.45) {
      float introGate = smoothstep(2.45, 3.15, uIntro);
      float cycleLen = 3.4;
      float totalT = max(uIntro - 2.45, 0.0);
      float phaseF = totalT / cycleLen;
      float currSlot = mod(floor(phaseF), 5.0);
      float nextSlot = mod(currSlot + 1.0, 5.0);
      float p = fract(phaseF); // 0..1 within current slot

      // Smooth morph window during last 28% of each cycle (0 -> 1 cross-morph into nextSlot)
      float morphT = smoothstep(0.72, 1.0, p);
      // Gentle rise & scale growth from bottom core only on very first entry
      float firstRise = smoothstep(0.0, 0.45, totalT / cycleLen);
      float centerY = mix(poolY + 0.04, poolY + 0.145, 1.0 - pow(1.0 - firstRise, 2.4));
      float scaleGrow = mix(0.55, 1.0, 1.0 - pow(1.0 - firstRise, 2.2));

      // Proportional square-aspect box centered cleanly inside the hologram beam
      float boxSize = 0.185 * scaleGrow;
      vec2 lDelta = vec2(((uv.x - 0.5) * aspect) / max(boxSize, 0.008), (centerY - uv.y) / max(boxSize, 0.008));
      // Gentle subtle cylindrical vertical arc (no horizontal clipping or stretching!)
      float curveX = lDelta.x * 1.04;
      float curveY = lDelta.y + (lDelta.x * lDelta.x) * 0.075;
      vec2 slotLocal = vec2(curveX, curveY) + 0.5;

      if (introGate > 0.01 && abs(lDelta.x) < 0.52 && abs(lDelta.y) < 0.56 && slotLocal.x > 0.005 && slotLocal.x < 0.995 && slotLocal.y > 0.005 && slotLocal.y < 0.995) {
        // Swirling energy warp peaking at mid-morph so shapes dissolve & re-form organically
        float morphEnergy = sin(morphT * 3.14159265);
        vec2 mWarp = (vec2(
          fbm3(slotLocal * 5.0 + vec2(uMotion * 0.8, 0.0)),
          fbm3(slotLocal * 5.0 + vec2(4.2, -uMotion * 0.8))
        ) - 0.5) * 0.065 * morphEnergy;

        vec2 currUv = vec2((currSlot + clamp(slotLocal.x + mWarp.x, 0.004, 0.996)) / 5.0, clamp(slotLocal.y + mWarp.y, 0.004, 0.996));
        vec2 nextUv = vec2((nextSlot + clamp(slotLocal.x - mWarp.x, 0.004, 0.996)) / 5.0, clamp(slotLocal.y - mWarp.y, 0.004, 0.996));
        vec2 e = vec2(0.0008, 0.0040);

        float aCurr = texture(uLogoTex, currUv).a;
        float eCurr = length(vec2(
          texture(uLogoTex, currUv + vec2( e.x, 0.0)).a - texture(uLogoTex, currUv - vec2( e.x, 0.0)).a,
          texture(uLogoTex, currUv + vec2(0.0,  e.y)).a - texture(uLogoTex, currUv - vec2(0.0,  e.y)).a
        ));
        float aNext = texture(uLogoTex, nextUv).a;
        float eNext = length(vec2(
          texture(uLogoTex, nextUv + vec2( e.x, 0.0)).a - texture(uLogoTex, nextUv - vec2( e.x, 0.0)).a,
          texture(uLogoTex, nextUv + vec2(0.0,  e.y)).a - texture(uLogoTex, nextUv - vec2(0.0,  e.y)).a
        ));

        float aMorphed = mix(aCurr, aNext, morphT);
        float eMorphed = mix(eCurr, eNext, morphT);
        float wire = clamp(eMorphed * 1.45 + aMorphed * 0.65, 0.0, 1.0);
        float scanlines = 0.76 + 0.24 * sin(frag.y * 1.5 - uMotion * 8.0);
        vec3 holoCol = mix(vec3(0.42, 0.88, 1.0), vec3(1.0, 0.44, 0.88), 0.5 + 0.5 * sin(slotLocal.x * 4.5 - uMotion * 1.4));
        holoCol = mix(holoCol, vec3(1.0, 0.95, 1.0), smoothstep(0.40, 0.92, wire));
        col += holoCol * (wire * 0.95 + aMorphed * morphEnergy * 0.55) * scanlines * introGate;
      }
    }

    // Background dots/motes removed for a clean obsidian sky matching the glowing crystal smoke
  }

  /* ================= 6. LIVE EXCEL HANGING THREADS ================= */
  for (int i = 0; i < 10; i++) {
    float sAlpha = uStringB[i].z;
    if (sAlpha <= 0.005) continue;
    vec2 aPx = uStringA[i].xy * uRes;
    vec2 bPx = uStringA[i].zw * uRes;
    float d = sdSegment(frag, aPx, bPx);
    if (d < 1.8) {
      float lineCov = 1.0 - smoothstep(0.35, 1.25, d);
      float emerge = smoothstep(uStringB[i].x, uStringB[i].y, uv.y);
      col += vec3(0.98, 0.82, 0.92) * lineCov * emerge * sAlpha * 0.68;
    }
  }

  /* ================= 7. HOLOGRAPHIC CHROME EXCEL LETTERS ================= */
  if (uHasLetters > 0.5) {
    for (int i = 0; i < 5; i++) {
      vec4 st = uLetterState[i];
      float reveal = st.w;
      if (reveal <= 0.005) continue;

      vec4 rect = uLetterRect[i];
      vec2 rel = (uv - rect.xy) / max(rect.zw, vec2(1e-4));
      if (abs(rel.x) > 1.38 || abs(rel.y) > 1.38) continue;

      // Apply live pendulum swing + 3D interactive perspective tilt
      float cs = cos(-st.x), sn = sin(-st.x);
      vec2 pRot = mat2(cs, -sn, sn, cs) * (rel * vec2(1.0, rect.w / max(rect.z, 1e-4)));
      pRot.y /= max(rect.w / max(rect.z, 1e-4), 1e-4);

      // Subtle 3D foreshortening from tilt
      float persp = 1.0 + pRot.x * st.z * 0.14 - pRot.y * st.y * 0.14;
      vec2 qLocal = pRot / max(persp, 0.72);
      vec2 luv = vec2(qLocal.x * 0.5 + 0.5, 0.5 - qLocal.y * 0.5);

      if (luv.x > 0.005 && luv.x < 0.995 && luv.y > 0.005 && luv.y < 0.995) {
        // Holographic bottom-to-top projection reveal (luv.y = 1 at bottom -> 0 at top)
        float scanFront = 1.0 - reveal;
        float holoMask = smoothstep(scanFront - 0.08, scanFront + 0.03, luv.y);
        float scanBeam = exp(-pow((luv.y - scanFront) / 0.055, 2.0)) * (1.0 - smoothstep(0.88, 1.0, reveal));

        // Restrained chromatic split ONLY during initial materialization (none on hover!)
        float holoIntensity = (1.0 - smoothstep(0.65, 1.0, reveal));
        float ca = (0.012 * holoIntensity) * (0.6 + 0.4 * sin(luv.y * 28.0 - uMotion * 20.0));
        float u0 = (float(i) + clamp(luv.x - ca, 0.004, 0.996)) / 5.0;
        float u1 = (float(i) + clamp(luv.x,      0.004, 0.996)) / 5.0;
        float u2 = (float(i) + clamp(luv.x + ca, 0.004, 0.996)) / 5.0;
        float vS = clamp(luv.y, 0.004, 0.996);

        vec4 sR = texture(uLettersTex, vec2(u0, vS));
        vec4 sG = texture(uLettersTex, vec2(u1, vS));
        vec4 sB = texture(uLettersTex, vec2(u2, vS));
        float alpha = max(sG.a, max(sR.a, sB.a) * 0.6) * holoMask;

        if (alpha > 0.01) {
          vec3 letterCol = vec3(sR.r, sG.g, sB.b);
          // Match crisp rose-silver chrome grade from mockup
          float isL = uLetterFx[i].z;
          vec3 chromeTint = mix(vec3(1.18, 1.02, 1.15), vec3(1.22, 0.98, 1.10), isL);
          letterCol *= chromeTint * (1.04 + uLetterFx[i].x * 0.16 + uLetterFx[i].y * 0.28);

          // Holographic horizontal scanlines while projecting
          float scanlines = 0.78 + 0.22 * sin(frag.y * 1.4 - uMotion * 24.0);
          letterCol = mix(letterCol, mix(letterCol * scanlines, mix(MAGENTA, vec3(0.85, 0.72, 1.0), 0.45) * 1.2, 0.35), holoIntensity * 0.8);
          // Subtle leading holographic projection edge
          letterCol += vec3(1.0, 0.78, 0.95) * scanBeam * 1.35;
          // Physical metallic specular sheen sweeping across the letter as it tilts toward cursor
          float sheen = exp(-pow(luv.x - (0.5 + st.z * 0.68), 2.0) * 11.0) * (uLetterFx[i].x * 0.32 + uLetterFx[i].y * 0.65);
          letterCol += vec3(1.0, 0.90, 0.98) * sheen;

          col = mix(col, letterCol, clamp(alpha * smoothstep(0.0, 0.22, reveal), 0.0, 1.0));
        }
      }

      // Organic, noise-warped soft plasma smoke billowing off each EXCEL letter (ZERO hard stencil cutout!)
      float lReveal = smoothstep(0.30, 1.0, reveal);
      if (lReveal > 0.02 && luv.x > -0.26 && luv.x < 1.26 && luv.y > -0.26 && luv.y < 1.26) {
        float slotBase = float(i) / 5.0;
        float slotW = 1.0 / 5.0;
        vec2 lSmokeP = (uv - rect.xy) / max(rect.w * 0.85, 0.02);
        // Warp letter sampling coords with flowing curl-noise so the outer smoke edge is feathery & organic!
        vec2 sWarp = (vec2(
          fbm3(lSmokeP * 2.6 + vec2(0.0, -uMotion * 0.35)),
          fbm3(lSmokeP * 2.6 + vec2(5.1, -uMotion * 0.28))
        ) - 0.5) * 0.22;
        vec2 wl = luv + sWarp;
        float aC = texture(uLettersTex, vec2(slotBase + clamp(wl.x, 0.004, 0.996) * slotW, clamp(wl.y, 0.004, 0.996))).a;
        vec2 ld = vec2(0.042, 0.13);
        float aBlur = (texture(uLettersTex, vec2(slotBase + clamp(wl.x + ld.x, 0.004, 0.996) * slotW, clamp(wl.y, 0.004, 0.996))).a
                     + texture(uLettersTex, vec2(slotBase + clamp(wl.x - ld.x, 0.004, 0.996) * slotW, clamp(wl.y, 0.004, 0.996))).a
                     + texture(uLettersTex, vec2(slotBase + clamp(wl.x, 0.004, 0.996) * slotW, clamp(wl.y + ld.y, 0.004, 0.996))).a
                     + texture(uLettersTex, vec2(slotBase + clamp(wl.x, 0.004, 0.996) * slotW, clamp(wl.y - ld.y, 0.004, 0.996))).a
                     + texture(uLettersTex, vec2(slotBase + clamp(wl.x + ld.x * 1.4, 0.004, 0.996) * slotW, clamp(wl.y + ld.y, 0.004, 0.996))).a
                     + texture(uLettersTex, vec2(slotBase + clamp(wl.x - ld.x * 1.4, 0.004, 0.996) * slotW, clamp(wl.y + ld.y, 0.004, 0.996))).a
                     + texture(uLettersTex, vec2(slotBase + clamp(wl.x + ld.x * 1.4, 0.004, 0.996) * slotW, clamp(wl.y - ld.y, 0.004, 0.996))).a
                     + texture(uLettersTex, vec2(slotBase + clamp(wl.x - ld.x * 1.4, 0.004, 0.996) * slotW, clamp(wl.y - ld.y, 0.004, 0.996))).a) * 0.125;
        float softMask = pow(clamp(aC * 0.35 + aBlur * 0.95, 0.0, 1.0), 1.35);
        float boxFade = smoothstep(1.26, 0.80, max(abs(luv.x - 0.5) * 2.0, abs(luv.y - 0.5) * 2.0));
        vec3 lPlasma = plasmaSmoke(lSmokeP * 2.3 + vec2(0.0, -uMotion * 0.30), uMotion * 1.18, 11.0 + float(i) * 2.3);
        col += lPlasma * softMask * boxFade * (0.95 + uLetterFx[i].x * 0.45) * lReveal;
      }

      // Procedural 4-point chrome star glints on key corners of each letter
      float glintStrength = smoothstep(0.70, 1.0, reveal) * (0.48 + 0.52 * sin(uMotion * 2.1 + float(i) * 1.7) + uLetterFx[i].x * 0.95 + uLetterFx[i].y * 1.45);
      if (glintStrength > 0.02) {
        vec2 gOff = i == 0 ? vec2(-0.34, -0.34)
                  : i == 1 ? vec2( 0.00,  0.02)
                  : i == 2 ? vec2(-0.32,  0.05)
                  : i == 3 ? vec2( 0.28,  0.34)
                  :          vec2( 0.34, -0.34);
        // Rotate the 4-point glint by exact inverse of pRot (-st.x => +st.x column-major!)
        float gCs = cos(st.x), gSn = sin(st.x);
        vec2 gScaled = gOff * vec2(1.0, rect.w / max(rect.z, 1e-4));
        vec2 gOffRot = vec2(gCs * gScaled.x + gSn * gScaled.y, -gSn * gScaled.x + gCs * gScaled.y);
        gOffRot.y /= max(rect.w / max(rect.z, 1e-4), 1e-4);
        vec2 gPos = rect.xy + gOffRot * rect.zw;
        vec2 gDelta = (uv - gPos) * vec2(aspect, 1.0);
        float gl = starGlint(gDelta, rect.w * 0.46, uMotion * 0.25 + float(i) * 0.6);
        col += vec3(1.0, 0.86, 0.96) * gl * glintStrength * 0.95;
      }
    }
  }

  /* ================= 8. RAYTRACED GLOWING OBSIDIAN-AMETHYST CRYSTALS ================= */
  for (int i = 0; i < 5; i++) {
    vec4 cg = uCrystalGeom[i];
    vec4 cm = uCrystalMeta[i];
    float cAlpha = cm.z;
    if (cAlpha <= 0.005) continue;

    vec2 cordTopPx = vec2(cg.w, cm.x) * uRes;
    vec2 crystalCenterPx = cg.xy * uRes;
    float radiusPx = cg.z * uRes.y;
    vec2 cordDir = normalize(crystalCenterPx - cordTopPx);
    // Extend cord well into the crystal center (drawn behind the stone) so there is NEVER a gap!
    vec2 cordEndPx = crystalCenterPx - cordDir * (radiusPx * 0.36);
    float dCord = sdSegment(frag, cordTopPx, cordEndPx);
    if (dCord < 1.6 && frag.y >= cordEndPx.y) {
      float cordCov = 1.0 - smoothstep(0.28, 0.95, dCord);
      float cordFade = smoothstep(0.0, 0.85, (cordTopPx.y - frag.y) / max(cordTopPx.y - cordEndPx.y, 1.0));
      col += vec3(0.92, 0.80, 0.94) * cordCov * (0.24 + 0.52 * cordFade) * cAlpha * (0.76 + 0.24 * cm.y);
    }

    // Continuous smooth rising smoke aura (no interval puff popping!) + subtle lagging trail on drag
    vec2 smokeCenterPx = mix(crystalCenterPx, uCrystalSmoke[i].xy * uRes, 0.55);
    vec2 smokeDeltaPx = frag - smokeCenterPx;
    vec2 deltaPx = frag - crystalCenterPx;
    float smokeDist2 = dot(smokeDeltaPx, smokeDeltaPx);
    if (smokeDist2 < radiusPx * radiusPx * 16.0) {
      float dNorm = sqrt(smokeDist2) / max(radiusPx, 1.0);
      vec2 auraP = smokeDeltaPx / max(radiusPx, 1.0);
      vec2 trailDir = uCrystalSmoke[i].zw * 10.0;
      vec2 flameP = vec2(auraP.x * 1.05 - trailDir.x * max(dNorm - 0.25, 0.0) * 0.35, (auraP.y - 0.32) * 0.72 - trailDir.y * max(dNorm - 0.25, 0.0) * 0.35);
      vec3 cPlasma1 = plasmaSmoke(flameP * 1.35, uMotion * 1.12, cm.w * 3.7);
      vec3 cPlasma2 = plasmaSmoke(auraP * 1.95 + vec2(0.0, -uMotion * 0.35), uMotion * 1.35, cm.w * 5.1);
      float pulse = 0.88 + 0.12 * sin(uMotion * 1.35 + cm.w * 3.1);
      float coreAura = exp(-dNorm * dNorm * 0.58);
      float upwardTail = exp(-pow(auraP.x * 0.95, 2.0)) * smoothstep(-0.7, 0.4, auraP.y) * exp(-max(auraP.y - 0.5, 0.0) * 0.75);
      col += (cPlasma1 * 0.92 + cPlasma2 * 0.52) * (coreAura * 1.12 + upwardTail * 0.84) * pulse * (0.85 + 0.70 * cm.y) * cAlpha;
      float cSparks = plasmaSparks(auraP, 3.6, uMotion * 1.25, cm.w * 5.2)
                    + plasmaSparks(auraP, 6.2, uMotion * 1.45, cm.w * 8.4) * 0.6;
      col += vec3(0.95, 0.72, 1.0) * cSparks * exp(-dNorm * 0.62) * 0.95 * cAlpha;
    }
    float dist2 = dot(deltaPx, deltaPx);

    // Tight bounding-disc culling before raytracing
    if (dist2 < radiusPx * radiusPx * 1.15) {
      vec2 localP = deltaPx / max(radiusPx, 1.0);
      vec3 beamDir = normalize(vec3(0.5 - cg.x, 0.42 - cg.y, 0.34));
      vec3 ptrDir  = normalize(vec3(uPointer.x - cg.x, uPointer.y - cg.y, 0.42));
      vec4 gem = shadeCrystal(localP, uCrystalRot[i], beamDir, ptrDir, cm.y, cm.w, uMotion);
      if (gem.a > 0.001) {
        col = mix(col, gem.rgb, clamp(gem.a * cAlpha, 0.0, 1.0));
      }
    }
  }

  /* ================= 9. FLOOR BLOOM SCATTER & HORIZON HAZE ================= */
  vec2 bs = vec2((uv.x - 0.5) * floorAx, uv.y - poolY);
  float scatter = (exp(-(bs.x * bs.x / 0.07 + bs.y * bs.y / 0.0035)) * 0.18
                 + exp(-(bs.x * bs.x / 0.006 + bs.y * bs.y / 0.0005)) * 0.52)
                 * beamRise;
  col += vec3(0.86, 0.38, 0.82) * scatter;

  float above = uv.y - (uHorizon - 0.060);
  float haze = exp(-max(above, 0.0) / 0.03) * exp(-bs.x * bs.x / 0.5) * smoothstep(-0.03, 0.0, above);
  col += vec3(0.35, 0.12, 0.45) * haze * 0.14 * beamRise;

  outColor = vec4(max(col * scrollDim, vec3(0.0)), 1.0);
}
`;

/** Pass 3A: Bright-pass + Kawase Downsample */
const BLOOM_EXTRACT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexel;
out vec4 outColor;

void main() {
  vec3 c = texture(uTex, vUv).rgb * 0.25;
  c += texture(uTex, vUv + vec2( uTexel.x,  uTexel.y)).rgb * 0.1875;
  c += texture(uTex, vUv + vec2(-uTexel.x,  uTexel.y)).rgb * 0.1875;
  c += texture(uTex, vUv + vec2( uTexel.x, -uTexel.y)).rgb * 0.1875;
  c += texture(uTex, vUv + vec2(-uTexel.x, -uTexel.y)).rgb * 0.1875;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float knee = smoothstep(0.62, 1.35, lum);
  outColor = vec4(c * knee, 1.0);
}
`;

/** Pass 3B: Dual-Kawase Blur Tap */
const KAWASE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uOffset;
out vec4 outColor;

void main() {
  vec3 c = texture(uTex, vUv).rgb * 0.20;
  c += texture(uTex, vUv + vec2( uOffset.x,  uOffset.y)).rgb * 0.20;
  c += texture(uTex, vUv + vec2(-uOffset.x,  uOffset.y)).rgb * 0.20;
  c += texture(uTex, vUv + vec2( uOffset.x, -uOffset.y)).rgb * 0.20;
  c += texture(uTex, vUv + vec2(-uOffset.x, -uOffset.y)).rgb * 0.20;
  outColor = vec4(c, 1.0);
}
`;

/** Pass 3C: Final HDR Bloom Composite + ACES Filmic Tone-Mapping + Dither */
const COMPOSITE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uExposure;
uniform float uIntro;
out vec4 outColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 fromC = vUv - 0.5;
  vec3 scene = texture(uScene, vUv).rgb;
  vec3 bloom = texture(uBloom, vUv).rgb;
  vec3 hdr = scene + bloom * 0.52;

  // Filmic exposure curve matching the deep obsidian aesthetic
  vec3 col = vec3(1.0) - exp(-hdr * uExposure);
  // Subtle cinematic vignette
  float vig = 1.0 - dot(fromC * vec2(0.85, 0.65), fromC * vec2(0.85, 0.65)) * 0.35;
  col *= vig;
  // 8-bit dither prevents dark banding
  col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

/* ========================================================================== */
/*  GL & MATH HELPERS                                                         */
/* ========================================================================== */

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("WebGL2 shader compile error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function linkProgram(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vert);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("WebGL2 program link error:", gl.getProgramInfoLog(prog));
    return null;
  }
  return prog;
}

interface FboTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

function createFbo(
  gl: WebGL2RenderingContext,
  w: number,
  h: number,
  useHalfFloat: boolean,
): FboTarget {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);

  if (useHalfFloat) {
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA16F,
      w,
      h,
      0,
      gl.RGBA,
      gl.HALF_FLOAT,
      null,
    );
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0,
    );
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      // Safe fallback to RGBA8 on devices without half-float linear FBO support
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        w,
        h,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        tex,
        0,
      );
    }
  } else {
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0,
    );
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex, w, h };
}

function destroyFbo(gl: WebGL2RenderingContext, target: FboTarget | null) {
  if (!target) return;
  gl.deleteFramebuffer(target.fbo);
  gl.deleteTexture(target.tex);
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/* ---------- Unit Quaternion Helpers for 3D Fluid Disc Intro ---------- */
type Quat = [number, number, number, number]; // [x, y, z, w]

function quatFromAxisAngle(
  ax: number,
  ay: number,
  az: number,
  angle: number,
): Quat {
  const len = Math.hypot(ax, ay, az) || 1;
  const s = Math.sin(angle * 0.5) / len;
  return [ax * s, ay * s, az * s, Math.cos(angle * 0.5)];
}

function quatMultiply(a: Quat, b: Quat): Quat {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

function quatSlerp(a: Quat, b: Quat, t: number): Quat {
  let bx = b[0],
    by = b[1],
    bz = b[2],
    bw = b[3];
  let cosHalf = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
  if (cosHalf < 0) {
    cosHalf = -cosHalf;
    bx = -bx;
    by = -by;
    bz = -bz;
    bw = -bw;
  }
  if (cosHalf > 0.9995) {
    const rx = a[0] + (bx - a[0]) * t;
    const ry = a[1] + (by - a[1]) * t;
    const rz = a[2] + (bz - a[2]) * t;
    const rw = a[3] + (bw - a[3]) * t;
    const inv = 1 / (Math.hypot(rx, ry, rz, rw) || 1);
    return [rx * inv, ry * inv, rz * inv, rw * inv];
  }
  const halfTheta = Math.acos(Math.min(1, cosHalf));
  const sinHalf = Math.sqrt(1 - cosHalf * cosHalf);
  const wa = Math.sin((1 - t) * halfTheta) / sinHalf;
  const wb = Math.sin(t * halfTheta) / sinHalf;
  return [
    a[0] * wa + bx * wb,
    a[1] * wa + by * wb,
    a[2] * wa + bz * wb,
    a[3] * wa + bw * wb,
  ];
}

function writeQuatMat3(out: Float32Array, q: Quat) {
  const [x, y, z, w] = q;
  const x2 = x + x,
    y2 = y + y,
    z2 = z + z;
  const xx = x * x2,
    xy = x * y2,
    xz = x * z2;
  const yy = y * y2,
    yz = y * z2,
    zz = z * z2;
  const wx = w * x2,
    wy = w * y2,
    wz = w * z2;
  // Column-major 3x3 for WebGL
  out[0] = 1 - (yy + zz);
  out[1] = xy + wz;
  out[2] = xz - wy;
  out[3] = xy - wz;
  out[4] = 1 - (xx + zz);
  out[5] = yz + wx;
  out[6] = xz + wy;
  out[7] = yz - wx;
  out[8] = 1 - (xx + yy);
}

function writeEulerMat3(
  out: Float32Array,
  offset: number,
  rx: number,
  ry: number,
  rz: number,
) {
  const cx = Math.cos(rx),
    sx = Math.sin(rx);
  const cy = Math.cos(ry),
    sy = Math.sin(ry);
  const cz = Math.cos(rz),
    sz = Math.sin(rz);
  out[offset] = cy * cz;
  out[offset + 1] = cy * sz;
  out[offset + 2] = -sy;
  out[offset + 3] = sx * sy * cz - cx * sz;
  out[offset + 4] = sx * sy * sz + cx * cz;
  out[offset + 5] = sx * cy;
  out[offset + 6] = cx * sy * cz + sx * sz;
  out[offset + 7] = cx * sy * sz - sx * cz;
  out[offset + 8] = cx * cy;
}

/** Computes responsive wordmark bounding box in CSS pixels matching the original CSS rules. */
function computeWordmarkBox(viewW: number, viewH: number) {
  const aspect = viewW / Math.max(viewH, 1);
  if (aspect >= 1.45) {
    const stageW = Math.min(viewW, (viewH * 16) / 9);
    const stageH = Math.min(viewH, (viewW * 9) / 16);
    const stageLeft = (viewW - stageW) * 0.5;
    const stageTop = (viewH - stageH) * 0.5;
    return {
      left: stageLeft + (BOX_X / STAGE_W) * stageW,
      top: stageTop + (BOX_Y / STAGE_H) * stageH,
      width: (BOX_W / STAGE_W) * stageW,
      height: (BOX_H / STAGE_H) * stageH,
    };
  }

  let width = 0.78 * viewW;
  let centerY = 0.48 * viewH;
  let centerX = 0.5 * viewW;

  if (aspect >= 0.75 && aspect < 0.8) {
    centerY = 0.392 * viewH + 0.11733333 * viewW;
    width = Math.max(
      0.63 * viewW,
      Math.min(0.78 * viewW, 1.8 * viewH - 1.62 * viewW),
    );
  } else if (aspect >= 0.8 && aspect < 1.35) {
    centerY = 0.392 * viewH + 0.11733333 * viewW;
    width = 0.63 * viewW;
  } else if (aspect >= 1.35) {
    centerX = 0.5 * viewW + 0.095156 * viewW - 0.128461 * viewH;
    centerY = 0.5504 * viewH;
    width = Math.max(
      0.378125 * viewW,
      Math.min(0.63 * viewW, 4.93425 * viewH - 3.025 * viewW),
    );
  }
  if (viewW < 768) {
    centerY = 0.495 * viewH;
  }
  const height = width * (BOX_H / BOX_W);
  return {
    left: centerX - width * 0.5,
    top: centerY - height * 0.5,
    width,
    height,
  };
}

/* ========================================================================== */
/*  COMPONENT                                                                 */
/* ========================================================================== */

export default function HeroCanvas({
  onLayoutChange,
  onNavReveal,
  onReady,
}: {
  onLayoutChange?: (layout: SceneLayout) => void;
  onNavReveal?: (revealed: boolean) => void;
  onReady?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      onNavReveal?.(true);
      onReady?.();
      return;
    }

    const canHalfFloat = Boolean(
      gl.getExtension("EXT_color_buffer_half_float") ||
      gl.getExtension("EXT_color_buffer_float"),
    );

    const fluidProg = linkProgram(gl, QUAD_VERT, FLUID_FRAG);
    const topFluidProg = linkProgram(gl, QUAD_VERT, TOP_FLUID_FRAG);
    const sceneProg = linkProgram(gl, QUAD_VERT, SCENE_FRAG);
    const extractProg = linkProgram(gl, QUAD_VERT, BLOOM_EXTRACT_FRAG);
    const kawaseProg = linkProgram(gl, QUAD_VERT, KAWASE_FRAG);
    const compositeProg = linkProgram(gl, QUAD_VERT, COMPOSITE_FRAG);
    if (
      !fluidProg ||
      !topFluidProg ||
      !sceneProg ||
      !extractProg ||
      !kawaseProg ||
      !compositeProg
    )
      return;

    // Shared fullscreen triangle VAO
    const vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Real incompressible Navier-Stokes Space Plasma solver (PavelDoGreat-style)
    const plasmaFluid = new SpacePlasmaFluid(gl, vao, canHalfFloat);

    // Dedicated Top Canopy interactive fluid ping-pong FBOs (192x96)
    const TOP_FLUID_W = 192;
    const TOP_FLUID_H = 96;
    let topFluidRead = createFbo(gl, TOP_FLUID_W, TOP_FLUID_H, canHalfFloat);
    let topFluidWrite = createFbo(gl, TOP_FLUID_W, TOP_FLUID_H, canHalfFloat);
    const clearFluid = () => {
      plasmaFluid.clear();
      for (const f of [topFluidRead, topFluidWrite]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, f.fbo);
        gl.viewport(0, 0, f.w, f.h);
        gl.clearColor(0.5, 0.5, 0.0, 0.5);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    clearFluid();

    let sceneFbo: FboTarget | null = null;
    let bloomHalf: FboTarget | null = null;
    let bloomQtrA: FboTarget | null = null;
    let bloomQtrB: FboTarget | null = null;

    // Precompute letter layout geometry relative to the 605x169 wordmark box
    const preLetters = LETTER_SPECS.map((spec) => {
      const scale = spec.target.h / spec.core.h;
      const sx = spec.scaleX;
      const pngW = spec.img.width * scale * sx;
      const pngH = spec.img.height * scale;
      const scaledCoreW = spec.core.w * scale * sx;
      const targetCx = spec.target.x + spec.target.w / 2 + spec.offsetX;
      const coreLeft = targetCx - scaledCoreW / 2;
      const pngLeft = coreLeft - spec.core.x * scale * sx;
      const pngTop = spec.target.y + spec.offsetY - spec.core.y * scale;
      // Copy strings into mutable array so we can auto-snap each attachY to the real opaque pixel!
      const strings = spec.strings.map((st) => ({
        x: st.x as number,
        attachY: st.attachY as number,
        cloudEdgeY: st.cloudEdgeY as number,
        // Exact normalized position within the letter PNG [0..1]
        uInPng: (st.x - pngLeft) / pngW,
        vInPng: (st.attachY - pngTop) / pngH,
      }));
      return {
        ...spec,
        strings,
        pngLeft,
        pngTop,
        pngW,
        pngH,
        relCx: (pngLeft + pngW * 0.5 - BOX_X) / BOX_W,
        relCy: (pngTop + pngH * 0.5 - BOX_Y) / BOX_H,
        relHalfW: (pngW * 0.5) / BOX_W,
        relHalfH: (pngH * 0.5) / BOX_H,
        targetRelCx: (spec.target.x + spec.target.w * 0.5 - BOX_X) / BOX_W,
        targetRelCy: (spec.target.y + spec.target.h * 0.5 - BOX_Y) / BOX_H,
        targetRelHalfW: (spec.target.w * 0.5) / BOX_W,
        targetRelHalfH: (spec.target.h * 0.5) / BOX_H,
      };
    });

    // Uniform locations
    const fLoc = {
      uPrev: gl.getUniformLocation(fluidProg, "uPrev"),
      uTexel: gl.getUniformLocation(fluidProg, "uTexel"),
      uDt: gl.getUniformLocation(fluidProg, "uDt"),
      uTime: gl.getUniformLocation(fluidProg, "uTime"),
      uPtr: gl.getUniformLocation(fluidProg, "uPtr"),
      uPtrVel: gl.getUniformLocation(fluidProg, "uPtrVel"),
      uImpact: gl.getUniformLocation(fluidProg, "uImpact"),
    };
    const tfLoc = {
      uPrev: gl.getUniformLocation(topFluidProg, "uPrev"),
      uTexel: gl.getUniformLocation(topFluidProg, "uTexel"),
      uDt: gl.getUniformLocation(topFluidProg, "uDt"),
      uTime: gl.getUniformLocation(topFluidProg, "uTime"),
      uPtr: gl.getUniformLocation(topFluidProg, "uPtr"),
      uPtrVel: gl.getUniformLocation(topFluidProg, "uPtrVel"),
    };
    const sLoc = {
      uRes: gl.getUniformLocation(sceneProg, "uRes"),
      uTime: gl.getUniformLocation(sceneProg, "uTime"),
      uMotion: gl.getUniformLocation(sceneProg, "uMotion"),
      uIntro: gl.getUniformLocation(sceneProg, "uIntro"),
      uScroll: gl.getUniformLocation(sceneProg, "uScroll"),
      uMobile: gl.getUniformLocation(sceneProg, "uMobile"),
      uLayout: gl.getUniformLocation(sceneProg, "uLayout"),
      uDpr: gl.getUniformLocation(sceneProg, "uDpr"),
      uHorizon: gl.getUniformLocation(sceneProg, "uHorizon"),
      uCamH: gl.getUniformLocation(sceneProg, "uCamH"),
      uExposure: gl.getUniformLocation(sceneProg, "uExposure"),
      uNavBottom: gl.getUniformLocation(sceneProg, "uNavBottom"),
      uParallax: gl.getUniformLocation(sceneProg, "uParallax"),
      uPointer: gl.getUniformLocation(sceneProg, "uPointer"),
      uPulses: gl.getUniformLocation(sceneProg, "uPulses"),
      uDiscRot: gl.getUniformLocation(sceneProg, "uDiscRot"),
      uDiscPos: gl.getUniformLocation(sceneProg, "uDiscPos"),
      uDiscScale: gl.getUniformLocation(sceneProg, "uDiscScale"),
      uDiscAlpha: gl.getUniformLocation(sceneProg, "uDiscAlpha"),
      uDiscMode: gl.getUniformLocation(sceneProg, "uDiscMode"),
      uCrystalGeom: gl.getUniformLocation(sceneProg, "uCrystalGeom"),
      uCrystalMeta: gl.getUniformLocation(sceneProg, "uCrystalMeta"),
      uCrystalSmoke: gl.getUniformLocation(sceneProg, "uCrystalSmoke"),
      uSmokeTrail: gl.getUniformLocation(sceneProg, "uSmokeTrail"),
      uCrystalRot: gl.getUniformLocation(sceneProg, "uCrystalRot"),
      uLetterRect: gl.getUniformLocation(sceneProg, "uLetterRect"),
      uLetterState: gl.getUniformLocation(sceneProg, "uLetterState"),
      uLetterFx: gl.getUniformLocation(sceneProg, "uLetterFx"),
      uStringA: gl.getUniformLocation(sceneProg, "uStringA"),
      uStringB: gl.getUniformLocation(sceneProg, "uStringB"),
      uRimSway: gl.getUniformLocation(sceneProg, "uRimSway"),
      uFluidTex: gl.getUniformLocation(sceneProg, "uFluidTex"),
      uDyeTex: gl.getUniformLocation(sceneProg, "uDyeTex"),
      uTopFluidTex: gl.getUniformLocation(sceneProg, "uTopFluidTex"),
      uTextTex: gl.getUniformLocation(sceneProg, "uTextTex"),
      uHasText: gl.getUniformLocation(sceneProg, "uHasText"),
      uCloudsTex: gl.getUniformLocation(sceneProg, "uCloudsTex"),
      uHasClouds: gl.getUniformLocation(sceneProg, "uHasClouds"),
      uLettersTex: gl.getUniformLocation(sceneProg, "uLettersTex"),
      uHasLetters: gl.getUniformLocation(sceneProg, "uHasLetters"),
      uLogoTex: gl.getUniformLocation(sceneProg, "uLogoTex"),
      uHasLogo: gl.getUniformLocation(sceneProg, "uHasLogo"),
    };
    const eLoc = {
      uTex: gl.getUniformLocation(extractProg, "uTex"),
      uTexel: gl.getUniformLocation(extractProg, "uTexel"),
    };
    const kLoc = {
      uTex: gl.getUniformLocation(kawaseProg, "uTex"),
      uOffset: gl.getUniformLocation(kawaseProg, "uOffset"),
    };
    const cLoc = {
      uScene: gl.getUniformLocation(compositeProg, "uScene"),
      uBloom: gl.getUniformLocation(compositeProg, "uBloom"),
      uExposure: gl.getUniformLocation(compositeProg, "uExposure"),
      uIntro: gl.getUniformLocation(compositeProg, "uIntro"),
    };

    // Load textures (floor reflection, clouds, and 5-slot EXCEL letter atlas)
    let alive = true;
    let hasText = 0;
    let hasClouds = 0;
    let hasLetters = 0;
    let hasLogo = 0;

    const loadTex = (src: string, onReady: () => void) => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([0, 0, 0, 0]),
      );

      const img = new window.Image();
      const upload = () => {
        if (!alive) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          img,
        );
        onReady();
      };
      img.onload = upload;
      img.src = src;
      if (img.complete && img.naturalWidth > 0) upload();
      return tex;
    };

    const textTex = loadTex(wordmarkReflectionTexture.src, () => {
      hasText = 1;
    });
    const cloudsTex = loadTex(cloudsImg.src, () => {
      hasClouds = 1;
    });
    // Build 4-slot holographic beam atlas (2048x512): [EXCEL logo icon | INSPIRE | INNOVATE | ENGINEER]
    const logoTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, logoTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 0]),
    );
    const holoCanvas = document.createElement("canvas");
    holoCanvas.width = 512 * 5;
    holoCanvas.height = 512;
    const holoCtx = holoCanvas.getContext("2d");
    const drawHoloWords = () => {
      if (!holoCtx) return;
      holoCtx.save();
      holoCtx.textAlign = "center";
      holoCtx.textBaseline = "middle";

      // Slot 1: INSPIRE / INNOVATE / ENGINEER stacked cleanly
      const cx1 = 512 + 256;
      const lines = ["INSPIRE", "INNOVATE", "ENGINEER"];
      const lineYs = [156, 256, 356];
      holoCtx.font = '300 44px "Josefin Sans", "Urbanist", system-ui, sans-serif';
      holoCtx.fillStyle = "rgba(255,255,255,0.42)";
      holoCtx.strokeStyle = "#ffffff";
      holoCtx.lineWidth = 1.8;
      lines.forEach((word, li) => {
        const chars = word.split("");
        const sp = word.length > 7 ? 42 : 46;
        const startX = cx1 - ((chars.length - 1) * sp) * 0.5;
        chars.forEach((ch, ci) => {
          holoCtx.fillText(ch, startX + ci * sp, lineYs[li]);
          holoCtx.strokeText(ch, startX + ci * sp, lineYs[li]);
        });
      });

      // Slots 2, 3, 4: Small "JAN" above huge "15" / "16" / "17"
      ["15", "16", "17"].forEach((day, di) => {
        const cx = (di + 2) * 512 + 256;
        holoCtx.font = '300 46px "Josefin Sans", "Urbanist", system-ui, sans-serif';
        holoCtx.lineWidth = 2.0;
        holoCtx.fillStyle = "rgba(255,255,255,0.42)";
        const jChars = ["J", "A", "N"];
        const jSp = 54;
        const jStart = cx - jSp;
        jChars.forEach((ch, ci) => {
          holoCtx.fillText(ch, jStart + ci * jSp, 152);
          holoCtx.strokeText(ch, jStart + ci * jSp, 152);
        });
        holoCtx.font = '300 285px "Josefin Sans", "Urbanist", system-ui, sans-serif';
        holoCtx.lineWidth = 3.8;
        holoCtx.fillStyle = "rgba(255,255,255,0.36)";
        holoCtx.fillText(day, cx, 348);
        holoCtx.strokeText(day, cx, 348);
      });
      holoCtx.restore();
    };
    const logoImage = new window.Image();
    const uploadHoloAtlas = () => {
      if (!alive || !holoCtx) return;
      holoCtx.clearRect(0, 0, holoCanvas.width, holoCanvas.height);
      // Slot 0: crop just the EXCEL ribbon icon centered cleanly
      const sx = logoImage.width * 0.012;
      const sy = logoImage.height * 0.03;
      const sw = logoImage.width * 0.345;
      const sh = logoImage.height * 0.94;
      const pad = 42;
      const maxDim = 512 - pad * 2;
      const fitScale = Math.min(maxDim / Math.max(sw, 1), maxDim / Math.max(sh, 1));
      const dw = sw * fitScale;
      const dh = sh * fitScale;
      holoCtx.drawImage(logoImage, sx, sy, sw, sh, 256 - dw * 0.5, 256 - dh * 0.5, dw, dh);
      // Slots 1-3: INSPIRE / INNOVATE / ENGINEER
      drawHoloWords();
      gl.bindTexture(gl.TEXTURE_2D, logoTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, holoCanvas);
      hasLogo = 1;
    };
    logoImage.onload = uploadHoloAtlas;
    logoImage.src = excelLogoImg.src;
    if (logoImage.complete && logoImage.naturalWidth > 0) uploadHoloAtlas();

    // Build 5-slot 2560x512 GPU atlas from the 5 exact EXCEL letter PNGs
    const lettersTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, lettersTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 0]),
    );

    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = 512 * 5;
    atlasCanvas.height = 512;
    const atlasCtx = atlasCanvas.getContext("2d");
    let loadedLetterCount = 0;
    LETTER_SPECS.forEach((spec, idx) => {
      const img = new window.Image();
      const drawSlot = () => {
        if (!alive || !atlasCtx) return;
        atlasCtx.clearRect(idx * 512, 0, 512, 512);
        atlasCtx.drawImage(img, idx * 512 + 2, 2, 508, 508);

        // Auto-detect exact topmost OPAQUE pixel (alpha > 140) on each string column!
        const pl = preLetters[idx];
        if (pl && pl.strings.length > 0) {
          const slotData = atlasCtx.getImageData(idx * 512, 0, 512, 512).data;
          for (const st of pl.strings) {
            const colX = Math.max(4, Math.min(507, Math.round(st.uInPng * 508 + 2)));
            let hitY = -1;
            for (let py = 0; py < 512; py++) {
              const a = slotData[(py * 512 + colX) * 4 + 3];
              if (a > 140) {
                hitY = py;
                break;
              }
            }
            if (hitY >= 0) {
              // Tuck 4 atlas pixels inside the solid chrome body so there is NEVER a visible gap
              const vSolid = Math.min(0.98, (hitY + 4 - 2) / 508);
              st.attachY = pl.pngTop + vSolid * pl.pngH;
              st.vInPng = vSolid;
            }
          }
        }

        loadedLetterCount += 1;
        if (loadedLetterCount === LETTER_SPECS.length) {
          gl.bindTexture(gl.TEXTURE_2D, lettersTex);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            atlasCanvas,
          );
          hasLetters = 1;
        }
      };
      img.onload = drawSlot;
      img.src = spec.img.src;
      if (img.complete && img.naturalWidth > 0) drawSlot();
    });

    // Physics state for 5 crystals & 5 letters (elastic rubber-thread 2D drag + bounce!)
    const crystalStates = CRYSTAL_SPECS.map((c, idx) => ({
      angle: 0,
      angVel: 0,
      stretch: 0,
      stretchVel: 0,
      rotX: 0.3 + idx * 0.45,
      rotY: c.seed * 1.1,
      rotZ: 0,
      spinX: 0,
      spinY: 0,
      energy: 0,
      anchorX: 0,
      anchorY: 0,
      cx: 0,
      cy: 0,
      smokeX: 0,
      smokeY: 0,
      smokeInit: false,
      rPx: 30,
      cordLen: 180,
    }));

    const letterStates = LETTER_SPECS.map(() => ({
      swing: 0,
      swingVel: 0,
      bobY: 0,
      bobVel: 0,
      dragX: 0,
      dragXVel: 0,
      tiltX: 0,
      tiltY: 0,
      flare: 0,
      cx: 0,
      cy: 0,
      halfW: 50,
      halfH: 50,
    }));

    // Reusable uniform upload buffers (zero GC per frame)
    const uPulsesBuf = new Float32Array(16);
    const uDiscRotBuf = new Float32Array(9);
    const uCrystalGeomBuf = new Float32Array(20);
    const uCrystalMetaBuf = new Float32Array(20);
    const uCrystalSmokeBuf = new Float32Array(20);
    const uSmokeTrailBuf = new Float32Array(80);
    const uCrystalRotBuf = new Float32Array(45);

    // 20 stationary world-space smoke trail puffs emitted where moving crystals pass
    const smokeTrail = Array.from({ length: 20 }, () => ({
      x: 0.5,
      y: 0.5,
      vx: 0,
      vy: 0.03,
      decay: 0.65,
      life: 0,
      radiusV: 0.03,
    }));
    let trailCursor = 0;
    let trailEmitTimer = 0;
    const uLetterRectBuf = new Float32Array(20);
    const uLetterStateBuf = new Float32Array(20);
    const uLetterFxBuf = new Float32Array(20);
    const uStringABuf = new Float32Array(40);
    const uStringBBuf = new Float32Array(40);

    const pulses = Array.from({ length: 4 }, () => ({
      x: 0.5,
      y: 0.2,
      time: -10_000,
      strength: 0,
    }));
    let pulseIdx = 0;
    let floorClickBurst = 0;
    let topClickBurst = 0;
    const emitPulse = (clientX: number, clientY: number, strength = 1.0) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const ny = Math.max(0, Math.min(1, 1 - clientY / h));
      pulses[pulseIdx] = {
        x: Math.max(0, Math.min(1, clientX / w)),
        y: ny,
        time: performance.now(),
        strength,
      };
      pulseIdx = (pulseIdx + 1) % 4;
      // Strictly route click puff ONLY to the layer under the pointer!
      if (ny < 0.34) {
        floorClickBurst = Math.min(1.2, floorClickBurst + strength);
      } else if (ny > 0.52) {
        topClickBurst = Math.min(1.0, topClickBurst + strength);
      }
    };

    // Pointer & interaction state (with smooth inertial velocity envelope: slow attack -> gentle coast decay!)
    const ptr = {
      x: 0.5,
      y: 0.5,
      tx: 0.5,
      ty: 0.5,
      clientX: 0,
      clientY: 0,
      vx: 0,
      vy: 0,
      iVx: 0, // inertial smoothed velocity X
      iVy: 0, // inertial smoothed velocity Y
      strength: 0,
      targetStrength: 0,
      active: false,
    };
    const parallax = { x: 0, y: 0 };
    let draggedCrystal = -1;
    let draggedLetter = -1;
    let hoveredCrystal = -1;
    let hoveredLetter = -1;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMoved = false;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let reducedMotion = reducedMotionQuery.matches;
    let introStart = reducedMotion
      ? performance.now() - 10_000
      : performance.now();
    let navRevealed = true;
    onNavReveal?.(true);

    let sceneLayout = getSceneLayout(
      window.innerWidth,
      document.documentElement.clientHeight,
    );
    onLayoutChange?.(sceneLayout);
    let dpr = 1;
    let viewW = Math.max(1, window.innerWidth);
    let viewH = Math.max(1, document.documentElement.clientHeight);

    const resize = () => {
      viewW = Math.max(1, window.innerWidth);
      viewH = Math.max(1, document.documentElement.clientHeight);
      const nextLayout = getSceneLayout(viewW, viewH);
      if (nextLayout !== sceneLayout) {
        sceneLayout = nextLayout;
        onLayoutChange?.(nextLayout);
      }
      const compact = sceneLayout === "tablet" || sceneLayout === "mobile";
      dpr = Math.min(
        window.devicePixelRatio || 1,
        compact ? CONFIG.mobileMaxDpr : CONFIG.maxDpr,
      );
      const w = Math.max(2, Math.floor(viewW * dpr));
      const h = Math.max(2, Math.floor(viewH * dpr));
      if (canvas.width !== w || canvas.height !== h || !sceneFbo) {
        canvas.width = w;
        canvas.height = h;
        destroyFbo(gl, sceneFbo);
        destroyFbo(gl, bloomHalf);
        destroyFbo(gl, bloomQtrA);
        destroyFbo(gl, bloomQtrB);
        sceneFbo = createFbo(gl, w, h, canHalfFloat);
        bloomHalf = createFbo(
          gl,
          Math.max(2, w >> 1),
          Math.max(2, h >> 1),
          canHalfFloat,
        );
        bloomQtrA = createFbo(
          gl,
          Math.max(2, w >> 2),
          Math.max(2, h >> 2),
          canHalfFloat,
        );
        bloomQtrB = createFbo(
          gl,
          Math.max(2, w >> 2),
          Math.max(2, h >> 2),
          canHalfFloat,
        );
      }
    };
    resize();

    const hitTestCrystal = (cx: number, cy: number) => {
      if (window.scrollY > viewH * 0.85) return -1;
      for (let i = crystalStates.length - 1; i >= 0; i--) {
        const st = crystalStates[i];
        const r = Math.max(st.rPx * 1.25, 28);
        const dx = cx - st.cx;
        const dy = cy - st.cy;
        if (dx * dx + dy * dy <= r * r) return i;
      }
      return -1;
    };

    const hitTestLetter = (cx: number, cy: number) => {
      if (window.scrollY > viewH * 0.85) return -1;
      for (let i = 0; i < letterStates.length; i++) {
        const ls = letterStates[i];
        if (
          Math.abs(cx - ls.cx) <= ls.halfW &&
          Math.abs(cy - ls.cy) <= ls.halfH
        )
          return i;
      }
      return -1;
    };

    const pluckLetter = (
      idx: number,
      clientX: number,
      clientY: number,
      strong: boolean,
    ) => {
      const ls = letterStates[idx];
      if (!ls) return;
      const dir = (idx % 2 === 0 ? 1 : -1) * (strong ? 1 : 0.35);
      ls.swingVel += dir * (strong ? 0.28 : 0.08);
      ls.bobVel += strong ? 0.032 : 0.008;
      ls.flare = Math.min(1.0, ls.flare + (strong ? 0.72 : 0.25));
      if (letterStates[idx - 1])
        letterStates[idx - 1].swingVel -= dir * (strong ? 0.08 : 0.02);
      if (letterStates[idx + 1])
        letterStates[idx + 1].swingVel -= dir * (strong ? 0.08 : 0.02);
      if (strong) {
        // Localized letter sway ONLY — never disturbs unrelated floor/cloud layers!
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (window.scrollY > viewH * 0.85) return;
      if (
        e.target instanceof Element &&
        e.target.closest("nav, a, button, section:not(#home)")
      )
        return;

      const cHit = hitTestCrystal(e.clientX, e.clientY);
      if (cHit >= 0) {
        draggedCrystal = cHit;
        dragStartX = e.clientX;
        dragMoved = false;
        crystalStates[cHit].energy = 1.1;
        document.body.style.cursor = "grabbing";
        return;
      }

      const lHit = hitTestLetter(e.clientX, e.clientY);
      if (lHit >= 0) {
        draggedLetter = lHit;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragMoved = false;
        document.body.style.cursor = "grabbing";
        return;
      }

      emitPulse(e.clientX, e.clientY, 1.1);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (window.scrollY > viewH * 0.95) return;
      if (
        e.target instanceof Element &&
        e.target.closest("nav, a, button, section:not(#home)")
      ) {
        ptr.targetStrength = 0;
        ptr.active = false;
        return;
      }
      const nx = Math.max(0, Math.min(1, e.clientX / viewW));
      const ny = Math.max(0, Math.min(1, 1 - e.clientY / viewH));
      ptr.vx = ptr.active
        ? (e.clientX - ptr.clientX) * 0.55 + ptr.vx * 0.45
        : 0;
      ptr.vy = ptr.active
        ? (e.clientY - ptr.clientY) * 0.55 + ptr.vy * 0.45
        : 0;
      ptr.clientX = e.clientX;
      ptr.clientY = e.clientY;
      ptr.tx = nx;
      ptr.ty = ny;
      if (!ptr.active) {
        ptr.x = nx;
        ptr.y = ny;
      }
      ptr.active = true;
      ptr.targetStrength = 1;

      if (draggedCrystal >= 0) {
        const st = crystalStates[draggedCrystal];
        if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 4) dragMoved = true;
        const dx = e.clientX - st.anchorX;
        const dy = Math.max(40, e.clientY - st.anchorY);
        const pullDist = Math.hypot(dx, dy);
        const targetAngle = Math.max(-0.82, Math.min(0.82, Math.atan2(dx, dy)));
        const targetStretch = Math.max(
          -st.cordLen * 0.45,
          Math.min(st.cordLen * 0.85, pullDist - st.cordLen),
        );
        const dA = targetAngle - st.angle;
        st.angVel = dA * 18;
        st.angle = targetAngle;
        st.stretchVel = (targetStretch - st.stretch) * 18;
        st.stretch = targetStretch;
        st.spinY += dA * 14;
        st.energy = 1.05;
        return;
      }

      if (draggedLetter >= 0) {
        const ls = letterStates[draggedLetter];
        if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 4) dragMoved = true;
        const dxPx = e.clientX - dragStartX;
        const dyPx = e.clientY - dragStartY;
        // Elastic rubber-thread 2D drag on hanging EXCEL letters!
        const targetBob = Math.max(-0.08, Math.min(0.18, dyPx / Math.max(viewH, 1)));
        const targetDx = Math.max(-140, Math.min(140, dxPx));
        const targetSwing = Math.max(-0.48, Math.min(0.48, -dxPx / 190));
        ls.bobVel = (targetBob - ls.bobY) * 16;
        ls.bobY = targetBob;
        ls.dragXVel = (targetDx - ls.dragX) * 16;
        ls.dragX = targetDx;
        ls.swingVel = (targetSwing - ls.swing) * 14;
        ls.swing = targetSwing;
        ls.flare = 0.65;
        return;
      }

      const prevCrystal = hoveredCrystal;
      const prevLetter = hoveredLetter;
      hoveredCrystal = hitTestCrystal(e.clientX, e.clientY);
      hoveredLetter =
        hoveredCrystal >= 0 ? -1 : hitTestLetter(e.clientX, e.clientY);

      if (hoveredLetter >= 0 && hoveredLetter !== prevLetter) {
        pluckLetter(hoveredLetter, e.clientX, e.clientY, false);
      }
      if (hoveredCrystal !== prevCrystal || hoveredLetter !== prevLetter) {
        document.body.style.cursor =
          hoveredCrystal >= 0 ? "grab" : hoveredLetter >= 0 ? "pointer" : "";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggedLetter >= 0) {
        const idx = draggedLetter;
        draggedLetter = -1;
        document.body.style.cursor = hoveredLetter >= 0 ? "grab" : "";
        if (!dragMoved) pluckLetter(idx, e.clientX, e.clientY, true);
        return;
      }
      if (draggedCrystal < 0) return;
      const idx = draggedCrystal;
      draggedCrystal = -1;
      document.body.style.cursor = hoveredCrystal >= 0 ? "grab" : "";
      const st = crystalStates[idx];
      if (!dragMoved) {
        st.spinY += (idx % 2 === 0 ? 1 : -1) * 2.4;
        st.spinX += 0.9;
        st.angVel += (st.cx < viewW * 0.5 ? 1 : -1) * 0.24;
        st.stretchVel += 180; // tactile rubber-band bounce on tap!
        st.energy = 0.85;
      }
    };

    const onPointerLeave = () => {
      ptr.targetStrength = 0;
      ptr.active = false;
      ptr.vx = 0;
      ptr.vy = 0;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === "r" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        window.scrollY < viewH * 0.5 &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        )
      ) {
        clearFluid();
        introStart = performance.now();
        navRevealed = true;
        onNavReveal?.(true);
      }
    };

    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = ev.matches;
      if (reducedMotion) {
        introStart = performance.now() - 10_000;
        navRevealed = true;
        onNavReveal?.(true);
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    window.addEventListener("keydown", onKeyDown);
    reducedMotionQuery.addEventListener("change", onMotionChange);

    let rafId = 0;
    const startTime = performance.now();
    let lastTime = startTime;
    let firstFrameSent = false;

    const frame = (now: number) => {
      rafId = 0;
      if (!alive) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      // Sleep GPU completely when scrolled past hero or tab hidden
      if (
        document.hidden ||
        window.scrollY > viewH * 1.15 ||
        !sceneFbo ||
        !bloomHalf ||
        !bloomQtrA ||
        !bloomQtrB
      ) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;
      const introSec = reducedMotion
        ? 10
        : Math.max(0, (now - introStart) * 0.001);
      if (!navRevealed && introSec >= 4.1) {
        navRevealed = true;
        onNavReveal?.(true);
      }

      const compact = sceneLayout === "tablet" || sceneLayout === "mobile";
      const aspect = viewW / Math.max(viewH, 1);
      const compactProgress = Math.max(0, Math.min(1, (aspect - 0.75) / 0.7));
      const floorT = Math.max(0, Math.min(1, (aspect - 1.3) / 0.15));
      let tabletFloorStart = 0.68 + 0.0901 * floorT * floorT * (3 - 2 * floorT);
      if (sceneLayout === "tablet") {
        let wmW = 0.63;
        const wmC = 0.392 + 0.11733333 * aspect;
        if (aspect < 0.8)
          wmW = Math.max(0.63, Math.min(0.78, 1.8 / aspect - 1.62));
        else if (aspect >= 1.35)
          wmW = Math.max(0.378125, Math.min(0.63, 4.93425 / aspect - 3.025));
        const wmBottom = wmC + (wmW * aspect * (BOX_H / BOX_W)) / 2;
        tabletFloorStart = Math.max(
          tabletFloorStart,
          Math.min(0.88, wmBottom + 0.015),
        );
      }
      const horizon = compact
        ? sceneLayout === "mobile"
          ? 0.32
          : 1.0 - tabletFloorStart
        : CONFIG.horizon;
      const camH = compact
        ? 0.137 - 0.037 * compactProgress
        : CONFIG.cameraHeight;
      const scrollNorm = Math.min(1, window.scrollY / Math.max(viewH, 1));

      // Smooth inertial hover momentum (starts slowly -> builds gently -> coasts smoothly to rest!)
      const follow = 1 - Math.exp(-dt / 0.18);
      const fade = 1 - Math.exp(-dt / 0.34);
      ptr.x += (ptr.tx - ptr.x) * follow;
      ptr.y += (ptr.ty - ptr.y) * follow;
      const iFollow = 1 - Math.exp(-dt / (Math.hypot(ptr.vx, ptr.vy) > Math.hypot(ptr.iVx, ptr.iVy) ? 0.22 : 0.42));
      ptr.iVx += (ptr.vx - ptr.iVx) * iFollow;
      ptr.iVy += (ptr.vy - ptr.iVy) * iFollow;
      ptr.strength = reducedMotion
        ? 0
        : ptr.strength + (ptr.targetStrength - ptr.strength) * fade;
      parallax.x = 0;
      parallax.y = 0;

      /* ---------- 3D QUATERNION DISC INTRO CHOREOGRAPHY (BIRTH OF A MULTIVERSE) ---------- */
      // Act I (0.0 - 1.05s): Emerges from a quiet pinpoint seed & unfurls into cosmic smoke
      // Act II (0.88 - 2.18s): Calm quaternion SLERP tilts & lowers it into exact floor plane
      const birthT = reducedMotion ? 1 : smoothstep(0.0, 1.05, introSec);
      const discAppear = reducedMotion ? 1 : smoothstep(0.0, 0.90, introSec);
      const discFlightT = reducedMotion
        ? 1
        : Math.max(0, Math.min(1, (introSec - 0.88) / 1.30));
      const discFlightEase =
        discFlightT * discFlightT * (3 - 2 * discFlightT);
      const discInFlight = !reducedMotion && introSec < 2.20;

      // Start pose: nearly face-on tilted toward camera (-72 deg around X)
      const qStart = quatFromAxisAngle(1, 0, 0, -1.26);
      const qFloor: Quat = [0, 0, 0, 1];
      const qTilt = quatSlerp(qStart, qFloor, discFlightEase);
      // Calm, slow settling spin around the disc's local Y normal
      const spinAngle = (1 - discFlightEase) * (0.48 * Math.sin(introSec * 0.65) + (1 - discFlightEase) * 0.72);
      const qSpin = quatFromAxisAngle(0, 1, 0, spinAngle);
      const qDisc = quatMultiply(qTilt, qSpin);
      writeQuatMat3(uDiscRotBuf, qDisc);

      // Smoothly expand from a quiet singularity seed -> wide glowing disc -> resting floor plane
      const startZ = 1.78;
      const startY = camH + (0.50 - horizon) * startZ;
      const discPosX = 0;
      const discPosY = startY * (1 - discFlightEase);
      const discPosZ = startZ + (1.0 - startZ) * discFlightEase;
      const birthScale = 0.22 + (0.72 - 0.22) * (1 - Math.pow(1 - birthT, 3));
      const discScale = birthScale + (1.0 - birthScale) * discFlightEase;

      /* ---------- PASS 1A & 1B: BOTTOM + TOP FLUID SIMULATIONS ---------- */
      if (!reducedMotion) {
        const fit = Math.pow(Math.min(1, aspect / 1.78), 0.55);
        const ax = aspect / fit;
        let cloudRatio = 0.93 + (0.9 - 0.93) * smoothstep(0.75, 0.8, aspect);
        cloudRatio +=
          (859 / 1600 - cloudRatio) * smoothstep(1.35, 1.45, aspect);
        const sceneScaleX = compact ? (cloudRatio * ax) / 0.9544444 : 1.0;
        const floorAx = compact ? ax / sceneScaleX : ax;

        // 1A. Real incompressible Navier-Stokes splat & step on bottom floor ONLY when pointer is there
        const belowPtr = horizon - ptr.y;
        if (ptr.active && belowPtr > 0.01) {
          const pz = Math.min(camH / Math.max(belowPtr, 0.035), 3.0);
          const px = (ptr.x - 0.5) * floorAx * pz;
          const py = pz - 1.0;
          const fPtrX = Math.max(0.02, Math.min(0.98, px * 0.46 + 0.5));
          const fPtrY = Math.max(0.02, Math.min(0.98, py * 0.46 + 0.5));
          const iSpeed = Math.hypot(ptr.iVx, ptr.iVy);
          if (iSpeed > 0.18) {
            // VELOCITY-ONLY stir — acts like a real paintbrush visibly mixing the blue/pink/violet floor colors!
            plasmaFluid.stir(
              fPtrX,
              fPtrY,
              Math.max(-0.95, Math.min(0.95, ptr.iVx * 0.068)),
              Math.max(-0.95, Math.min(0.95, -ptr.iVy * 0.068)),
              0.0085,
            );
          }
          if (floorClickBurst > 0.08) {
            const ang = Math.random() * Math.PI * 2;
            plasmaFluid.splat(
              fPtrX,
              fPtrY,
              Math.cos(ang) * 0.85,
              Math.sin(ang) * 0.85,
              0.85,
              0.0072,
            );
          }
        }
        plasmaFluid.step(dt);

        // 1B. Project pointer onto top cloud canopy fluid UV space (strictly localized!)
        const cCloudTop = 0.30 + 0.0101 * compactProgress + (viewW < 768 ? -0.025 : 0);
        const desktopStageScale = Math.min(viewW / 1600, viewH / 900);
        const desktopStageTop = (viewH - 900 * desktopStageScale) * 0.5;
        const desktopCloudCy = 1.0 - (desktopStageTop + 240.5 * desktopStageScale) / viewH;
        const desktopCloudH = (287.0 * desktopStageScale) / viewH;
        const cloudCy = compact ? 1.0 - cCloudTop : desktopCloudCy;
        const cloudH = compact
          ? cloudRatio * (287.0 / 859.0) * aspect
          : desktopCloudH;
        const cloudAx = compact ? ax : viewW / Math.max(900 * desktopStageScale, 1);
        const cloudW = compact ? cloudRatio * ax : 0.9544444;
        const cloudCx = compact ? 0 : 0.015;
        const tQx = ((ptr.x - 0.5) * cloudAx - cloudCx) / Math.max(cloudW, 0.05) + 0.5;
        const tQy = (cloudCy - ptr.y) / Math.max(cloudH, 0.05) + 0.5;
        const tPtrActive =
          ptr.active && tQx > 0.02 && tQx < 0.98 && tQy > 0.02 && tQy < 0.98
            ? 1
            : 0;

        gl.bindFramebuffer(gl.FRAMEBUFFER, topFluidWrite.fbo);
        gl.viewport(0, 0, TOP_FLUID_W, TOP_FLUID_H);
        gl.useProgram(topFluidProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, topFluidRead.tex);
        gl.uniform1i(tfLoc.uPrev, 0);
        gl.uniform2f(tfLoc.uTexel, 1 / TOP_FLUID_W, 1 / TOP_FLUID_H);
        gl.uniform1f(tfLoc.uDt, dt);
        gl.uniform1f(tfLoc.uTime, elapsed);
        gl.uniform4f(
          tfLoc.uPtr,
          Math.max(0.01, Math.min(0.99, tQx)),
          Math.max(0.01, Math.min(0.99, tQy)),
          tPtrActive,
          tPtrActive ? topClickBurst * 0.24 : 0,
        );
        gl.uniform2f(
          tfLoc.uPtrVel,
          Math.max(-0.38, Math.min(0.38, ptr.iVx * 0.016)),
          Math.max(-0.38, Math.min(0.38, ptr.iVy * 0.016)),
        );
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        const tmpTop = topFluidRead;
        topFluidRead = topFluidWrite;
        topFluidWrite = tmpTop;

        floorClickBurst *= Math.exp(-dt * 10);
        topClickBurst *= Math.exp(-dt * 10);
        // Decay pointer velocity every frame so hovering still NEVER injects a stuck streak!
        ptr.vx *= Math.exp(-dt * 14);
        ptr.vy *= Math.exp(-dt * 14);
      }

      /* ---------- UPDATE CRYSTAL & LETTER PHYSICS ---------- */
      const stageW = aspect >= 1.45 ? Math.min(viewW, (viewH * 16) / 9) : viewW;
      const stageH = aspect >= 1.45 ? Math.min(viewH, (viewW * 9) / 16) : viewH;
      const stageLeft = (viewW - stageW) * 0.5;
      const stageTop = (viewH - stageH) * 0.5;
      const stageScale = stageW / STAGE_W;

      const navSelector =
        viewW >= 1024
          ? ".navbar-wide-header nav"
          : ".navbar-compact-header nav";
      const navBottom =
        document.querySelector(navSelector)?.getBoundingClientRect().bottom ??
        (viewW >= 1024 ? 95 : 68);

      let cCloudRatio = 0.96 + (0.9 - 0.96) * smoothstep(0.75, 0.8, aspect);
      cCloudRatio +=
        (859 / 1600 - cCloudRatio) * smoothstep(1.35, 1.45, aspect);
      const compactCloudTop =
        (0.3 + 0.0101 * compactProgress + (viewW < 768 ? -0.025 : 0)) * viewH -
        (cCloudRatio * (287 / 859) * viewW) / 2;
      const wideCloudTop = stageTop + 97 * stageScale;
      const gap = Math.max(
        0,
        (aspect <= 1.45 ? compactCloudTop : wideCloudTop) - navBottom,
      );
      const compactMaxR = Math.max(
        18,
        Math.min(viewW < 768 ? 34 : 30, (gap - 8) / 2),
      );
      const compactCenterY = navBottom + Math.max(compactMaxR + 6, gap * 0.52);
      const wideBlend = smoothstep(1.45, 16 / 9, aspect);

      for (let i = 0; i < CRYSTAL_SPECS.length; i++) {
        const spec = CRYSTAL_SPECS[i];
        const st = crystalStates[i];

        const wideAnchorX = stageLeft + spec.cordX * stageScale;
        const wideRestY = stageTop + spec.centerY * stageScale;
        const wideR = spec.radius * stageScale;
        const compAnchorX = stageLeft + (spec.compactX / 100) * stageW;
        const compR = Math.min(
          compactMaxR,
          Math.max(viewW < 768 ? 20 : 14, wideR * (viewW < 768 ? 1.95 : 0.95)),
        );

        const restAnchorX =
          compAnchorX + (wideAnchorX - compAnchorX) * wideBlend;
        const restY = compactCenterY + (wideRestY - compactCenterY) * wideBlend;
        const rPx = compR + (wideR - compR) * wideBlend;

        const rawP = reducedMotion
          ? 1
          : Math.max(0, Math.min(1, (introSec - spec.introDelay) / 0.95));
        const easeDrop =
          rawP >= 1
            ? 1
            : 1 + 1.4 * Math.pow(rawP - 1, 3) + 0.4 * Math.pow(rawP - 1, 2);
        const alpha = smoothstep(0, 0.35, rawP) * (1 - scrollNorm * 0.75);

        const depthF = spec.radius > 40 ? 15 : 8;
        const anchorX = restAnchorX - parallax.x * depthF;
        const anchorY = Math.max(0, stageTop);
        const cordLen = Math.max(
          24,
          restY -
            parallax.y * depthF * 0.5 -
            scrollNorm * 65 -
            (1 - easeDrop) * (restY + rPx * 2) -
            anchorY,
        );

        st.anchorX = anchorX;
        st.anchorY = anchorY;
        st.cordLen = cordLen;
        st.rPx = rPx;

        if (draggedCrystal !== i) {
          const idleAngle = reducedMotion
            ? 0
            : Math.sin(elapsed * spec.idleFreq + spec.idlePhase) * spec.idleAmp;
          // Restrained aerodynamic wake force proportional to actual pointer velocity
          let wakeForce = 0;
          if (ptr.active && !reducedMotion && rawP > 0.75) {
            const dx = st.cx - ptr.clientX;
            const dy = st.cy - ptr.clientY;
            const dist = Math.hypot(dx, dy);
            const infl = Math.max(rPx * 2.4, 96);
            if (dist < infl && dist > 1) {
              const f = Math.pow(1 - dist / infl, 2);
              wakeForce = ptr.vx * f * 0.022;
              st.energy = Math.max(st.energy, f * 0.28);
              st.spinY += ptr.vx * f * 0.0014;
            }
          }
          // Springy elastic rubber-thread pendulum + bungee vertical bounce!
          const gravK = (140 / Math.max(cordLen, 80)) * 5.8;
          const acc = -gravK * (st.angle - idleAngle) - 1.65 * st.angVel + wakeForce;
          st.angVel += acc * dt;
          st.angle += st.angVel * dt;

          const stretchAcc = -38.0 * st.stretch - 3.6 * st.stretchVel;
          st.stretchVel += stretchAcc * dt;
          st.stretch += st.stretchVel * dt;
        }

        if (!reducedMotion) {
          st.rotY += (spec.spinY * 0.65 + st.spinY + (1 - rawP) * 1.4) * dt;
          st.rotX += (spec.spinX * 0.65 + st.spinX) * dt;
          st.rotZ = -st.angle * 0.85;
        }
        st.spinX *= Math.exp(-dt * 1.9);
        st.spinY *= Math.exp(-dt * 1.5);
        st.energy *= Math.exp(-dt * 2.8);
        if (hoveredCrystal === i) st.energy = Math.max(st.energy, 0.35);

        const liveLen = Math.max(24, cordLen + st.stretch);
        st.cx = anchorX + Math.sin(st.angle) * liveLen;
        st.cy = anchorY + Math.cos(st.angle) * liveLen;

        // Damped lagging smoke position so smoke trails slowly behind when dragging/swinging!
        if (!st.smokeInit) {
          st.smokeX = st.cx;
          st.smokeY = st.cy;
          st.smokeInit = true;
        }
        const smokeLag = 1 - Math.exp(-dt * 2.6);
        st.smokeX += (st.cx - st.smokeX) * smokeLag;
        st.smokeY += (st.cy - st.smokeY) * smokeLag;

        uCrystalGeomBuf[i * 4] = st.cx / viewW;
        uCrystalGeomBuf[i * 4 + 1] = 1 - st.cy / viewH;
        uCrystalGeomBuf[i * 4 + 2] = rPx / viewH;
        uCrystalGeomBuf[i * 4 + 3] = anchorX / viewW;

        uCrystalMetaBuf[i * 4] = 1 - anchorY / viewH;
        uCrystalMetaBuf[i * 4 + 1] = st.energy;
        uCrystalMetaBuf[i * 4 + 2] = alpha;
        uCrystalMetaBuf[i * 4 + 3] = spec.seed;

        uCrystalSmokeBuf[i * 4] = st.smokeX / viewW;
        uCrystalSmokeBuf[i * 4 + 1] = 1 - st.smokeY / viewH;
        uCrystalSmokeBuf[i * 4 + 2] = (st.cx - st.smokeX) / viewW;
        uCrystalSmokeBuf[i * 4 + 3] = -(st.cy - st.smokeY) / viewH;

        // Continuously emit organic rising smoke puffs even while idle (never only on hover/drag!)
        if (alpha > 0.25 && trailEmitTimer > 0.055) {
          const emitIdx = Math.floor(Math.random() * CRYSTAL_SPECS.length);
          const src = emitIdx === i ? st : crystalStates[emitIdx];
          const jitterX = (Math.random() - 0.5) * 0.018;
          const jitterY = (Math.random() - 0.5) * 0.012;
          smokeTrail[trailCursor] = {
            x: src.cx / viewW + jitterX,
            y: 1 - src.cy / viewH + jitterY,
            vx: (Math.random() - 0.5) * 0.028 + ((src.cx - src.smokeX) / viewW) * 0.35,
            vy: 0.022 + Math.random() * 0.032,
            decay: 0.52 + Math.random() * 0.38,
            life: 1.0,
            radiusV: (src.rPx / viewH) * (0.85 + Math.random() * 0.35),
          };
          trailCursor = (trailCursor + 1) % smokeTrail.length;
          trailEmitTimer = 0;
        }

        writeEulerMat3(uCrystalRotBuf, i * 9, st.rotX, st.rotY, st.rotZ);
      }

      // Update 5 EXCEL letters & 8 live-tracked strings
      const wmBox = computeWordmarkBox(viewW, viewH);
      const wmPx = -parallax.x * 10;
      const wmPy = -parallax.y * 6 - scrollNorm * 45;
      let stringCursor = 0;

      // Organic, varied fall-in delays & durations so EXCEL drifts down like magical smoke-weighted threads
      const LETTER_DROP_STARTS = [3.45, 3.78, 3.55, 3.92, 3.68];
      const LETTER_DROP_DURS = [1.18, 0.96, 1.36, 1.08, 1.28];
      const LETTER_DROP_SWAYS = [0.14, -0.11, 0.09, -0.13, 0.12];

      for (let i = 0; i < preLetters.length; i++) {
        const spec = preLetters[i];
        const ls = letterStates[i];
        const dropStart = LETTER_DROP_STARTS[i] ?? 3.55;
        const dropDur = LETTER_DROP_DURS[i] ?? 1.15;
        const dropRaw = reducedMotion
          ? 1
          : Math.max(0, Math.min(1, (introSec - dropStart) / dropDur));
        // Soft, calm cubic settle with a gentle elastic thread cushion
        const dropEase =
          dropRaw >= 1
            ? 1
            : 1 +
              1.35 * Math.pow(dropRaw - 1, 3) +
              0.35 * Math.pow(dropRaw - 1, 2);
        const dropOffsetPx = (1 - dropEase) * -(wmBox.height * 1.25);
        const dropSway = reducedMotion ? 0 : Math.sin(dropRaw * Math.PI) * (LETTER_DROP_SWAYS[i] ?? 0.1);
        const reveal = smoothstep(0.0, 0.35, dropRaw);
        const sweepCenter = (introSec - 4.45) * 5.8;
        const sweepGlint = reducedMotion
          ? 0
          : Math.exp(-Math.pow(i - sweepCenter, 2) * 1.7);

        const idleSwing = reducedMotion
          ? 0
          : Math.sin(elapsed * (0.75 + i * 0.08) + i * 1.3) * 0.011 + dropSway;
        const idleBob = reducedMotion
          ? 0
          : Math.sin(elapsed * (0.95 + i * 0.1) + i * 1.7) * 0.0022;

        if (draggedLetter !== i) {
          ls.swingVel += (-26 * (ls.swing - idleSwing) - 2.6 * ls.swingVel) * dt;
          ls.swing += ls.swingVel * dt;
          ls.bobVel += (-42 * (ls.bobY - idleBob) - 3.6 * ls.bobVel) * dt;
          ls.bobY += ls.bobVel * dt;
          ls.dragXVel += (-34 * ls.dragX - 3.2 * ls.dragXVel) * dt;
          ls.dragX += ls.dragXVel * dt;
        }

        const cxPx = wmBox.left + wmPx + spec.relCx * wmBox.width + ls.dragX;
        const cyPx =
          wmBox.top +
          wmPy +
          spec.relCy * wmBox.height +
          ls.bobY * viewH +
          dropOffsetPx;
        const halfWPx = spec.relHalfW * wmBox.width;
        const halfHPx = spec.relHalfH * wmBox.height;

        // Tight hitbox for letter interaction
        ls.cx = wmBox.left + wmPx + spec.targetRelCx * wmBox.width + ls.dragX;
        ls.cy =
          wmBox.top +
          wmPy +
          spec.targetRelCy * wmBox.height +
          ls.bobY * viewH +
          dropOffsetPx;
        ls.halfW = spec.targetRelHalfW * wmBox.width;
        ls.halfH = spec.targetRelHalfH * wmBox.height;

        // No gimmicky 3D perspective card-tilt on letters — keep them grounded in the WebGL stage
        ls.tiltX = 0;
        ls.tiltY = 0;
        if (ptr.active && !reducedMotion && reveal > 0.8) {
          const dx = ptr.clientX - ls.cx;
          const dy = ptr.clientY - ls.cy;
          const dist = Math.hypot(dx, dy);
          if (dist < 140) {
            const w = 1 - dist / 140;
            ls.flare = Math.max(ls.flare, w * 0.42);
          }
        }
        ls.flare *= Math.exp(-dt * 2.8);

        uLetterRectBuf[i * 4] = cxPx / viewW;
        uLetterRectBuf[i * 4 + 1] = 1 - cyPx / viewH;
        uLetterRectBuf[i * 4 + 2] = halfWPx / viewW;
        uLetterRectBuf[i * 4 + 3] = halfHPx / viewH;

        uLetterStateBuf[i * 4] = ls.swing;
        uLetterStateBuf[i * 4 + 1] = ls.tiltX;
        uLetterStateBuf[i * 4 + 2] = ls.tiltY;
        uLetterStateBuf[i * 4 + 3] = reveal * (1 - scrollNorm * 0.85);

        uLetterFxBuf[i * 4] = ls.flare;
        uLetterFxBuf[i * 4 + 1] = sweepGlint;
        uLetterFxBuf[i * 4 + 2] = spec.id === "L" ? 1 : 0;
        uLetterFxBuf[i * 4 + 3] = 0;

        // Rotate each string attachment point around the EXACT letter center (cxPx, cyPx)
        // matching the exact inverse of GLSL mat2(cos(-swing), -sin(-swing), sin(-swing), cos(-swing))
        const csS = Math.cos(ls.swing);
        const snS = Math.sin(ls.swing);
        const cCloudCenterYPx =
          (0.3 + 0.0101 * compactProgress + (viewW < 768 ? -0.025 : 0)) * viewH;
        const cCloudHPx = cCloudRatio * (287 / 859) * viewW;
        for (const st of spec.strings) {
          if (stringCursor >= 10) break;
          const sReveal = reducedMotion ? 1 : smoothstep(0.0, 0.20, dropRaw);
          const topX =
            wmBox.left + wmPx + ((st.x - BOX_X) / BOX_W) * wmBox.width;
          const wideTopY =
            wmBox.top + wmPy + ((STRING_TOP_Y - BOX_Y) / BOX_H) * wmBox.height;
          const topY = compact
            ? cCloudCenterYPx - cCloudHPx * 0.16
            : wideTopY;
          const baseEndX = topX + ls.dragX;
          const baseEndY =
            wmBox.top +
            wmPy +
            ((st.attachY - BOX_Y) / BOX_H) * wmBox.height +
            ls.bobY * viewH +
            dropOffsetPx;
          // Exact inverse of GLSL mat2(cos(-swing), -sin(-swing), sin(-swing), cos(-swing)) in CSS Y-down!
          const dxRest = baseEndX - cxPx;
          const dyRest = baseEndY - cyPx;
          const endX = cxPx + (dxRest * csS - dyRest * snS);
          const endY = Math.max(topY, cyPx + (dxRest * snS + dyRest * csS) + 2);

          const wideEmergeY =
            wmBox.top + wmPy + ((st.cloudEdgeY - BOX_Y) / BOX_H) * wmBox.height;
          const emergeY = compact
            ? cCloudCenterYPx + cCloudHPx * 0.12
            : wideEmergeY;
          uStringABuf[stringCursor * 4] = topX / viewW;
          uStringABuf[stringCursor * 4 + 1] = 1 - topY / viewH;
          uStringABuf[stringCursor * 4 + 2] = endX / viewW;
          uStringABuf[stringCursor * 4 + 3] = 1 - endY / viewH;

          uStringBBuf[stringCursor * 4] = 1 - (emergeY - 4) / viewH;
          uStringBBuf[stringCursor * 4 + 1] = 1 - (emergeY + 20) / viewH;
          uStringBBuf[stringCursor * 4 + 2] = sReveal * (1 - scrollNorm * 0.85);
          uStringBBuf[stringCursor * 4 + 3] = 0;
          stringCursor++;
        }
      }

      for (let i = 0; i < 4; i++) {
        const p = pulses[i];
        const age = (now - p.time) * 0.001;
        uPulsesBuf[i * 4] = p.x;
        uPulsesBuf[i * 4 + 1] = p.y;
        uPulsesBuf[i * 4 + 2] = age;
        uPulsesBuf[i * 4 + 3] = age >= 0 && age < 2.5 ? p.strength : 0;
      }

      /* ---------- PASS 2: UNIFIED HDR SCENE ---------- */
      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo.fbo);
      gl.viewport(0, 0, sceneFbo.w, sceneFbo.h);
      gl.useProgram(sceneProg);
      gl.bindVertexArray(vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, plasmaFluid.velocityTexture);
      gl.uniform1i(sLoc.uFluidTex, 0);

      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, plasmaFluid.warpTexture);
      gl.uniform1i(sLoc.uDyeTex, 5);

      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, logoTex);
      gl.uniform1i(sLoc.uLogoTex, 6);
      gl.uniform1f(sLoc.uHasLogo, hasLogo);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textTex);
      gl.uniform1i(sLoc.uTextTex, 1);
      gl.uniform1f(sLoc.uHasText, hasText);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, cloudsTex);
      gl.uniform1i(sLoc.uCloudsTex, 2);
      gl.uniform1f(sLoc.uHasClouds, hasClouds);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, lettersTex);
      gl.uniform1i(sLoc.uLettersTex, 3);
      gl.uniform1f(sLoc.uHasLetters, hasLetters);

      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, topFluidRead.tex);
      gl.uniform1i(sLoc.uTopFluidTex, 4);

      gl.uniform2f(sLoc.uRes, sceneFbo.w, sceneFbo.h);
      gl.uniform1f(sLoc.uTime, CONFIG.seed);
      gl.uniform1f(sLoc.uMotion, elapsed);
      gl.uniform1f(sLoc.uIntro, introSec);
      gl.uniform1f(sLoc.uScroll, scrollNorm);
      gl.uniform1f(sLoc.uMobile, compact ? 1 : 0);
      gl.uniform1f(
        sLoc.uLayout,
        sceneLayout === "mobile" ? 2 : sceneLayout === "tablet" ? 1 : 0,
      );
      gl.uniform1f(sLoc.uDpr, dpr);
      gl.uniform1f(sLoc.uHorizon, horizon);
      gl.uniform1f(sLoc.uCamH, camH);
      gl.uniform1f(sLoc.uExposure, CONFIG.exposure);
      gl.uniform1f(sLoc.uNavBottom, (navBottom * 900) / Math.max(viewH, 1));
      gl.uniform2f(sLoc.uParallax, parallax.x, parallax.y);
      gl.uniform3f(sLoc.uPointer, ptr.x, ptr.y, ptr.strength);
      gl.uniform4fv(sLoc.uPulses, uPulsesBuf);
      gl.uniformMatrix3fv(sLoc.uDiscRot, false, uDiscRotBuf);
      gl.uniform3f(sLoc.uDiscPos, discPosX, discPosY, discPosZ);
      gl.uniform1f(sLoc.uDiscScale, discScale);
      gl.uniform1f(sLoc.uDiscAlpha, discAppear);
      gl.uniform1f(sLoc.uDiscMode, discInFlight ? 1 : 0);
      // Step world-space smoke puffs with organic lateral curl drift & varied dissipation
      trailEmitTimer += dt;
      for (let tIdx = 0; tIdx < smokeTrail.length; tIdx++) {
        const pf = smokeTrail[tIdx];
        if (pf.life > 0) {
          pf.x += (pf.vx + Math.sin(elapsed * 1.4 + tIdx * 1.7) * 0.014) * dt;
          pf.y += pf.vy * dt;
          pf.vx *= Math.exp(-dt * 1.4); // air drag slows sideways drift smoothly
          pf.life = Math.max(0, pf.life - dt * pf.decay);
        }
        uSmokeTrailBuf[tIdx * 4] = pf.x;
        uSmokeTrailBuf[tIdx * 4 + 1] = pf.y;
        uSmokeTrailBuf[tIdx * 4 + 2] = pf.life;
        uSmokeTrailBuf[tIdx * 4 + 3] = pf.radiusV;
      }

      gl.uniform4fv(sLoc.uCrystalGeom, uCrystalGeomBuf);
      gl.uniform4fv(sLoc.uCrystalMeta, uCrystalMetaBuf);
      gl.uniform4fv(sLoc.uCrystalSmoke, uCrystalSmokeBuf);
      gl.uniform4fv(sLoc.uSmokeTrail, uSmokeTrailBuf);
      gl.uniformMatrix3fv(sLoc.uCrystalRot, false, uCrystalRotBuf);
      gl.uniform4fv(sLoc.uLetterRect, uLetterRectBuf);
      gl.uniform4fv(sLoc.uLetterState, uLetterStateBuf);
      gl.uniform4fv(sLoc.uLetterFx, uLetterFxBuf);
      gl.uniform4fv(sLoc.uStringA, uStringABuf);
      gl.uniform4fv(sLoc.uStringB, uStringBBuf);
      const inBottomZone = ptr.active && ptr.y < horizon + 0.08 ? 1 : 0;
      gl.uniform2f(
        sLoc.uRimSway,
        inBottomZone * Math.max(-0.18, Math.min(0.18, ptr.iVx * 0.008)),
        inBottomZone * Math.max(-0.10, Math.min(0.10, -ptr.iVy * 0.004)),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      /* ---------- PASS 3: DUAL-LEVEL KAWASE HDR BLOOM + COMPOSITE ---------- */
      // 3A. Extract bright HDR highlights to half-res
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomHalf.fbo);
      gl.viewport(0, 0, bloomHalf.w, bloomHalf.h);
      gl.useProgram(extractProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
      gl.uniform1i(eLoc.uTex, 0);
      gl.uniform2f(eLoc.uTexel, 1 / sceneFbo.w, 1 / sceneFbo.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3B. Kawase downsample -> quarter-res
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomQtrA.fbo);
      gl.viewport(0, 0, bloomQtrA.w, bloomQtrA.h);
      gl.useProgram(kawaseProg);
      gl.bindTexture(gl.TEXTURE_2D, bloomHalf.tex);
      gl.uniform1i(kLoc.uTex, 0);
      gl.uniform2f(kLoc.uOffset, 1.5 / bloomHalf.w, 1.5 / bloomHalf.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3C. Kawase wide blur pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomQtrB.fbo);
      gl.viewport(0, 0, bloomQtrB.w, bloomQtrB.h);
      gl.bindTexture(gl.TEXTURE_2D, bloomQtrA.tex);
      gl.uniform2f(kLoc.uOffset, 2.4 / bloomQtrA.w, 2.4 / bloomQtrA.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3D. Kawase upsample smooth pass back to half-res
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomHalf.fbo);
      gl.viewport(0, 0, bloomHalf.w, bloomHalf.h);
      gl.bindTexture(gl.TEXTURE_2D, bloomQtrB.tex);
      gl.uniform2f(kLoc.uOffset, 1.8 / bloomQtrB.w, 1.8 / bloomQtrB.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3E. Final composite to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(compositeProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
      gl.uniform1i(cLoc.uScene, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bloomHalf.tex);
      gl.uniform1i(cLoc.uBloom, 1);
      gl.uniform1f(cLoc.uExposure, CONFIG.exposure);
      gl.uniform1f(cLoc.uIntro, introSec);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!firstFrameSent) {
        firstFrameSent = true;
        // Start intro choreography from frame 1 so shader compilation never burns Act I!
        introStart = reducedMotion
          ? performance.now() - 10_000
          : performance.now();
        onReady?.();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      alive = false;
      if (rafId) cancelAnimationFrame(rafId);
      document.body.style.cursor = "";
      window.removeEventListener("resize", resize);
      window.removeEventListener("orientationchange", resize);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("keydown", onKeyDown);
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      plasmaFluid.destroy();
      destroyFbo(gl, topFluidRead);
      destroyFbo(gl, topFluidWrite);
      destroyFbo(gl, sceneFbo);
      destroyFbo(gl, bloomHalf);
      destroyFbo(gl, bloomQtrA);
      destroyFbo(gl, bloomQtrB);
      gl.deleteTexture(textTex);
      gl.deleteTexture(cloudsTex);
      gl.deleteTexture(lettersTex);
      gl.deleteTexture(logoTex);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(fluidProg);
      gl.deleteProgram(topFluidProg);
      gl.deleteProgram(sceneProg);
      gl.deleteProgram(extractProg);
      gl.deleteProgram(kawaseProg);
      gl.deleteProgram(compositeProg);
    };
  }, [onLayoutChange, onNavReveal, onReady]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 block h-full w-full touch-pan-y select-none bg-black"
    />
  );
}
