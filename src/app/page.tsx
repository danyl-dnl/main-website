"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import wordmarkReflectionTexture from "./assets/wordmark-reflection-texture.webp";
import cloudsImg from "./assets/clouds.webp";
import heroPoster from "./assets/hero-poster.webp";
import mobileHeroPoster from "./assets/hero-poster-mobile.webp";
import wordmarkShadowMask from "./assets/wordmark-shadow-mask.webp";
import Navbar from "./navbar";
import Crystals from "./crystals";
import ExcelWordmark from "./excel-wordmark";
import { getSceneLayout, type SceneLayout } from "./scene-layout";
import { getHeroScrollLength, setupHeroScrollProgress } from "./scroll-camera";
import { scrollProgress, setScrollProgress } from "./scroll-progress";

const CONFIG = {
  horizon: 0.2295,
  cameraHeight: 0.100,
  exposure: 1.15,
  seed: 12.0,
  maxDpr: 1.5,
  mobileMaxDpr: 1.25,
};

const subscribeDebugMode = () => () => {};
const getDebugModeSnapshot = () => new URLSearchParams(window.location.search).get("debug") === "1";
const getDebugModeServerSnapshot = () => false;

const PAGE_SECTIONS = [
  {
    id: "about",
    label: "About",
    title: "About EXCEL",
    copy: "EXCEL brings technology, innovation, and creative thinking together in one festival.",
  },
  {
    id: "explore",
    label: "Explore",
    title: "Explore the festival",
    copy: "Discover the ideas, experiences, and opportunities at EXCEL Tech Fest.",
  },
  {
    id: "contact",
    label: "Contact",
    title: "Contact EXCEL",
    copy: "Get in touch with the EXCEL organizing team for festival and participation enquiries.",
  },
];

const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform vec2  uRes;
uniform float uTime;
uniform float uProgress;
uniform float uMobile;
uniform float uLayout;
uniform float uWispEnabled;
uniform float uMotion;
uniform float uDpr;
uniform float uHorizon;
uniform float uCamH;
uniform float uExposure;
uniform float uCloudMotion;
uniform float uCloudAnimate;
uniform float uReflectionEnabled;
uniform float uNavBottom;
uniform sampler2D uTextTex;
uniform sampler2D uShadowTex;
uniform float uHasShadow;
uniform float uHasText;
uniform sampler2D uCloudsTex;
uniform float uHasClouds;

out vec4 outColor;

/* ---------- noise helpers ---------- */
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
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

/* ---------- palette ---------- */
const vec3 MAGENTA = vec3(0.95, 0.30, 0.80);
const vec3 PINK    = vec3(1.00, 0.40, 0.66);
const vec3 PURPLE  = vec3(0.50, 0.17, 0.74);
const vec3 VIOLET  = vec3(0.45, 0.22, 0.88);
const vec3 INDIGO  = vec3(0.22, 0.25, 0.88);
const vec3 CYAN    = vec3(0.25, 0.80, 1.00);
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

vec4 shadowSample(vec2 uv) {
  float overhead = (1.0 - smoothstep(0.0, 1.0, uProgress)) * (1.0 - uMobile);
  return mix(texture(uTextTex, uv), texture(uShadowTex, uv), overhead * uHasShadow);
}

// D65 CIELAB to the display RGB used by the final tone map.
vec3 labToDisplay(vec3 lab) {
  float fy = (lab.x + 16.0) / 116.0;
  vec3 f = vec3(fy + lab.y / 500.0, fy, fy - lab.z / 200.0);
  vec3 xyz = mix((116.0 * f - 16.0) / (24389.0 / 27.0),
                 f * f * f, step(vec3(6.0 / 29.0), f));
  xyz *= vec3(0.95047, 1.0, 1.08883);
  vec3 linearRgb = max(vec3(0.0), vec3(
    dot(xyz, vec3(3.2404542, -1.5371385, -0.4985314)),
    dot(xyz, vec3(-0.9692660, 1.8760108, 0.0415560)),
    dot(xyz, vec3(0.0556434, -0.2040259, 1.0572252))));
  return clamp(mix(linearRgb * 12.92, 1.055 * pow(linearRgb, vec3(1.0 / 2.4)) - 0.055,
                   step(vec3(0.0031308), linearRgb)), 0.0, 0.98);
}

vec3 rampSegment(float r, float lo, float hi, vec3 a, vec3 b) {
  float t = clamp((r - lo) / (hi - lo), 0.0, 1.0);
  return mix(a, b, mix(t, t * t * (3.0 - 2.0 * t), 0.35));
}

vec3 overheadFloorLab(float r) {
  if (r < 0.25) return rampSegment(r, 0.0, 0.25, vec3(68.0, 33.0, 7.0), vec3(66.0, 31.0, 6.0));
  if (r < 0.64) return rampSegment(r, 0.25, 0.64, vec3(66.0, 31.0, 6.0), vec3(56.0, 31.0, 6.0));
  if (r < 1.0) return rampSegment(r, 0.64, 1.0, vec3(56.0, 31.0, 6.0), vec3(30.0, 24.0, 4.0));
  if (r < 1.45) return rampSegment(r, 1.0, 1.45, vec3(30.0, 24.0, 4.0), vec3(7.0, 10.0, 0.0));
  return rampSegment(r, 1.45, 1.90, vec3(7.0, 10.0, 0.0), vec3(0.0, 0.0, 0.0));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;
  float viewportWidthCss = uRes.x / max(uDpr, 0.001);
  float belowMd = 1.0 - step(768.0, viewportWidthCss);
  float compactLayout = step(0.5, uLayout);
  float t = uTime;

  float fit = pow(min(1.0, aspect / 1.78), 0.55);
  float ax = aspect / fit;
  float compactProgress = clamp((aspect - 0.75) / 0.70, 0.0, 1.0);
  float responsiveCloudRatio = mix(0.93, 0.90, smoothstep(0.75, 0.80, aspect));
  responsiveCloudRatio = mix(responsiveCloudRatio, 859.0 / 1600.0, smoothstep(1.35, 1.45, aspect));
  float responsiveCloudTop = mix(0.30, 0.3101, compactProgress) + 0.08 * belowMd;
  float sceneScaleX = mix(1.0, responsiveCloudRatio * ax / 0.9544444, compactLayout);
  float floorAx = mix(ax, ax / sceneScaleX, compactLayout);
  float viewProgress = smoothstep(0.0, 1.0, clamp(uProgress, 0.0, 1.0));
  float highAngle = 1.0 - viewProgress;
  // Keep the original projection path untouched at p=1; only p<1 uses the overhead view.
  float floorHorizon = uHorizon;
  float floorCameraHeight = uCamH;
  float floorProjectionScaleX = 1.0;
  float floorProjectionScaleY = 1.0;
  if (highAngle > 0.0) {
    floorHorizon = mix(0.98, uHorizon, viewProgress);
    floorCameraHeight = mix(mix(0.629, 0.76, compactLayout), uCamH, viewProgress);
    floorProjectionScaleX = mix(mix(1.40, 2.4, compactLayout), 1.0, viewProgress);
    floorProjectionScaleY = mix(2.4, 1.0, viewProgress);
  }

  float poolY = floorHorizon - floorCameraHeight + 0.039 * viewProgress * (1.0 - uMobile);
  vec3 col = vec3(0.0);
  float below = floorHorizon - uv.y;

  /* ================= FLOOR ================= */
  float zSafe = min(floorCameraHeight / max(below, 0.035), 4.0);
  vec2 safeFloorPosition = vec2((uv.x - 0.5) * floorAx * zSafe, zSafe - 1.0);
  if (highAngle > 0.0) safeFloorPosition *= vec2(floorProjectionScaleX, floorProjectionScaleY);
  float rSafe = length(safeFloorPosition);
  float rFw = clamp(fwidth(rSafe), 0.0, 0.25);
  if ((compactLayout < 0.5 && below > 0.0) || (compactLayout > 0.5 && below > 0.0)) {
    float z = zSafe;
    vec2 p = vec2((uv.x - 0.5) * floorAx * z, z - 1.0);
    if (highAngle > 0.0) p *= vec2(floorProjectionScaleX, floorProjectionScaleY);
    float r = length(p);
    vec2 q = p + vec2(t * 0.731, t * 0.417);

    vec2 w = vec2(fbm(q * 1.8), fbm(q * 1.8 + vec2(5.2, 1.3)));
    float neb  = fbm(q * 2.6 + w * 1.7);
    float neb2 = fbm(q * 5.5 - w * 1.3 + 3.7);
    float fil  = ridged(q * 3.0 + w * 2.2);

    float h1 = fbm(q * 2.2 + w * 2.0 + 21.0);
    float h2 = fbm(q * 3.4 - w * 1.5 + 57.0);
    // Balanced moody palette: purple/pink center, with blue, red, and cyan/teal splashes on both sides
    float hA = clamp((h1 - 0.30) / 0.46 + 0.08 * p.x, 0.0, 0.85);
    float hB = clamp((h2 - 0.30) / 0.46 - 0.08 * p.x, 0.0, 0.85);
    vec3 colA = palette(hA);
    vec3 colB = palette(0.85 - hB);
    float splashMix = smoothstep(0.40, 0.64, fbm(q * 2.8 + w * 2.5 + 90.0));
    vec3 hue = mix(colA, colB, splashMix);

    // Subtle rich red patches scattered across both sides
    float redAmt = smoothstep(0.60, 0.76, fbm(q * 3.0 + w * 1.8 + 310.0));
    hue = mix(hue, RED, redAmt * 0.48);

    // Blue / indigo pockets
    float blueAmt = smoothstep(0.58, 0.74, fbm(q * 2.7 - w * 1.6 + 420.0));
    hue = mix(hue, INDIGO, blueAmt * 0.55);

    // Neon teal / cyan wisps on BOTH left and right sides
    float cy = fbm(q * 2.6 + w * 2.2 + 140.0);
    float cyAmt = smoothstep(0.42, 0.68, cy + 0.18 * smoothstep(0.24, 0.68, abs(p.x)));
    hue = mix(hue, CYAN, cyAmt * 0.82 * smoothstep(0.16, 0.50, abs(p.x)));

    // Center area: rich glossy magenta-pink center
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

    // Dark obsidian floor between splashes, with high-contrast glossy color clouds
    float cloud = smoothstep(0.40, 0.82, neb);
    float blot  = smoothstep(0.50, 0.82, fbm(q * 4.0 + w * 3.0 + 200.0));
    float gate2 = smoothstep(0.35, 0.68, neb2);
    float intensity = mask * (0.03 + 0.98 * cloud * cloud + 0.78 * blot * blot) * gate2 * 1.25;

    float filaments = pow(fil, 3.2) * ((band * 0.58 + disc * 0.24 + glow * 0.42) * farDim + edges * 1.25) * sideOut * gate2;

    float zap = ridged(q * 8.4 + w * 3.4);
    float zapFine = ridged(q * 14.5 - w * 2.6 + 19.0);
    float cyanWisp = (pow(zap, 4.4) * 0.75 + pow(zapFine, 5.2) * 0.65) * (edges * 1.45 + cyAmt * disc * farDim * 0.82) * sideOut * 2.15;

    // Dark black floor base with subtle deep purple near center
    float marble = fbm(p * vec2(7.0, 9.0) + 11.0);
    vec3 base = vec3(0.006, 0.002, 0.011) * (0.35 + 0.85 * marble);
    base += vec3(0.045, 0.008, 0.052) * exp(-r * 2.2);

    // Concentric engraved floor rings (inner RG + tight inner bevels + subtle mid track + outer perimeter rings)
    float innerRing = ring(r, 0.141, 0.004, rFw) * 0.95;
    float bevel1 = ring(r, 0.176, 0.0020, rFw) * 0.56;
    float bevel2 = ring(r, 0.214, 0.0022, rFw) * 0.62;
    float midRing = ring(r, 0.390, 0.0018, rFw) * 0.14;
    float outerRing1 = ring(r, 0.585, 0.0022, rFw);
    float outerRing2 = ring(r, 0.820, 0.0022, rFw);
    float grooveMask = ring(r, 0.173, 0.0022, rFw) * 0.65
                     + ring(r, 0.211, 0.0026, rFw) * 0.78
                     + ring(r, 0.387, 0.0022, rFw) * 0.28
                     + ring(r, 0.581, 0.0030, rFw) * 0.86
                     + ring(r, 0.816, 0.0028, rFw) * 0.68;
    // Radial tile seam down foreground center
    float seamX = (p.x - 0.025) / 0.0020;
    float centerSeam = exp(-(seamX * seamX)) * smoothstep(0.15, 0.24, r) * smoothstep(0.0, -0.15, p.y) * 0.56;
    vec3 ringCol = mix(hue, vec3(1.0, 0.85, 0.95), 0.35);

    float pool  = exp(-pow(r / 0.133, 4.0)) * 0.85
                + exp(-r * r / 0.0035) * 2.2
                + exp(-r * r / 0.035) * 0.42;
    vec3 poolCol = mix(vec3(1.0, 0.38, 0.78), vec3(1.0, 0.96, 1.0), exp(-r * r / 0.006));

    vec3 floorCol = base;
    floorCol += hue * intensity * 0.92;
    floorCol += mix(hue, vec3(0.9, 0.85, 1.0), 0.15) * filaments * 0.88;
    floorCol += mix(CYAN, vec3(0.32, 0.68, 1.0), 0.22) * cyanWisp;

    // Soft warped purple/magenta swirls add depth to the glossy obsidian floor.
    float swirlAngle = atan(p.y, p.x + 0.0001);
    float swirlNoise = fbm(q * vec2(3.0, 5.0) + vec2(13.4, -7.2));
    float swirlPhase = swirlAngle * 3.6 - r * 15.0 + (swirlNoise - 0.5) * 4.2;
    float swirlWave = 0.5 + 0.5 * sin(swirlPhase);
    float swirlBands = pow(smoothstep(0.35, 0.92, swirlWave), 1.25);
    float swirlExtent = smoothstep(0.13, 0.25, r) * (1.0 - smoothstep(0.67, 0.91, r));
    float swirls = swirlBands * swirlExtent * (0.28 + 0.72 * neb2);
    float swirlShade = smoothstep(0.58, 0.96, 0.5 + 0.5 * sin(swirlPhase - 1.1)) * swirlExtent;
    vec3 swirlColor = mix(vec3(0.20, 0.08, 0.46), vec3(0.39, 0.065, 0.36), smoothstep(0.35, 0.72, neb));
    floorCol *= 1.0 - swirlShade * 0.28;

    // Long, low-contrast vertical reflections break up the broad pink floor spill.
    float reflectionFade = (1.0 - smoothstep(-0.08, 0.10, p.y)) * exp(max(-p.y - 0.30, 0.0) * -0.35);
    float reflectionWobble = 0.008 * sin(p.y * 8.0 + swirlNoise * 5.0);
    float centerReflection = exp(-pow((p.x - 0.024 - reflectionWobble) / 0.062, 2.0));
    float leftReflection = exp(-pow((p.x + 0.20 + reflectionWobble * 0.5) / 0.047, 2.0));
    float rightReflection = exp(-pow((p.x - 0.19 + reflectionWobble * 0.5) / 0.052, 2.0));
    float farLeftReflection = exp(-pow((p.x + 0.31 + reflectionWobble * 0.35) / 0.040, 2.0));
    float farRightReflection = exp(-pow((p.x - 0.30 + reflectionWobble * 0.35) / 0.042, 2.0));
    float reflectionGrain = 0.55 + 0.45 * fbm(p * vec2(10.0, 2.6) + vec2(4.3, 19.0));
    float softReflections = (centerReflection * 0.62 + (leftReflection + rightReflection) * 0.40
                           + (farLeftReflection + farRightReflection) * 0.25)
                          * reflectionFade * reflectionGrain;

    floorCol *= (1.0 - clamp(grooveMask + centerSeam, 0.0, 0.84));
    // Darken the glass base before adding luminous rings, swirls, and reflections.
    float outerFloorTone = mix(0.32, 0.43, smoothstep(-0.20, 0.20, p.x));
    float sideGlassFade = mix(1.0, outerFloorTone, smoothstep(0.16, 0.55, abs(p.x)));
    floorCol *= sideGlassFade;
    floorCol = pow(max(floorCol, vec3(0.0)), vec3(1.24));

    floorCol += swirlColor * swirls * sideGlassFade * 1.16;
    floorCol += vec3(0.26, 0.12, 0.45) * softReflections * sideGlassFade * 0.74;
    floorCol += vec3(0.46, 0.12, 0.32) * centerReflection * reflectionFade * reflectionGrain * 0.20;

    floorCol += ringCol * innerRing;
    floorCol += mix(vec3(0.92, 0.52, 0.82), vec3(1.0, 0.88, 0.96), 0.55) * (bevel1 + bevel2);
    floorCol += mix(hue * 1.15 + vec3(0.14, 0.08, 0.18), vec3(0.94, 0.72, 0.92), 0.32) * midRing;
    floorCol += mix(hue * 1.1 + vec3(0.18, 0.12, 0.22), CYAN * 0.9 + vec3(0.24), smoothstep(0.38, 0.62, abs(p.x))) * outerRing1 * (0.34 + 0.48 * edges + 0.26 * intensity) * 0.45;
    floorCol += mix(hue * 1.1 + vec3(0.10, 0.08, 0.14), CYAN * 0.65 + vec3(0.12), smoothstep(0.35, 0.70, abs(p.x))) * outerRing2 * (0.28 + 0.36 * edges);
    vec3 perimeterGlowColor = mix(vec3(0.55, 0.20, 0.78), vec3(0.24, 0.58, 0.90), smoothstep(0.20, 0.60, abs(p.x)));
    float innerRingGlow = ring(r, 0.141, 0.012, rFw) * 0.20;
    float outerRingGlow = ring(r, 0.585, 0.014, rFw) * 0.22;
    float farRingGlow = ring(r, 0.820, 0.016, rFw) * 0.14;
    floorCol += perimeterGlowColor * (innerRingGlow + (outerRingGlow + farRingGlow) * 0.45);
    floorCol += poolCol * pool;

    // Glossy magenta-pink center glow + anisotropic specular reflection streaks across foreground
    float specRipple = 0.50 + 0.50 * fbm(p * vec2(22.0, 5.5) + 3.7);
    float pyNeg = min(p.y, 0.0);
    float spillY = max(-p.y - 0.04, 0.0);
    float spillDist = p.x * p.x * 4.0 + spillY * spillY * 10.5;
    float floorSpill = exp(-spillDist) * smoothstep(0.02, -0.08, p.y);
    floorCol += mix(vec3(0.54, 0.12, 0.52), vec3(0.88, 0.28, 0.70), exp(-r * 2.6)) * floorSpill * 0.30;

    float bxRef = (p.x - 0.024) / 0.044;
    float sxL = (p.x + 0.25) / 0.032;
    float sxR = (p.x - 0.22) / 0.036;
    float beamRefl = exp(-(bxRef * bxRef)) * smoothstep(0.0, -0.08, p.y) * exp(pyNeg * 2.0) * specRipple;
    float sideRefl = (exp(-(sxL * sxL)) + exp(-(sxR * sxR)))
                   * smoothstep(-0.04, -0.18, p.y) * exp(pyNeg * 2.4) * specRipple * 0.56;
    floorCol += vec3(0.96, 0.34, 0.70) * (beamRefl * 0.42 + sideRefl);

    // Warm crimson-magenta glossy sheen flanking the central ring (matches mockup reflections)
    float ringSpill = exp(-((r - 0.28) * (r - 0.28)) / 0.022) * smoothstep(0.05, -0.14, p.y) * (0.45 + 0.55 * specRipple);
    floorCol += vec3(0.92, 0.22, 0.56) * ringSpill * 0.22;

    // The overhead view uses a shallow stage ellipse in stage coordinates.
    // Blend to the original projected floor as the camera reaches eye level.
    if (uMobile < 0.5 && highAngle > 0.0) {
      float stageScale = min(uRes.x / 1600.0, uRes.y / 900.0);
      vec2 stageOrigin = (uRes - vec2(1600.0, 900.0) * stageScale) * 0.5;
      vec2 s = (vec2(frag.x, uRes.y - frag.y) - stageOrigin) / stageScale;
      float ellipse = length((s - vec2(800.0, 700.0)) / vec2(580.0, 235.0));
      float poolDist = length((s - vec2(800.0, 584.0)) / vec2(578.0, 225.0));
      float poolGlow = exp(-poolDist * poolDist * 1.5);
      float grain = 0.72 + 0.28 * fbm(s / vec2(35.0, 20.0));
      float rim = exp(-pow((ellipse - 1.0) / 0.004, 2.0));
      vec3 rose = vec3(0.58, 0.16, 0.34);
      rose = mix(rose, vec3(dot(rose, vec3(0.2126, 0.7152, 0.0722))), 0.35);
      float fineCracks = pow(ridged(s / vec2(48.0, 31.0) + fbm(s / 90.0) * 2.0), 18.0);
      vec3 overhead = floorCol * (0.08 + 0.14 * poolGlow)
        + rose * poolGlow * grain * (1.65 - 0.10 * fineCracks)
        + vec3(0.07, 0.035, 0.05) * rim;
      floorCol = mix(floorCol, overhead, highAngle);
    }
    float textShadow = 0.0;
    // Perspective-projected EXCEL shadow / reflection on the foreground floor (soft blur, ~60% strength)
    bool flatShadowActive = uMobile < 0.5 && highAngle > 0.0;
    bool projectedShadowActive = p.y < -0.02 && p.y > -0.56;
    if (uHasText > 0.5 && uReflectionEnabled > 0.5 && (flatShadowActive || projectedShadowActive)) {
      float desktopMix = smoothstep(0.5, 1.3, aspect);
      float ty = (-p.y - 0.050) / 0.405;
      float desktopTxScale = mix(0.66, 0.475, desktopMix);
      float desktopTxOffset = mix(0.0, 0.065, desktopMix);
      float compactTxScale = 0.78;
      float txScale = mix(desktopTxScale, compactTxScale, uMobile);
      float txOffset = mix(desktopTxOffset, 0.0, uMobile);
      float tx = p.x / txScale + 0.5 + txOffset;
      float flatShadowTx = 0.0;
      float flatShadowTy = 0.0;
      if (uMobile < 0.5 && highAngle > 0.0) {
        float stageScale = min(uRes.x / 1600.0, uRes.y / 900.0);
        float stageLeft = (uRes.x - 1600.0 * stageScale) * 0.5;
        float stageTop = (uRes.y - 900.0 * stageScale) * 0.5;
        float stageX = (frag.x - stageLeft) / stageScale;
        float stageY = (uRes.y - frag.y - stageTop) / stageScale;
        flatShadowTx = (stageX - 433.0) / 840.0;
        flatShadowTy = (stageY - 570.0 - 0.20 * (stageX - 433.0)) / 210.0;
        tx = mix(tx, flatShadowTx, highAngle);
        ty = mix(ty, flatShadowTy, highAngle);
      }
      if ((flatShadowActive || projectedShadowActive) && tx > -0.04 && tx < 1.04 && ty > -0.04 && ty < 1.04) {
        vec2 tuv = vec2(tx, ty);
        float shadowSharpness = mix(1.0, mix(0.26, 0.60, clamp(ty, 0.0, 1.0)), highAngle * (1.0 - uMobile));
        vec2 r1 = vec2(0.00825, 0.0150) * shadowSharpness;
        vec2 r2 = vec2(0.01875, 0.0345) * shadowSharpness;
        float textAlpha = shadowSample(clamp(tuv, 0.0, 1.0)).a * 0.18;
        textAlpha += (shadowSample(clamp(tuv + vec2( r1.x,  0.0), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2(-r1.x,  0.0), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2( 0.0,  r1.y), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2( 0.0, -r1.y), 0.0, 1.0)).a) * 0.09;
        textAlpha += (shadowSample(clamp(tuv + vec2( r2.x,  r2.y * 0.7), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2(-r2.x,  r2.y * 0.7), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2( r2.x, -r2.y * 0.7), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2(-r2.x, -r2.y * 0.7), 0.0, 1.0)).a) * 0.055;
        textAlpha += (shadowSample(clamp(tuv + vec2( r2.x * 1.45,  0.0), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2(-r2.x * 1.45,  0.0), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2( 0.0,  r2.y * 1.45), 0.0, 1.0)).a
                    + shadowSample(clamp(tuv + vec2( 0.0, -r2.y * 1.45), 0.0, 1.0)).a) * 0.06;
        float shFade = smoothstep(-0.02, 0.10, ty) * (1.0 - smoothstep(0.82, 1.02, ty));
        float originalShadow = clamp(textAlpha * 1.38, 0.0, 1.0);
        float thinShadow = smoothstep(0.20, 0.90, textAlpha);
        float shadow = mix(originalShadow, thinShadow, highAngle * (1.0 - uMobile)) * shFade;
        floorCol *= (1.0 - mix(0.88, 0.74, highAngle * (1.0 - uMobile)) * shadow);
        textShadow = shadow;
      }
    }

    // Glossy specular glint reflecting across the shadowed center floor (like wet obsidian)
    floorCol += vec3(1.00, 0.72, 0.88) * beamRefl * 0.18 * (1.0 - highAngle * (1.0 - uMobile));

    float horizonFade = mix(
      smoothstep(0.045, 0.075, below),
      smoothstep(0.0, 0.085, below),
      compactLayout
    );
    float distFade    = exp(-max(z - 1.05, 0.0) * 1.3);
    float nearFade    = mix(0.5, 1.0, smoothstep(0.3, 0.8, z));
    floorCol *= horizonFade * mix(0.08, 1.0, distFade) * nearFade;

    // Mockup accents, placed in 1600x900 stage pixels: side veins, crimson sheen, glints
    {
      vec2 s = vec2((uv.x - 0.5) * ax * 900.0 + 800.0, (1.0 - uv.y) * 900.0);
      vec2 warp = vec2(fbm(s / vec2(90.0, 30.0)), fbm(s / vec2(90.0, 30.0) + 7.3)) - 0.5;
      vec2 v = s / vec2(62.0, 17.0) + warp * 3.2;
      float veins = pow(ridged(v), 3.0) * 1.5 + pow(ridged(v * 2.3 + 4.0), 5.0);
      vec2 dl = (s - vec2(205.0, 826.0)) / vec2(150.0, 40.0);
      vec2 dr = (s - vec2(1320.0, 830.0)) / vec2(165.0, 40.0);
      float left = exp(-dot(dl, dl));
      float right = exp(-dot(dr, dr));
      floorCol += vec3(0.08, 0.62, 0.80) * veins * (left + right * 0.9) * 1.15;
      floorCol += vec3(0.02, 0.09, 0.15) * (left + right);

      vec2 dc = (s - vec2(1110.0, 812.0)) / vec2(230.0, 38.0);
      floorCol += vec3(0.95, 0.10, 0.18) * exp(-dot(dc, dc)) * (0.45 + veins * 0.7);

      float stageSpread = smoothstep(760.0, 790.0, s.y) * (1.0 - smoothstep(380.0, 720.0, abs(s.x - 800.0)));
      float overheadSpread = smoothstep(0.08, 0.24, -p.y) * (1.0 - smoothstep(1.45, 1.90, r));
      float stageSpreadMix = smoothstep(0.94, 1.0, viewProgress);
      float spread = mix(overheadSpread, stageSpread, stageSpreadMix);
      float glint = step(0.996, hash12(floor(s / vec2(3.0, 2.0)))) * noise(s / vec2(40.0, 14.0));
      floorCol += vec3(0.85, 0.55, 0.90) * glint * spread * 0.35;
      floorCol += vec3(0.40, 0.14, 0.45) * pow(ridged(v * 1.6 + 11.0), 4.0) * spread * 0.30;
    }

    floorCol *= 1.0 - 0.55 * textShadow;
    if (uMobile < 0.5 && highAngle > 0.0) {
      float scale = min(uRes.x / 1600.0, uRes.y / 900.0);
      vec2 origin = (uRes - vec2(1600.0, 900.0) * scale) * 0.5;
      vec2 screen = (vec2(frag.x, uRes.y - frag.y) - origin) / scale;
      vec2 wash = (screen - vec2(800.0, 600.0)) / vec2(440.0, 220.0);
      float surfaceGain = mix(0.18, 1.0, exp(-dot(wash, wash)));
      floorCol *= mix(1.0, surfaceGain, highAngle);
      vec2 redPatch = (screen - vec2(1080.0, 795.0)) / vec2(110.0, 60.0);
      float patchFade = exp(-dot(redPatch, redPatch) * 1.4) * highAngle;
      float redExcess = max(0.0, floorCol.r - max(floorCol.g, floorCol.b));
      floorCol.r -= redExcess * patchFade * 0.92;
    }

    // Desktop stage lighting shares one surface throughout the camera move.
    if (uMobile < 0.5) {
      float scale = min(uRes.x / 1600.0, uRes.y / 900.0);
      vec2 origin = (uRes - vec2(1600.0, 900.0) * scale) * 0.5;
      vec2 s = (vec2(frag.x, uRes.y - frag.y) - origin) / scale;
      vec2 discCenter = mix(vec2(800.0, 700.0), vec2(807.0, 800.0), viewProgress);
      vec2 discRadius = mix(vec2(580.0, 235.0), vec2(1050.0, 92.0), viewProgress);
      float discR = length((s - discCenter) / discRadius);
      float discMask = 1.0 - smoothstep(0.98, 1.035, discR);
      vec2 poolCenter = mix(vec2(800.0, 584.0), vec2(807.0, 743.0), viewProgress);
      vec2 poolRadius = mix(vec2(578.0, 225.0), vec2(175.0, 32.0), viewProgress);
      vec2 poolP = (s - poolCenter) / poolRadius;
      float wash = exp(-dot(poolP, poolP) * 1.5);
      vec2 grainP = s * vec2(0.42, 0.76);
      float grain = noise(grainP) * 0.30 + fbm(s / vec2(18.0, 10.0)) * 0.35
                  + fbm(s / vec2(65.0, 32.0)) * 0.35;
      float cracks = pow(ridged(s / vec2(43.0, 24.0) + fbm(s / 75.0) * 2.4), 12.0);
      float vignette = 1.0 - 0.65 * smoothstep(0.48, 1.0, discR);
      vec3 rose = mix(vec3(0.58, 0.16, 0.34), vec3(0.39, 0.26, 0.30), 0.72);
      vec3 surface = mix(vec3(0.030, 0.026, 0.030), vec3(0.145, 0.132, 0.142), viewProgress)
                   * (0.55 + grain * 0.85 - 0.24 * cracks);
      surface += rose * wash * (0.72 + 0.56 * grain - 0.35 * cracks) * mix(1.15, 0.95, viewProgress);
      vec2 shadowWashP = (s - vec2(810.0, 786.0)) / vec2(400.0, 57.0);
      surface += rose * exp(-dot(shadowWashP, shadowWashP)) * 0.45 * viewProgress;
      surface *= vignette * discMask;
      float rim = exp(-pow((discR - 0.995) / 0.0035, 2.0));
      surface += vec3(0.045, 0.035, 0.042) * rim;
      vec2 innerR = (s - discCenter) / (discRadius * vec2(0.70, 0.72));
      float innerRim = exp(-pow((length(innerR) - 1.0) / 0.004, 2.0));
      surface += vec3(0.030, 0.024, 0.029) * innerRim * viewProgress;
      float poolR = length((s - poolCenter) / mix(vec2(135.0, 35.0), vec2(100.0, 15.0), viewProgress));
      surface += vec3(0.22, 0.11, 0.15) * exp(-pow((poolR - 1.0) / 0.035, 2.0));
      float floorBlend = 1.0 - smoothstep(0.15, 1.0, viewProgress);
      // Fit lightness and chroma independently in D65 CIELAB. The elliptical
      // distance follows the floor plane and has no rectangular bounds.
      if (highAngle > 0.0) {
        float depth = max(s.y - 650.0, 0.0);
        float centerX = 807.0 + 0.26 * depth;
        float sideRadius = mix(195.0, 225.0, smoothstep(centerX - 20.0, centerX + 20.0, s.x));
        vec2 radius = vec2(sideRadius + 0.04 * depth, s.y < 650.0 ? 165.0 : 220.0);
        vec2 radial = (s - vec2(centerX, 650.0)) / radius;
        float rLight = length(radial);
        vec3 lab = overheadFloorLab(rLight);
        vec2 hotSpot = (s - vec2(807.0, 609.0)) / vec2(110.0, 45.0);
        float hot = exp(-dot(hotSpot, hotSpot));
        lab += vec3(16.0, 1.0, 7.0) * hot;
        vec2 leftP = (s - vec2(600.0, 700.0)) / vec2(75.0, 45.0);
        lab += vec3(8.0, 8.0, 1.0) * exp(-dot(leftP, leftP));
        vec2 foregroundP = (s - vec2(807.0, 870.0)) / vec2(110.0, 45.0);
        lab += vec3(-6.0, 0.5, 6.5) * exp(-dot(foregroundP, foregroundP));
        lab.z -= 7.0 * smoothstep(0.5, 1.1, rLight) * (1.0 - smoothstep(centerX - 60.0, centerX, s.x))
                 * (1.0 - smoothstep(1.2, 1.8, rLight));
        vec2 sideP = (s - vec2(1220.0, 800.0)) / vec2(110.0, 95.0);
        lab += vec3(6.0, 9.0, 0.0) * exp(-dot(sideP, sideP));
        float mottling = fbm(s / vec2(65.0, 36.0)) * 0.65
                       + fbm(s / vec2(145.0, 75.0) + 4.0) * 0.35;
        vec2 crackP = s / vec2(68.0, 43.0) + fbm(s / 95.0) * 1.7;
        float crackLine = 1.0 - smoothstep(0.008, 0.035, abs(noise(crackP) - 0.5));
        crackLine *= smoothstep(0.42, 0.65, noise(crackP * 0.55 + 8.0));
        lab.x = max(0.0, lab.x + (mottling - 0.47) * 18.0 * (1.0 - smoothstep(0.7, 1.9, rLight))
                                  - crackLine * 5.0 * (1.0 - smoothstep(0.6, 1.6, rLight)));
        vec3 display = labToDisplay(lab);
        vec3 overheadSurface = -log(max(vec3(0.0001), 1.0 - display)) / uExposure;
        float rimWidth = max(fwidth(discR), 0.0001);
        float darkRim = exp(-pow((discR - 0.995) / (rimWidth * 0.85), 2.0));
        overheadSurface *= 1.0 - 0.25 * darkRim;
        float baseRing = length((s - vec2(807.0, 609.0)) / vec2(135.0, 35.0));
        overheadSurface += vec3(0.030, 0.018, 0.025) * exp(-pow((baseRing - 1.0) / 0.035, 2.0));
        surface = mix(surface, overheadSurface, floorBlend);
      }
      // A tinted, eroded and softly sampled mask retains the concrete grain.
      if (uHasText > 0.5 && uReflectionEnabled > 0.5) {
        float left = mix(433.0, 497.0, viewProgress);
        float width = mix(840.0, 683.0, viewProgress);
        float tx = (s.x - left) / width;
        float ty = mix((s.y - 570.0 - 0.20 * (s.x - 433.0)) / 210.0,
                       (s.y - 760.0 - 0.035 * (s.x - 497.0)) / 62.0, viewProgress);
        float mask = 0.0;
        vec2 uvShadow = vec2(tx + (ty - 0.5) * 0.025, ty);
        float weightSum = 0.0;
        if (tx > -0.03 && tx < 1.03 && ty > -0.06 && ty < 1.06) {
        for (int i = -2; i <= 2; i++) {
          for (int j = -2; j <= 2; j++) {
            vec2 sampleUv = uvShadow + vec2(float(i) * 0.0035, float(j) * mix(0.012, 0.025, viewProgress)) * (1.0 + 0.20 * highAngle);
            float a = texture(uShadowTex, clamp(sampleUv, 0.0, 1.0)).a;
            float inside = step(0.0, sampleUv.x) * step(sampleUv.x, 1.0)
                         * step(0.0, sampleUv.y) * step(sampleUv.y, 1.0);
            float weight = exp(-0.35 * float(i * i + j * j));
            mask += smoothstep(0.40, 0.88, a) * inside * weight;
            weightSum += weight;
          }
        }
        mask /= max(weightSum, 1.0);
        }
        float shadow = mask * smoothstep(-0.04, 0.10, ty) * (1.0 - smoothstep(0.88, 1.04, ty));
        vec3 endShadow = mix(surface, surface * vec3(0.33, 0.28, 0.35) + vec3(0.012, 0.009, 0.014),
                             shadow * (0.72 + 0.06 * grain));
        vec3 overheadShadow = surface * (1.0 - 0.59 * shadow);
        surface = mix(endShadow, overheadShadow, floorBlend);
      }
      floorCol = surface;
    }
    if (uMobile > 0.5 && highAngle > 0.0) {
      // Use the same overhead light ramp in compact scene coordinates.
      float scale = uRes.x / 1600.0;
      vec2 s = vec2(807.0 + (frag.x - uRes.x * 0.5) / scale,
                    609.0 + (uRes.y - frag.y - (1.0 - poolY) * uRes.y) / scale);
      float depth = max(s.y - 650.0, 0.0);
      float centerX = 807.0 + 0.26 * depth;
      float sideRadius = mix(195.0, 225.0, smoothstep(centerX - 20.0, centerX + 20.0, s.x));
      vec2 radial = (s - vec2(centerX, 650.0)) / vec2(sideRadius + 0.04 * depth, s.y < 650.0 ? 165.0 : 220.0);
      float rLight = length(radial);
      vec3 lab = overheadFloorLab(rLight);
      vec2 hotSpot = (s - vec2(807.0, 609.0)) / vec2(110.0, 45.0);
      lab += vec3(16.0, 1.0, 7.0) * exp(-dot(hotSpot, hotSpot));
      float mottling = fbm(s / vec2(65.0, 36.0)) * 0.65 + fbm(s / vec2(145.0, 75.0) + 4.0) * 0.35;
      lab.x = max(0.0, lab.x + (mottling - 0.47) * 18.0 * (1.0 - smoothstep(0.7, 1.9, rLight)));
      vec3 compactSurface = -log(max(vec3(0.0001), 1.0 - labToDisplay(lab))) / uExposure;
      compactSurface *= 1.0 - 0.59 * textShadow;
      float baseRing = length((s - vec2(807.0, 609.0)) / vec2(135.0, 35.0));
      compactSurface += vec3(0.030, 0.018, 0.025) * exp(-pow((baseRing - 1.0) / 0.035, 2.0));
      floorCol = mix(floorCol, compactSurface, 1.0 - smoothstep(0.15, 1.0, viewProgress));
    }
    col += floorCol;
  }

  /* ================= CENTRAL FALLING LIGHT RAYS ================= */
  vec3 beamCol = vec3(0.0);
  float beamFront = 0.0;
  {
    float bx = (uv.x - 0.5) * ax;
    float beamScale = sceneScaleX;
    float fieldOffset = mix(0.00111, 0.0, compactLayout);
    float bxCol = (bx - fieldOffset) / beamScale; // keep compact beam aligned with the floor pool
    float beamY = (1.0 - uv.y) * 900.0;
    float coreShiftPx = mix(4.0, 5.0, smoothstep(20.0, 150.0, beamY));
    coreShiftPx = mix(coreShiftPx, 8.0, smoothstep(150.0, 600.0, beamY));
    float coreOffset = mix(0.03556 + coreShiftPx / 900.0, 0.0, compactLayout);
    float bxCore = (bx - coreOffset * beamScale) / beamScale;
    if (uv.y > poolY - 0.02 && abs(bxCol) < 0.30) {
      float vMask = smoothstep(poolY - 0.016, poolY + 0.016, uv.y);

      // Dense, natural multi-frequency falling light rays with gentle vertical shimmer
      float yDrift = uv.y * 1.4 + uMotion * 0.12;
      float r1 = pow(noise(vec2(bxCol * 75.0,  yDrift * 0.45)), 2.0);
      float r2 = pow(noise(vec2(bxCol * 185.0 + 17.3, -yDrift * 0.55)), 2.8);
      float r3 = pow(noise(vec2(bxCol * 380.0 + 43.1,  yDrift * 0.35)), 3.6);
      float r4 = pow(noise(vec2(bxCol * 680.0 + 89.7, -yDrift * 0.50)), 4.2);
      float r5 = pow(noise(vec2(bxCol * 1050.0 + 131.2, yDrift * 0.30)), 4.8);
      float rays = r1 * 0.38 + r2 * 0.48 + r3 * 0.78 + r4 * 0.84 + r5 * 0.74;

      // Uneven vertical breakup so outer sides fade organically into broken light threads (no box edges)
      float sideBreak = smoothstep(0.22, 0.74, noise(vec2(bxCol * 42.0 + 6.7, uv.y * 2.2 - 0.04 * uMotion)));
      float edgeHair  = pow(noise(vec2(bxCol * 240.0 + 13.1, uv.y * 0.75 + 0.03 * uMotion)), 2.6);
      float yTop  = smoothstep(0.60, 0.98, uv.y);
      float yPool = exp(-max(uv.y - poolY, 0.0) / 0.13);

      // Envelope: narrow radiant white-pink spine (x=832), soft uneven wide curtain & broken side streaks
      float coreLeftPx = mix(84.0, 46.0, smoothstep(20.0, 150.0, beamY));
      float coreRightPx = mix(48.0, 46.0, smoothstep(20.0, 150.0, beamY));
      coreLeftPx = mix(coreLeftPx, 43.5, smoothstep(100.0, 150.0, beamY));
      float lowerCoreMix = smoothstep(150.0, 600.0, beamY);
      coreLeftPx = mix(coreLeftPx, 14.0, lowerCoreMix);
      coreRightPx = mix(coreRightPx, 23.0, lowerCoreMix);
      coreLeftPx = mix(coreLeftPx, 14.5, smoothstep(580.0, 600.0, beamY));
      coreRightPx = mix(coreRightPx, 20.0, smoothstep(580.0, 600.0, beamY));
      float floorCoreMix = smoothstep(650.0, 710.0, beamY);
      coreLeftPx = mix(coreLeftPx, 11.0, smoothstep(600.0, 650.0, beamY));
      coreRightPx = mix(coreRightPx, 16.5, smoothstep(600.0, 650.0, beamY));
      coreLeftPx = mix(coreLeftPx, 20.0, floorCoreMix);
      coreRightPx = mix(coreRightPx, 20.0, floorCoreMix);
      float y700CorePinch = smoothstep(660.0, 700.0, beamY) * (1.0 - smoothstep(700.0, 730.0, beamY));
      coreLeftPx = mix(coreLeftPx, 10.5, y700CorePinch);
      coreRightPx = mix(coreRightPx, 15.0, y700CorePinch);
      float coreScale = mix(0.82, 0.90, smoothstep(20.0, 150.0, beamY));
      coreScale = mix(coreScale, 0.95, lowerCoreMix);
      float responsiveCoreScale = 1.0;
      if (aspect < 1.45) {
        responsiveCoreScale = 0.75;
      } else if (aspect < 1.60) {
        responsiveCoreScale = mix(0.75, 0.85, smoothstep(1.45, 1.60, aspect));
      } else if (aspect < 1.70) {
        responsiveCoreScale = mix(0.85, 1.0, smoothstep(1.60, 1.70, aspect));
      }
      float coreSigma = (bxCore < 0.0 ? coreLeftPx : coreRightPx) * coreScale * responsiveCoreScale / 900.0;
      float spineProfile = exp(-bxCore * bxCore / (coreSigma * coreSigma));
      float spineHalo = exp(-bxCore * bxCore / (coreSigma * coreSigma * 3.0));
      float spineTight = exp(-bxCore * bxCore / 0.00048);
      float spineGlow = spineHalo;
      float curtain = exp(-bxCol * bxCol / 0.0115);
      float atmo    = exp(-bxCol * bxCol / 0.0260) * 0.09;
      float sideThreadL = exp(-pow((bxCol + 0.124) / 0.020, 2.0)) * (0.18 + 0.82 * sideBreak) * (0.35 + 0.85 * edgeHair);
      float sideThreadR = exp(-pow((bxCol - 0.122) / 0.020, 2.0)) * (0.16 + 0.84 * sideBreak) * (0.35 + 0.85 * edgeHair);
      // Long, irregular edge fade gives the side streaks room to thin out before they disappear.
      float edgeWaver = (noise(vec2(uv.y * 22.0 + uMotion * 0.08, 6.7)) - 0.5) * 0.045;
      float edgeFlicker = noise(vec2(uv.y * 37.0 + 1.9, bxCol * 31.0 + 5.4));
      float mobileBeamWidth = mix(1.0, 1.12, belowMd);
      float fadeStart = (0.108 + edgeWaver) * mobileBeamWidth;
      float fadeEndBase = mix(0.162, 0.202, smoothstep(560.0, 620.0, beamY));
      float midBeamNarrow = smoothstep(665.0, 700.0, beamY) * (1.0 - smoothstep(700.0, 735.0, beamY));
      fadeEndBase = mix(fadeEndBase, 0.162, midBeamNarrow);
      fadeEndBase = mix(fadeEndBase, 0.265, smoothstep(745.0, 790.0, beamY));
      float fadeEnd = (fadeEndBase + edgeWaver + (edgeFlicker - 0.5) * 0.025) * mobileBeamWidth;
      float bodyShiftPx = mix(-3.0, -5.0, smoothstep(20.0, 600.0, beamY));
      bodyShiftPx = mix(bodyShiftPx, 3.5, smoothstep(600.0, 700.0, beamY));
      float bodyWidthAdjustPx = 6.0 * smoothstep(560.0, 600.0, beamY);
      bodyWidthAdjustPx = mix(bodyWidthAdjustPx, -11.0, smoothstep(600.0, 700.0, beamY));
      float lowerBodyTrim = smoothstep(560.0, 600.0, beamY) * (1.0 - smoothstep(650.0, 700.0, beamY));
      bodyShiftPx += 3.5 * lowerBodyTrim;
      bodyWidthAdjustPx -= 11.0 * lowerBodyTrim;
      float bodyX = bxCol - bodyShiftPx / 900.0;
      fadeEnd += bodyWidthAdjustPx / 900.0;
      fadeEnd -= (bxCol < 0.0 ? 9.0 : 2.5) * lowerBodyTrim / 900.0;
      float outerFade = 1.0 - smoothstep(fadeStart, fadeEnd, abs(bodyX));

      float coreVert = 0.48 + 1.25 * yTop + 1.45 * yPool;
      float sideVert = (0.34 + 0.58 * yTop + 0.90 * yPool) * (0.52 + 0.48 * sideBreak);

      // White-pink core + rich rose-pink rays with fine internal vertical light fibers
      vec3 rayCore  = vec3(1.00, 0.92, 0.97);
      vec3 rayMid   = vec3(0.98, 0.40, 0.74);
      vec3 rayOuter = vec3(0.84, 0.34, 0.76);
      float edgeMix = smoothstep(0.025, 0.13, abs(bxCol));
      vec3 rayCol = mix(rayMid, rayOuter, edgeMix);

      vec3 sideCol = rayCol * ((curtain * rays * 0.88 + (sideThreadL + sideThreadR) * (0.38 + 0.62 * rays) + atmo) * sideVert * outerFade);
      sideCol *= 1.12;
      float lowerLeftWing = smoothstep(0.08, 0.14, max(-bxCol, 0.0));
      float lowerRightWing = smoothstep(0.08, 0.14, max(bxCol, 0.0));
      float lowerLeftGain = mix(0.70, 0.55, smoothstep(600.0, 650.0, beamY));
      sideCol *= 1.0 + lowerBodyTrim * (lowerLeftGain * lowerLeftWing + 0.10 * lowerRightWing);
      float y650CoreSideCut = smoothstep(600.0, 650.0, beamY) * (1.0 - smoothstep(650.0, 675.0, beamY));
      float leftCoreSideCut = smoothstep(-0.055, -0.035, bxCore) * (1.0 - smoothstep(-0.026, -0.020, bxCore));
      sideCol *= 1.0 - 0.32 * y650CoreSideCut * leftCoreSideCut;
      float y700LeftCoreCut = smoothstep(-0.041, -0.034, bxCore) * (1.0 - smoothstep(-0.034, -0.027, bxCore));
      sideCol *= 1.0 - 0.92 * y700CorePinch * y700LeftCoreCut;
      sideCol *= 1.0 - 0.92 * lowerBodyTrim * smoothstep(0.140, 0.150, abs(bxCol));
      float spineRayTex = 0.92 + 0.10 * rays;
      float fineStriation = 0.24 * r3 + 0.34 * r4 + 0.42 * r5;
      vec3 spineTint = mix(rayCore, rayMid, (1.0 - spineTight) * 0.12);
      vec3 spineCol = spineTint * ((spineProfile * 1.22 * spineRayTex + spineHalo * 0.25) * coreVert);
      spineCol += vec3(1.00, 0.80, 0.92) * spineGlow * (0.08 + 0.12 * fineStriation) * coreVert;
      float spinePeakBoost = 0.42 * smoothstep(670.0, 700.0, beamY) * (1.0 - smoothstep(700.0, 730.0, beamY));
      spineCol += rayCore * spineTight * spinePeakBoost * coreVert;
      float lowerCoreDimming = 1.020 - 0.103 * smoothstep(610.0, 650.0, beamY) * (1.0 - smoothstep(650.0, 675.0, beamY));
      float topCoreGain = 0.065 * (1.0 - smoothstep(20.0, 80.0, beamY));
      spineCol *= lowerCoreDimming * (1.0 + topCoreGain);
      spineCol *= 0.72 * outerFade;
      // Fade the white spine toward the front view without narrowing its envelope.
      spineCol *= 1.0 - 0.35 * viewProgress * (1.0 - uMobile);

      beamCol = (sideCol * 0.94 + spineCol) * vMask;
      float outerBeamStart = mix(0.120, 0.134, belowMd);
      float outerBeamEnd = mix(0.218, 0.244, belowMd);
      beamCol *= 1.0 - smoothstep(outerBeamStart, outerBeamEnd, abs(bxCol));
      float navBeamFade = mix(0.16, 1.0, smoothstep(uNavBottom, uNavBottom + 20.0, beamY));
      float mobileTopFade = mix(1.0, smoothstep(max(uNavBottom - 28.0, 0.0), uNavBottom + 54.0, beamY), belowMd);
      beamCol *= navBeamFade * mobileTopFade;
      beamCol *= 1.0 + (1.0 - uMobile) * highAngle * 0.38 * (1.0 - smoothstep(60.0, 330.0, beamY));
      float veilCrossing = smoothstep(70.0, 150.0, beamY) * (1.0 - smoothstep(350.0, 420.0, beamY));
      beamCol *= 1.0 - 0.32 * highAngle * (1.0 - uMobile) * veilCrossing;
      // Only the narrow bright core passes in front of the clouds; wider beam/glow stays behind
      beamFront = smoothstep(0.024, 0.008, abs(bxCore));
    }
  }
  col += beamCol * (1.0 - beamFront);

  /* ================= CLOUDS (artwork texture with slow float + subtle warp) ================= */
  if (uHasClouds > 0.5) {
    float bx = (uv.x - 0.5) * ax;
    float mobileMix = compactLayout;
    // Target artwork box on 1600x900 stage: x=384..1243 (w=859), y=97..384 (h=287).
    // Compact layouts use a cloud width matched to the shared scene scale.
    float cloudCx = mix(0.0150000, 0.0, compactLayout);
    float cloudW  = mix(0.9544444, responsiveCloudRatio * ax, compactLayout);
    float desktopStageScale = min(uRes.x / 1600.0, uRes.y / 900.0);
    float desktopStageTop = (uRes.y - 900.0 * desktopStageScale) * 0.5;
    float desktopCloudCy = 1.0 - (desktopStageTop + 240.5 * desktopStageScale) / uRes.y;
    float desktopCloudH = 287.0 * desktopStageScale / uRes.y;
    float cloudCy = mix(desktopCloudCy, 1.0 - responsiveCloudTop, mobileMix);
    float responsiveCloudH = responsiveCloudRatio * (287.0 / 859.0) * aspect;
    float cloudH = mix(desktopCloudH, responsiveCloudH, mobileMix);
    if (highAngle > 0.0) {
      float cloudWidthScale = mix(mix(1.32, 1.0, compactLayout), 1.0, viewProgress);
      float cloudHeightScale = mix(mix(1.36, 1.0, compactLayout), 1.0, viewProgress);
      cloudW *= cloudWidthScale;
      cloudH *= cloudHeightScale;
      cloudCx = mix(cloudCx, mix(-0.044, 0.0, compactLayout), highAngle);
      cloudCy += mix(0.050, 0.0, compactLayout) * highAngle;
    }
    // Extend the front-view drape above the frame while pinning its lower hem.
    if (compactLayout < 0.5) {
      float extraHeight = cloudH * 0.36 * viewProgress;
      cloudH += extraHeight;
      cloudCy += extraHeight * 0.5;
    }
    float cloudAx = mix(uRes.x / (900.0 * desktopStageScale), ax, mobileMix);

    float cloudBx = (uv.x - 0.5) * cloudAx;
    float qx = (cloudBx - cloudCx) / cloudW + 0.5;
    float qy = (cloudCy - uv.y) / cloudH + 0.5;

    float ct = uCloudMotion;
    float animMask = uCloudAnimate * smoothstep(-0.08, 0.14, qx) * smoothstep(1.08, 0.86, qx)
                   * smoothstep(-0.12, 0.16, qy) * smoothstep(1.12, 0.84, qy);

    // Gentle breathing float (~2-3px) + organic wing undulation when motion is enabled
    float floatX = sin(ct * 0.32) * 0.0022 * uCloudAnimate;
    float floatY = sin(ct * 0.46) * 0.0048 * uCloudAnimate;

    vec2 warpFlow = vec2(ct * 0.13, -ct * 0.09);
    float wA = fbm3(vec2(qx * 2.4, qy * 1.8) + warpFlow);
    float wB = fbm3(vec2(qx * 2.6 + 4.3, qy * 2.0 + 1.9) - warpFlow * 0.8);
    vec2 warpOffset = vec2(
      (wA - 0.5) * 0.010 + sin(qy * 5.2 + ct * 0.60) * 0.0020,
      (wB - 0.5) * 0.014 + sin(qx * 6.4 - ct * 0.52) * 0.0028
    ) * animMask;

    vec2 sampleQ = vec2(qx + floatX, qy + floatY) + warpOffset;
    float centerFold = exp(-pow((qx - 0.57) / 0.28, 2.0));
    sampleQ.y -= 0.075 * highAngle * (1.0 - compactLayout) * centerFold * smoothstep(0.35, 0.9, qy);
    // Map [0,1] artwork box onto tight crop (193..1903, 38..606) inside 2048x768 texture,
    // allowing smooth sampling into built-in black margins so edges never clip.
    vec2 cloudUv = vec2(0.0942383 + sampleQ.x * 0.8354492, 0.0494792 + sampleQ.y * 0.7408854);

    if (cloudUv.x > 0.005 && cloudUv.x < 0.995 && cloudUv.y > 0.005 && cloudUv.y < 0.995) {
      vec3 rawCloud = texture(uCloudsTex, cloudUv).rgb;
      float texEdge = smoothstep(0.005, 0.045, cloudUv.x) * smoothstep(0.995, 0.955, cloudUv.x)
                    * smoothstep(0.005, 0.045, cloudUv.y) * smoothstep(0.995, 0.955, cloudUv.y);
      float rawLum = max(rawCloud.r, max(rawCloud.g, rawCloud.b));
      float blackClean = smoothstep(0.008, 0.032, rawLum);
      float lowerFold = smoothstep(0.60, 0.92, qy) * (1.0 - centerFold);
      float foldMask = 1.0 - 0.55 * highAngle * (1.0 - compactLayout) * lowerFold;
      float sheer = (highAngle + 0.70 * viewProgress) * (1.0 - compactLayout);
      // A small vertical filter lets the two folds meet through the dark gap.
      vec3 foldBridge = max(texture(uCloudsTex, cloudUv + vec2(0.0, 0.018)).rgb,
                            texture(uCloudsTex, cloudUv - vec2(0.0, 0.018)).rgb);
      float bridge = sheer * centerFold * smoothstep(0.35, 0.62, qy) * 0.32;
      vec3 litCloud = mix(rawCloud, max(rawCloud, foldBridge), bridge);
      vec3 liftedCloud = mix(litCloud, sqrt(max(litCloud, vec3(0.0))) * 0.86, sheer * 0.62);
      liftedCloud *= 1.0 + sheer * centerFold * 0.22;
      float feather = mix(1.0, smoothstep(0.008, 0.075, rawLum), sheer);
      vec3 cloudRgb = liftedCloud * (texEdge * blackClean * foldMask) * (1.0 - 0.12 * sheer) * feather;
      // Let opaque cloud petals veil the wider rear beam so their colors stay rich rather than washed out
      float cloudVeil = smoothstep(0.025, 0.22, rawLum) * texEdge * foldMask * (1.0 - 0.25 * sheer) * feather;
      col *= (1.0 - 0.62 * cloudVeil);
      // Invert tonemap curve so post-tonemap acts as an exact screen composite (black -> transparent)
      vec3 cloudHdr = -log(max(vec3(1.0) - clamp(cloudRgb, 0.0, 0.96), vec3(0.04))) / uExposure;
      cloudHdr.b *= 0.90;
      col += cloudHdr;
    }
  }

  col += beamCol * beamFront;

  /* ================= INNER BEAM SMOKE ================= */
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
    if (uWispEnabled > 0.5 && abs(smokeP.x) < 70.0 && abs(smokeP.y) < 78.0) {
      float warpA = fbm(smokeP * vec2(0.028, 0.034) + vec2(8.1, 2.7));
      float warpB = fbm(smokeP * vec2(0.037, 0.029) + vec2(-4.2, 11.6));
      vec2 warped = smokeP + vec2((warpA - 0.5) * 30.0, (warpB - 0.5) * 24.0);
      float n1 = fbm(warped * vec2(0.036, 0.029) + vec2(1.3, 8.2));
      float n2 = fbm(warped * vec2(0.061, 0.046) + vec2(7.4, -2.1));
      float n3 = fbm(warped * vec2(0.091, 0.067) + vec2(-5.6, 3.9));
      float bodyRadius = length(vec2(warped.x / 54.0, warped.y / 64.0));
      float edgeNoise = fbm(warped * vec2(0.075, 0.052) + vec2(4.9, -6.3));
      float smokeShape = 1.0 - smoothstep(0.76 + (edgeNoise - 0.5) * 0.26, 1.12 + (edgeNoise - 0.5) * 0.30, bodyRadius);
      float mobileSmokeShape = 1.0 - smoothstep(0.66 + (edgeNoise - 0.5) * 0.22, 1.34 + (edgeNoise - 0.5) * 0.28, bodyRadius);
      smokeShape = mix(smokeShape, mobileSmokeShape, belowMd);
      // Phones: widen the top and taper downward, like the reflected cloud in the mockup
      float coneHalfW = mix(66.0, 30.0, smoothstep(-58.0, 62.0, warped.y));
      float coneR = length(vec2(warped.x / coneHalfW, warped.y / 64.0));
      float coneShape = 1.0 - smoothstep(0.56 + (edgeNoise - 0.5) * 0.30, 1.04 + (edgeNoise - 0.5) * 0.34, coneR);
      float coneRim = smoothstep(0.48, 0.80, coneR) * (1.0 - smoothstep(0.80, 1.06, coneR));
      smokeShape = mix(smokeShape, coneShape, belowMd);
      float verticalFade = smoothstep(-68.0, -52.0, smokeP.y) * (1.0 - smoothstep(48.0, 68.0, smokeP.y));
      float smokeAlpha = smokeShape * verticalFade * mix(0.15, 0.35, smoothstep(0.12, 0.74, (n1 + n2 + n3) / 3.0));
      smokeAlpha = min(smokeAlpha * mix(1.18, 1.35, belowMd), mix(0.42, 0.50, belowMd));
      smokeAlpha = min(smokeAlpha + belowMd * coneRim * smokeShape * 0.10, 0.58);
      smokeAlpha *= 1.0 - highAngle * (1.0 - compactLayout);
      vec3 smokeTint = mix(vec3(0.55, 0.37, 0.46), vec3(0.84, 0.67, 0.74), clamp(n1 * 0.62 + n3 * 0.38, 0.0, 1.0));
      vec3 mobileSmokeTint = mix(vec3(0.88, 0.50, 0.70), vec3(1.00, 0.86, 0.93), clamp(n1 * 0.62 + n3 * 0.38, 0.0, 1.0));
      smokeTint = mix(smokeTint, mobileSmokeTint, belowMd);
      vec3 displayCol = 1.0 - exp(-col * uExposure);
      vec3 smokeScreen = 1.0 - (1.0 - displayCol) * (1.0 - smokeTint * smokeAlpha);
      col = -log(max(1.0 - smokeScreen, vec3(0.0001))) / uExposure;
    }
  }

  /* ================= LIGHT SCATTER ================= */
  vec2 bs = vec2((uv.x - 0.5) * floorAx, uv.y - poolY);
  float bloom = exp(-(bs.x * bs.x / 0.07 + bs.y * bs.y / 0.0035)) * 0.18
              + exp(-(bs.x * bs.x / 0.006 + bs.y * bs.y / 0.0005)) * 0.5;
  col += vec3(0.85, 0.38, 0.8) * bloom * (1.0 - 0.92 * highAngle * (1.0 - compactLayout));

  float above = uv.y - (floorHorizon - 0.060);
  float haze = exp(-max(above, 0.0) / 0.03) * exp(-bs.x * bs.x / 0.5) * smoothstep(-0.03, 0.0, above);
  col += vec3(0.35, 0.12, 0.45) * haze * 0.12 * (1.0 - highAngle * (1.0 - compactLayout));

  col = vec3(1.0) - exp(-col * uExposure);
  col += (hash12(frag) - 0.5) / 255.0;

  outColor = vec4(col, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  GL helpers                                                         */
/* ------------------------------------------------------------------ */
function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function createProgram(gl: WebGL2RenderingContext) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */
export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const homeSectionRef = useRef<HTMLElement>(null);
  const progressReadoutRef = useRef<HTMLOutputElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<SceneLayout>("desktop");
  const [frameReady, setFrameReady] = useState(false);
  const [posterOnly, setPosterOnly] = useState(false);
  const debugMode = useSyncExternalStore(
    subscribeDebugMode,
    getDebugModeSnapshot,
    getDebugModeServerSnapshot,
  );

  useEffect(() => {
    const hero = homeSectionRef.current;
    if (!hero) return;
    if (posterOnly) {
      setScrollProgress(1);
      if (progressReadoutRef.current) progressReadoutRef.current.textContent = "p 1.000";
      return;
    }
    return setupHeroScrollProgress(hero, (progress) => {
      if (progressReadoutRef.current) {
        progressReadoutRef.current.textContent = `p ${progress.toFixed(3)}`;
      }
      const cue = scrollCueRef.current;
      if (cue) {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduceMotion) {
          cue.style.opacity = "1";
          cue.style.transform = "translateX(-50%)";
        } else {
          const visible = Math.max(0, Math.min(1, 1 - progress / 0.15));
          cue.style.opacity = visible.toFixed(3);
          cue.style.transform = `translate(-50%, ${(1 - visible) * 12}px)`;
        }
      }
    });
  }, [layout, posterOnly]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (new URLSearchParams(window.location.search).get("nogl") === "1") {
      queueMicrotask(() => setPosterOnly(true));
      return;
    }

    let context: WebGL2RenderingContext | null = null;
    try {
      context = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      });
    } catch {
      // Some browsers deny context creation.
    }
    const gl = context;
    if (!gl) {
      queueMicrotask(() => setPosterOnly(true));
      return;
    }

    const prog = createProgram(gl);
    if (!prog) {
      queueMicrotask(() => setPosterOnly(true));
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.useProgram(prog);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uProgress = gl.getUniformLocation(prog, "uProgress");
    const uMobile = gl.getUniformLocation(prog, "uMobile");
    const uLayout = gl.getUniformLocation(prog, "uLayout");
    const uWispEnabled = gl.getUniformLocation(prog, "uWispEnabled");
    const uMotion = gl.getUniformLocation(prog, "uMotion");
    const uDpr = gl.getUniformLocation(prog, "uDpr");
    const uCloudMotion = gl.getUniformLocation(prog, "uCloudMotion");
    const uCloudAnimate = gl.getUniformLocation(prog, "uCloudAnimate");
    const uReflectionEnabled = gl.getUniformLocation(prog, "uReflectionEnabled");
    const uNavBottom = gl.getUniformLocation(prog, "uNavBottom");
    const uHorizon = gl.getUniformLocation(prog, "uHorizon");
    const uCamH = gl.getUniformLocation(prog, "uCamH");
    gl.uniform1f(gl.getUniformLocation(prog, "uExposure"), CONFIG.exposure);

    let alive = true;
    let firstFrame = true;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forceFrozenFrame = new URLSearchParams(window.location.search).get("freeze") === "1";
    let reducedMotion = forceFrozenFrame || reducedMotionQuery.matches;
    let sceneLayout = getSceneLayout(window.innerWidth, document.documentElement.clientHeight);
    setLayout(sceneLayout);

    let dpr = 1;
    let dprLimit = CONFIG.maxDpr;
    let guardStopped = false;
    let sampleCount = 0;
    let sampleTime = 0;
    let previousFrame = 0;
    let loweredDpr = false;
    let guardComplete = false;
    const simulateSlow = new URLSearchParams(window.location.search).get("debug") === "1" &&
      new URLSearchParams(window.location.search).get("slow") === "1";
    const logTier = (tier: string) => {
      if (new URLSearchParams(window.location.search).get("debug") === "1") {
        console.info(`[hero performance] ${tier}`);
      }
    };
    let rafId = 0;
    let lastSmallFrame = 0;
    const start = performance.now();
    let lastProgressTime = start;
    let smoothedProgress = scrollProgress.current;
    const draw = (now = performance.now()) => {
      const elapsed = (now - start) * 0.001;
      const progress = scrollProgress.current;
      const overhead = 1 - progress * progress * (3 - 2 * progress);
      document.documentElement.style.setProperty("--camera-overhead", String(overhead));
      document.documentElement.toggleAttribute("data-camera-overhead", overhead > 0);
      const progressDelta = Math.min(Math.max((now - lastProgressTime) * 0.001, 0), 0.1);
      lastProgressTime = now;
      if (forceFrozenFrame || reducedMotion) {
        smoothedProgress = progress;
      } else {
        const smoothing = 1.0 - Math.exp(-progressDelta / 0.085);
        smoothedProgress += (progress - smoothedProgress) * smoothing;
      }
      if (progressReadoutRef.current) {
        progressReadoutRef.current.textContent = `p ${progress.toFixed(3)}`;
      }
      const compact = sceneLayout === "tablet" || sceneLayout === "mobile";
      const aspect = window.innerWidth / Math.max(document.documentElement.clientHeight, 1);
      const compactProgress = Math.max(0, Math.min(1, (aspect - 0.75) / 0.70));
      const floorT = Math.max(0, Math.min(1, (aspect - 1.30) / 0.15));
      let tabletFloorStart = 0.68 + 0.0901 * floorT * floorT * (3 - 2 * floorT);
      if (sceneLayout === "tablet") {
        let wordmarkWidth = 0.63;
        const wordmarkCenter = 0.392 + 0.11733333 * aspect;
        if (aspect < 0.80) wordmarkWidth = Math.max(0.63, Math.min(0.78, 1.8 / aspect - 1.62));
        else if (aspect >= 1.35) wordmarkWidth = Math.max(0.378125, Math.min(0.63, 4.93425 / aspect - 3.025));
        const wordmarkBottom = wordmarkCenter + (wordmarkWidth * aspect * (169 / 605)) / 2;
        tabletFloorStart = Math.max(tabletFloorStart, Math.min(0.88, wordmarkBottom + 0.015));
      }
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, CONFIG.seed);
      gl.uniform1f(uProgress, smoothedProgress);
      gl.uniform1f(uMobile, compact ? 1.0 : 0.0);
      gl.uniform1f(uLayout, sceneLayout === "mobile" ? 2.0 : sceneLayout === "tablet" ? 1.0 : 0.0);
      gl.uniform1f(uWispEnabled, new URLSearchParams(window.location.search).get("noWisp") === "1" ? 0.0 : 1.0);
      gl.uniform1f(uReflectionEnabled, new URLSearchParams(window.location.search).get("noReflection") === "1" ? 0.0 : 1.0);
      gl.uniform1f(uHorizon, compact ? (sceneLayout === "mobile" ? 0.32 : 1.0 - tabletFloorStart) : CONFIG.horizon);
      gl.uniform1f(uCamH, compact ? 0.137 - 0.037 * compactProgress : CONFIG.cameraHeight);
      const navSelector = compact ? ".navbar-compact-header nav" : ".navbar-wide-header nav";
      const navBottom = document.querySelector(navSelector)?.getBoundingClientRect().bottom ?? (compact ? 64 : 97);
      gl.uniform1f(uNavBottom, navBottom * 900 / Math.max(canvas.clientHeight, 1));
      gl.uniform1f(uMotion, reducedMotion ? 0.0 : elapsed);
      gl.uniform1f(uCloudMotion, reducedMotion ? 0.0 : elapsed);
      gl.uniform1f(uCloudAnimate, reducedMotion ? 0.0 : 1.0);
      gl.uniform1f(uDpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (firstFrame) {
        firstFrame = false;
        setFrameReady(true);
      }
    };

    const stopLoop = () => {
      if (rafId === 0) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const loop = (now: number) => {
      rafId = 0;
      if (!alive || reducedMotion || document.hidden || guardStopped) return;
      if ((sceneLayout === "tablet" || sceneLayout === "mobile") && now - lastSmallFrame < 1000 / 30) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastSmallFrame = now;
      if (!guardComplete && previousFrame > 0) {
        // RAF intervals include the intentional 30 FPS cap on compact layouts.
        // Normalize that budget to a 60 FPS interval before applying thresholds.
        const targetInterval = sceneLayout === "tablet" || sceneLayout === "mobile" ? 1000 / 30 : 1000 / 60;
        sampleTime += simulateSlow ? 60 : Math.max(0, now - previousFrame - targetInterval) + 1000 / 60;
        sampleCount++;
      }
      previousFrame = now;
      if (sampleCount >= 90) {
        const average = sampleTime / sampleCount;
        sampleTime = 0;
        sampleCount = 0;
        if (!loweredDpr && average > 24) {
          loweredDpr = true;
          dprLimit = dpr > 1.25 ? 1.25 : dpr > 1 ? 1 : dpr * 0.8;
          logTier(`DPR cap ${dprLimit}, average ${average.toFixed(1)}ms`);
          resize();
        } else if (loweredDpr && average > 40) {
          guardStopped = true;
          logTier(`poster, average ${average.toFixed(1)}ms`);
          setPosterOnly(true);
          setScrollProgress(1);
          return;
        } else {
          logTier(`DPR ${dpr}, average ${average.toFixed(1)}ms`);
          guardComplete = true;
        }
      }
      draw(now);
      rafId = requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (!alive || reducedMotion || document.hidden || guardStopped || rafId !== 0) return;
      rafId = requestAnimationFrame(loop);
    };
    const updateCompactCrystalBounds = () => {
      const stage = document.querySelector<HTMLElement>(".scene-stage");
      if (!stage) return;
      const width = window.innerWidth;
      const height = Math.max(document.documentElement.clientHeight, 1);
      const aspect = width / height;
      const smoothstep = (edge0: number, edge1: number, value: number) => {
        const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
        return t * t * (3 - 2 * t);
      };

      const transitionGroups = Array.from(
        document.querySelectorAll<HTMLElement>(".scene-crystals-compact [data-crystal-group]"),
      );
      const clearTransitionOverrides = () => {
        for (const group of transitionGroups) {
          const images = group.querySelectorAll<HTMLElement>("[data-crystal], [data-crystal-mobile]");
          const cord = group.querySelector<HTMLElement>("div");
          group.style.removeProperty("--compact-crystal-left");
          for (const image of images) {
            image.style.removeProperty("--compact-crystal-top");
            image.style.removeProperty("--compact-crystal-image-left");
            image.style.removeProperty("--compact-crystal-width");
            image.style.removeProperty("--compact-crystal-height");
          }
          cord?.style.removeProperty("--compact-crystal-cord-height");
        }
      };
      const clearStageVars = () => {
        stage.style.removeProperty("--compact-crystal-center-y");
        stage.style.removeProperty("--compact-crystal-max");
        stage.style.removeProperty("--compact-crystal-half");
      };

      if (aspect <= 1.45) {
        clearTransitionOverrides();
        const progress = Math.max(0, Math.min(1, (aspect - 0.75) / 0.70));
        let cloudRatio = 0.96 + (0.90 - 0.96) * smoothstep(0.75, 0.80, aspect);
        cloudRatio += ((859 / 1600) - cloudRatio) * smoothstep(1.35, 1.45, aspect);
        const mobileCloudShift = width < 768 ? 0.08 : 0;
        const cloudCenterY = (0.30 + 0.0101 * progress + mobileCloudShift) * height;
        const cloudTop = cloudCenterY - cloudRatio * (287 / 859) * width / 2;
        const navBottom = document.querySelector(".navbar-compact-header nav")?.getBoundingClientRect().bottom ?? 64;
        const gap = Math.max(0, cloudTop - navBottom);
        const crystalMax = Math.max(4, Math.min(54, gap - 12));
        const crystalCenter = navBottom + gap / 2;
        stage.style.setProperty("--compact-crystal-center-y", `${crystalCenter.toFixed(2)}px`);
        stage.style.setProperty("--compact-crystal-max", `${crystalMax.toFixed(2)}px`);
        stage.style.setProperty("--compact-crystal-half", `${(crystalMax / 2).toFixed(2)}px`);
        if (width < 768) {
          for (const group of transitionGroups) {
            const image = group.querySelector<HTMLElement>("[data-crystal-mobile]");
            if (!image) continue;
            const { width: imageWidth, height: imageHeight } = image.getBoundingClientRect();
            if (!imageWidth || !imageHeight) continue;
            const scale = Math.min(1.5, 54 / imageWidth, 54 / imageHeight, crystalMax / imageWidth, crystalMax / imageHeight);
            image.style.setProperty("--compact-crystal-width", `${(imageWidth * scale).toFixed(2)}px`);
            image.style.setProperty("--compact-crystal-height", `${(imageHeight * scale).toFixed(2)}px`);
          }
        }
        return;
      }

      clearStageVars();
      if (aspect > 16 / 9) {
        clearTransitionOverrides();
        return;
      }

      const stageRect = stage.getBoundingClientRect();
      const stageWidth = stageRect.width;
      if (!stageWidth) return;
      const stageScale = stageWidth / 1600;
      const navRect = document.querySelector<HTMLElement>(".navbar-wide-header nav")?.getBoundingClientRect();
      const navBottom = navRect?.bottom ?? 64;
      const cloud = {
        left: stageRect.left + 384 * stageScale,
        right: stageRect.left + 1243 * stageScale,
        top: stageRect.top + 97 * stageScale,
        bottom: stageRect.top + 384 * stageScale,
      };
      const gap = Math.max(0, cloud.top - navBottom);
      const compactMax = Math.max(4, Math.min(54, gap - 12));
      const compactCenterY = navBottom - stageRect.top + gap / 2;
      const progress = smoothstep(1.45, 16 / 9, aspect);
      const xProgress = 1 - Math.pow(1 - progress, 3);
      const yProgress = progress * progress;
      const letterRect = document.querySelector<HTMLElement>(".scene-wordmark")?.getBoundingClientRect();
      const navLocal = navRect
        ? { left: navRect.left - stageRect.left, right: navRect.right - stageRect.left, top: navRect.top - stageRect.top, bottom: navRect.bottom - stageRect.top }
        : null;
      const cloudLocal = { left: cloud.left - stageRect.left, right: cloud.right - stageRect.left, top: cloud.top - stageRect.top, bottom: cloud.bottom - stageRect.top };
      const letterLocal = letterRect
        ? { left: letterRect.left - stageRect.left, right: letterRect.right - stageRect.left, top: letterRect.top - stageRect.top, bottom: letterRect.bottom - stageRect.top }
        : null;
      const intersects = (a: { left: number; right: number; top: number; bottom: number }, b: { left: number; right: number; top: number; bottom: number }) =>
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

      for (const group of transitionGroups) {
        const id = group.dataset.crystalGroup;
        const compactX = Number.parseFloat(group.dataset.compactX || "50");
        const image = group.querySelector<HTMLElement>(width < 768 ? "[data-crystal-mobile]" : "[data-crystal]");
        const cord = group.querySelector<HTMLElement>("div");
        const wideImage = id ? document.querySelector<HTMLElement>(`.scene-crystals-wide [data-crystal="${id}"]`) : null;
        const wideGroup = id ? document.querySelector<HTMLElement>(`.scene-crystals-wide [data-crystal-group="${id}"]`) : null;
        const wideCord = id ? document.querySelector<HTMLElement>(`.scene-crystals-wide [data-cord="${id}"]`) : null;
        if (!id || !image || !cord || !wideImage || !wideGroup) continue;

        const targetStyle = getComputedStyle(wideImage);
        const targetGroupLeft = Number.parseFloat(getComputedStyle(wideGroup).left) || 0;
        const targetImageLeft = Number.parseFloat(targetStyle.left) || 0;
        const targetImageTop = Number.parseFloat(targetStyle.top) || 0;
        const targetWidth = Number.parseFloat(targetStyle.width) || 0;
        const targetHeight = Number.parseFloat(targetStyle.height) || 0;
        const targetCordHeight = wideCord ? Number.parseFloat(getComputedStyle(wideCord).height) || targetImageTop : targetImageTop;
        const mobileScale = width < 768 ? 1.5 : 1.0;
        const startScale = Math.min(
          mobileScale,
          54 / Math.max(targetWidth, 1),
          54 / Math.max(targetHeight, 1),
          compactMax / Math.max(targetWidth, 1),
          compactMax / Math.max(targetHeight, 1),
        );
        const startWidth = targetWidth * startScale;
        const startHeight = targetHeight * startScale;
        const targetX = targetGroupLeft + targetImageLeft + targetWidth / 2;
        const targetY = targetImageTop + targetHeight / 2;
        const startX = (compactX / 100) * stageWidth;
        const desiredCenterX = startX + (targetX - startX) * xProgress;
        let centerX = desiredCenterX;
        let centerY = compactCenterY + (targetY - compactCenterY) * yProgress;
        const imageWidth = startWidth + (targetWidth - startWidth) * progress;
        const imageHeight = startHeight + (targetHeight - startHeight) * progress;
        const halfWidth = imageWidth / 2;
        const halfHeight = imageHeight / 2;
        const targetSide = targetX < (cloudLocal.left + cloudLocal.right) / 2 ? -1 : 1;

        for (let attempt = 0; attempt < 3; attempt += 1) {
          const candidate = { left: centerX - halfWidth, right: centerX + halfWidth, top: centerY - halfHeight, bottom: centerY + halfHeight };
          if (navLocal && intersects(candidate, navLocal)) {
            centerY = navLocal.bottom + halfHeight + 2;
            continue;
          }
          if (intersects(candidate, cloudLocal)) {
            centerX = targetSide < 0 ? cloudLocal.left - halfWidth - 2 : cloudLocal.right + halfWidth + 2;
            continue;
          }
          if (letterLocal && intersects(candidate, letterLocal)) {
            centerX = targetSide < 0 ? letterLocal.left - halfWidth - 2 : letterLocal.right + halfWidth + 2;
            continue;
          }
          break;
        }

        centerX = Math.max(halfWidth, Math.min(stageWidth - halfWidth, centerX));
        const groupX = startX + (targetGroupLeft - startX) * xProgress + (centerX - desiredCenterX);
        const imageTop = centerY - halfHeight;
        group.style.setProperty("--compact-crystal-left", `${(groupX / stageWidth) * 100}%`);
        image.style.setProperty("--compact-crystal-image-left", `${centerX - groupX}px`);
        image.style.setProperty("--compact-crystal-top", `${imageTop}px`);
        image.style.setProperty("--compact-crystal-width", `${imageWidth}px`);
        image.style.setProperty("--compact-crystal-height", `${imageHeight}px`);
        cord.style.setProperty("--compact-crystal-cord-height", `${imageTop + (targetCordHeight - targetImageTop) * progress}px`);
      }
    };
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = forceFrozenFrame || ev.matches;
      draw();
      if (reducedMotion) stopLoop();
      else startLoop();
    };
    const onResize = () => {
      const nextLayout = getSceneLayout(window.innerWidth, document.documentElement.clientHeight);
      if (nextLayout === sceneLayout) {
        resize();
        return;
      }
      sceneLayout = nextLayout;
      setLayout(nextLayout);
      resize();
    };
    const onVisibilityChange = () => {
      previousFrame = 0;
      if (document.hidden) {
        stopLoop();
      } else {
        draw();
        startLoop();
      }
    };
    reducedMotionQuery.addEventListener("change", onMotionChange);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    const mountTexture = (unit: number, samplerName: string, flagName: string, src: string) => {
      const tex = gl.createTexture();
      const uFlag = gl.getUniformLocation(prog, flagName);
      gl.uniform1i(gl.getUniformLocation(prog, samplerName), unit);
      gl.uniform1f(uFlag, 0.0);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

      const img = new window.Image();
      const upload = () => {
        if (!alive) return;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.uniform1f(uFlag, 1.0);
        draw();
      };
      img.onload = upload;
      img.src = src;
      if (img.complete && img.naturalWidth > 0) upload();
      return tex;
    };

    const resize = () => {
      updateCompactCrystalBounds();
      const smallScreen = sceneLayout === "tablet" || sceneLayout === "mobile";
      const dprCap = smallScreen ? CONFIG.mobileMaxDpr : CONFIG.maxDpr;
      dpr = Math.min(window.devicePixelRatio || 1, dprCap, dprLimit);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      draw();
    };
    resize();

    const textTex = mountTexture(0, "uTextTex", "uHasText", wordmarkReflectionTexture.src);
    const cloudsTex = mountTexture(1, "uCloudsTex", "uHasClouds", cloudsImg.src);
    const shadowTex = mountTexture(2, "uShadowTex", "uHasShadow", wordmarkShadowMask.src);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener("orientationchange", onResize);
    startLoop();

    return () => {
      alive = false;
      stopLoop();
      ro.disconnect();
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      gl.deleteTexture(textTex);
      gl.deleteTexture(cloudsTex);
      gl.deleteTexture(shadowTex);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <>
      <main
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          background: "#000",
          overflow: "hidden",
        }}
      >
        <picture style={{ position: "absolute", inset: 0 }}>
          <source media="(max-aspect-ratio: 3/4)" srcSet={mobileHeroPoster.src} />
          {/* The canvas poster remains underneath the live scene while it loads. */}
          <img src={heroPoster.src} alt="" aria-hidden style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </picture>
        <canvas
          ref={canvasRef}
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            display: "block",
            opacity: frameReady && !posterOnly ? 1 : 0,
            transition: "opacity 300ms ease",
          }}
        />
        <div className="scene-stage pointer-events-none fixed" data-layout={layout}>
          <Crystals />
          <ExcelWordmark />
        </div>
      </main>
      <Navbar layout={layout} />
      <div ref={scrollCueRef} className="excel-scroll-cue" aria-hidden="true">
        <svg className="excel-scroll-cue-star" viewBox="0 0 20 20" focusable="false">
          <path d="M10 0c.45 6.1 1.15 8.55 10 10-8.85 1.45-9.55 3.9-10 10C9.55 13.9 8.85 11.45 0 10 8.85 8.55 9.55 6.1 10 0Z" />
        </svg>
        <span className="excel-scroll-cue-line" />
        <span className="excel-scroll-cue-label">SCROLL TO EXPLORE</span>
      </div>
      {debugMode && (
        <output
          ref={progressReadoutRef}
          aria-hidden="true"
          style={{
            position: "fixed",
            left: 12,
            top: layout === "tablet" || layout === "mobile" ? 76 : 12,
            zIndex: 100,
            color: "rgba(255,255,255,.8)",
            background: "rgba(0,0,0,.65)",
            padding: "4px 7px",
            borderRadius: 4,
            font: "12px/1.2 var(--font-geist-mono), monospace",
            pointerEvents: "none",
          }}
        >
          p 0.000
        </output>
      )}
      <section
        ref={homeSectionRef}
        id="home"
        aria-labelledby="home-heading"
        tabIndex={-1}
        className="relative z-10"
        style={{ height: `${getHeroScrollLength(layout)}svh` }}
      >
        <h1 id="home-heading" className="sr-only">
          EXCEL Tech Fest
        </h1>
      </section>
      {PAGE_SECTIONS.map(({ id, label, title, copy }) => (
        <section
          key={id}
          id={id}
          aria-labelledby={`${id}-heading`}
          tabIndex={-1}
          className="relative z-10 flex items-center justify-center px-6 py-24"
          style={{
            minHeight: "100svh",
            background: "linear-gradient(180deg, rgba(4, 1, 8, 0.72), rgba(8, 3, 12, 0.92))",
          }}
        >
          <div
            className="w-full max-w-3xl rounded-3xl border p-8 backdrop-blur-xl md:p-12"
            style={{
              background: "rgba(10, 5, 14, 0.84)",
              borderColor: "rgba(255, 222, 238, 0.16)",
              boxShadow: "0 24px 80px rgba(0, 0, 0, 0.38)",
            }}
          >
            <p className="mb-4 text-xs uppercase tracking-[0.3em] text-pink-200/80">{label}</p>
            <h2 id={`${id}-heading`} className="text-3xl font-light text-white md:text-5xl">
              {title}
            </h2>
            <p className="mt-6 max-w-2xl text-base leading-8 text-white/70">{copy}</p>
          </div>
        </section>
      ))}
    </>
  );
}
