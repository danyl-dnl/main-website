"use client";
import { useEffect, useRef } from "react";
import textImg from "./assets/text.webp";
import cloudsImg from "./assets/clouds.webp";
import Navbar from "./navbar";
import Crystals from "./crystals";
import ExcelWordmark from "./excel-wordmark";

const CONFIG = {
  horizon: 0.2295,
  cameraHeight: 0.100,
  exposure: 1.15,
  seed: 12.0,
  maxDpr: 1.5,
  mobileMaxDpr: 1.25,
};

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
uniform float uMobile;
uniform float uMotion;
uniform float uDpr;
uniform float uHorizon;
uniform float uCamH;
uniform float uExposure;
uniform float uCloudMotion;
uniform float uCloudAnimate;
uniform sampler2D uTextTex;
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

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;
  float t = uTime;

  float fit = pow(min(1.0, aspect / 1.78), 0.55);
  float ax = aspect / fit;

  float poolY = uHorizon - uCamH;
  vec3 col = vec3(0.0);
  float below = uHorizon - uv.y;

  /* ================= FLOOR ================= */
  float zSafe = min(uCamH / max(below, 0.035), 4.0);
  float rSafe = length(vec2((uv.x - 0.5) * ax * zSafe, zSafe - 1.0));
  float rFw = clamp(fwidth(rSafe), 0.0, 0.25);
  if (below > 0.040) {
    float z = zSafe;
    vec2 p = vec2((uv.x - 0.5) * ax * z, z - 1.0);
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

    float textShadow = 0.0;
    // Perspective-projected EXCEL shadow / reflection on the foreground floor (soft blur, ~60% strength)
    if (uHasText > 0.5 && p.y < -0.02 && p.y > -0.56) {
      float desktopMix = smoothstep(0.5, 1.3, aspect);
      float ty = (-p.y - 0.050) / 0.405;
      float desktopTxScale = mix(0.66, 0.475, desktopMix);
      float desktopTxOffset = mix(0.0, 0.065, desktopMix);
      float txScale = mix(desktopTxScale, 0.325, uMobile);
      float txOffset = mix(desktopTxOffset, 0.010, uMobile);
      float tx = p.x / (txScale + (-p.y) * 0.20) + 0.5 + txOffset;
      if (tx > -0.04 && tx < 1.04 && ty > -0.04 && ty < 1.04) {
        vec2 tuv = vec2(tx, ty);
        vec2 r1 = vec2(0.00825, 0.0150);
        vec2 r2 = vec2(0.01875, 0.0345);
        float textAlpha = texture(uTextTex, clamp(tuv, 0.0, 1.0)).a * 0.18;
        textAlpha += (texture(uTextTex, clamp(tuv + vec2( r1.x,  0.0), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2(-r1.x,  0.0), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2( 0.0,  r1.y), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2( 0.0, -r1.y), 0.0, 1.0)).a) * 0.09;
        textAlpha += (texture(uTextTex, clamp(tuv + vec2( r2.x,  r2.y * 0.7), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2(-r2.x,  r2.y * 0.7), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2( r2.x, -r2.y * 0.7), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2(-r2.x, -r2.y * 0.7), 0.0, 1.0)).a) * 0.055;
        textAlpha += (texture(uTextTex, clamp(tuv + vec2( r2.x * 1.45,  0.0), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2(-r2.x * 1.45,  0.0), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2( 0.0,  r2.y * 1.45), 0.0, 1.0)).a
                    + texture(uTextTex, clamp(tuv + vec2( 0.0, -r2.y * 1.45), 0.0, 1.0)).a) * 0.06;
        float shFade = smoothstep(-0.02, 0.10, ty) * (1.0 - smoothstep(0.82, 1.02, ty));
        float shadow = clamp(textAlpha * 1.38, 0.0, 1.0) * shFade;
        floorCol *= (1.0 - 0.88 * shadow);
        textShadow = shadow;
      }
    }

    // Glossy specular glint reflecting across the shadowed center floor (like wet obsidian)
    floorCol += vec3(1.00, 0.72, 0.88) * beamRefl * 0.18;

    float horizonFade = smoothstep(0.045, 0.075, below);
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

      float spread = smoothstep(760.0, 790.0, s.y) * (1.0 - smoothstep(380.0, 720.0, abs(s.x - 800.0)));
      float glint = step(0.996, hash12(floor(s / vec2(3.0, 2.0)))) * noise(s / vec2(40.0, 14.0));
      floorCol += vec3(0.85, 0.55, 0.90) * glint * spread * 0.35;
      floorCol += vec3(0.40, 0.14, 0.45) * pow(ridged(v * 1.6 + 11.0), 4.0) * spread * 0.30;
    }

    floorCol *= 1.0 - 0.55 * textShadow;

    col += floorCol;
  }

       /* ================= CENTRAL FALLING LIGHT RAYS ================= */
  vec3 beamCol = vec3(0.0);
  float beamFront = 0.0;
  {
    float bx = (uv.x - 0.5) * ax;
    float bxCol = bx - 0.00111;   // column centre (x=801)
    float bxCore = bx - 0.03556;  // bright spine (x=832)
    if (uv.y > poolY - 0.02 && abs(bxCol) < 0.20) {
      float tb = clamp((uv.y - poolY) / (1.0 - poolY), 0.0, 1.0); // 0 at pool, 1 at top
      float vMask = smoothstep(poolY - 0.016, poolY + 0.016, uv.y);
      float yPool = exp(-tb / 0.20);
      float ym = uMotion * 0.08;

      // Three scales of distinct vertical bars (crisp edges, dark gaps)
      float uA = bxCol * 95.0;
      float cA = floor(uA); float fA = uA - cA;
      float bA = smoothstep(0.0, 0.18, fA) * (1.0 - smoothstep(0.72, 1.0, fA))
               * pow(smoothstep(0.30, 0.95, noise(vec2(cA, uv.y * 0.9 + ym))), 0.8)
               * (0.55 + 0.45 * hash12(vec2(cA * 1.7, 3.1)));

      float uB = bxCol * 210.0 + 41.3;
      float cB = floor(uB); float fB = uB - cB;
      float bB = smoothstep(0.0, 0.18, fB) * (1.0 - smoothstep(0.72, 1.0, fB))
               * pow(smoothstep(0.30, 0.95, noise(vec2(cB, uv.y * 0.7 + ym + 41.3))), 1.2)
               * (0.55 + 0.45 * hash12(vec2(cB * 1.7 + 41.3, 3.1)));

      float uC = bxCol * 420.0 + 77.7;
      float cC = floor(uC); float fC = uC - cC;
      float bC = smoothstep(0.0, 0.18, fC) * (1.0 - smoothstep(0.72, 1.0, fC))
               * pow(smoothstep(0.30, 0.95, noise(vec2(cC, uv.y * 0.5 + ym + 77.7))), 2.0)
               * (0.55 + 0.45 * hash12(vec2(cC * 1.7 + 77.7, 3.1)));

      float rays = 0.62 * bA + 0.55 * bB + 0.45 * bC;

      // Outer streaks end at random heights
      float lenR = hash12(vec2(floor(bxCol * 150.0), 3.7));
      float reach = 0.35 + 0.65 * lenR;
      float edgeDist = smoothstep(0.05, 0.12, abs(bxCol));
      float keep = 1.0 - edgeDist * smoothstep(reach, reach + 0.25, tb);

      // Outer bars: dim up high, bright near the pool. Hard outer edge at about +-0.135
      float outerAmp = 0.07 + 1.15 * pow(yPool, 1.2);
      float outerEdge = 1.0 - smoothstep(0.128, 0.142, abs(bxCol));

      // Inner band around the spine: narrow in the middle, wider at top and near the pool
      float cenW = 0.017 + 0.018 * smoothstep(0.5, 0.95, uv.y) + 0.020 * yPool;
      float cen = exp(-(bxCore * bxCore) / (2.0 * cenW * cenW));
      float centerAmp = 0.20 + 1.0 * yPool;

      // White-pink spine
      float spineT = exp(-bxCore * bxCore / 0.00030);
      float spineH = exp(-bxCore * bxCore / 0.0032);
      float coreVert = 0.55 + 0.9 * smoothstep(0.6, 0.98, uv.y) + 1.2 * yPool;

      vec3 rayCore  = vec3(1.00, 0.92, 0.97);
      vec3 rayMid   = vec3(0.98, 0.40, 0.74);
      vec3 rayOuter = vec3(0.80, 0.32, 0.72);
      float edgeMix = smoothstep(0.025, 0.13, abs(bxCol));
      vec3 rc = mix(rayMid, rayOuter, edgeMix);

      beamCol = rc * (rays * (outerAmp * outerEdge * keep + centerAmp * cen * 1.3));
      float sp = clamp(spineT * 0.9, 0.0, 1.0);
      beamCol += mix(rayMid, rayCore, sp) * ((spineT * (0.55 + 0.7 * rays) + spineH * 0.22) * coreVert);
      beamCol *= vMask;

      beamFront = smoothstep(0.028, 0.007, abs(bxCore));
    }
  }
  col += beamCol * (1.0 - beamFront);

  /* ================= CLOUDS (artwork texture with slow float + subtle warp) ================= */
  if (uHasClouds > 0.5) {
    float bx = (uv.x - 0.5) * ax;
    float mobileMix = uMobile;
    // Target artwork box on 1600x900 stage: x=384..1243 (w=859), y=97..384 (h=287).
    // Below md, lower clouds to keep them grouped with EXCEL between the navbar and floor ring.
    float cloudCx = 0.0150000;
    float cloudW  = 0.9544444;
    float desktopStageScale = min(uRes.x / 1600.0, uRes.y / 900.0);
    float desktopStageTop = (uRes.y - 900.0 * desktopStageScale) * 0.5;
    float desktopCloudCy = 1.0 - (desktopStageTop + 240.5 * desktopStageScale) / uRes.y;
    float desktopCloudH = 287.0 * desktopStageScale / uRes.y;
    float cloudCy = mix(desktopCloudCy, 0.5877778, mobileMix);
    float cloudH = mix(desktopCloudH, 0.3174046, mobileMix);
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
    // Map [0,1] artwork box onto tight crop (193..1903, 38..606) inside 2048x768 texture,
    // allowing smooth sampling into built-in black margins so edges never clip.
    vec2 cloudUv = vec2(0.0942383 + sampleQ.x * 0.8354492, 0.0494792 + sampleQ.y * 0.7408854);

    if (cloudUv.x > 0.005 && cloudUv.x < 0.995 && cloudUv.y > 0.005 && cloudUv.y < 0.995) {
      vec3 rawCloud = texture(uCloudsTex, cloudUv).rgb;
      float texEdge = smoothstep(0.005, 0.045, cloudUv.x) * smoothstep(0.995, 0.955, cloudUv.x)
                    * smoothstep(0.005, 0.045, cloudUv.y) * smoothstep(0.995, 0.955, cloudUv.y);
      float rawLum = max(rawCloud.r, max(rawCloud.g, rawCloud.b));
      float blackClean = smoothstep(0.008, 0.032, rawLum);
      vec3 cloudRgb = rawCloud * (texEdge * blackClean);
      // Let opaque cloud petals veil the wider rear beam so their colors stay rich rather than washed out
      float cloudVeil = smoothstep(0.025, 0.22, rawLum) * texEdge;
      col *= (1.0 - 0.62 * cloudVeil);
      // Invert tonemap curve so post-tonemap acts as an exact screen composite (black -> transparent)
      vec3 cloudHdr = -log(max(vec3(1.0) - clamp(cloudRgb, 0.0, 0.96), vec3(0.04))) / uExposure;
      cloudHdr.b *= 0.90;
      col += cloudHdr;
    }
  }

  col += beamCol * beamFront;

  /* faint inverted cloud inside the lower beam: soft overlapping puffs with lit lower rims */
  {
    vec2 s = vec2((uv.x - 0.5) * ax * 900.0 + 800.0, (1.0 - uv.y) * 900.0);
    if (abs(s.x - 828.0) < 80.0 && abs(s.y - 692.0) < 100.0) {
      float drift = uCloudMotion * 0.10;
      vec2 w = s + (vec2(fbm(s / 17.0 + drift), fbm(s / 17.0 + 8.0 - drift)) - 0.5) * 16.0;
      vec3 puffs[9] = vec3[9](
        vec3(800.0, 658.0, 17.0), vec3(793.0, 677.0, 16.0), vec3(819.0, 678.0, 22.0),
        vec3(849.0, 689.0, 19.0), vec3(863.0, 695.0, 10.0), vec3(810.0, 704.0, 18.0),
        vec3(836.0, 706.0, 20.0), vec3(845.0, 727.0, 13.0), vec3(832.0, 740.0, 14.0));
      float body = 0.0;
      float rim = 0.0;
      for (int i = 0; i < 9; i++) {
        vec2 d = w - puffs[i].xy;
        float q = length(d) / puffs[i].z;
        float inside = 1.0 - smoothstep(0.82, 1.08, q);
        float edge = smoothstep(0.45, 0.92, q) * inside * smoothstep(-0.2, 0.8, d.y / puffs[i].z);
        body = body + inside * (1.0 - body) * 0.34;
        rim = max(rim * (1.0 - inside * 0.45), edge);
      }
      float grain = 0.65 + 0.7 * fbm(s / 9.0 + drift);
      col += (vec3(0.50, 0.17, 0.32) * body + vec3(0.62, 0.40, 0.50) * rim) * grain * 1.05;
    }
  }

  /* ================= LIGHT SCATTER ================= */
  vec2 bs = vec2((uv.x - 0.5) * ax, uv.y - poolY);
  float bloom = exp(-(bs.x * bs.x / 0.07 + bs.y * bs.y / 0.0035)) * 0.18
              + exp(-(bs.x * bs.x / 0.006 + bs.y * bs.y / 0.0005)) * 0.5;
  col += vec3(0.85, 0.38, 0.8) * bloom;

  float above = uv.y - (uHorizon - 0.060);
  float haze = exp(-max(above, 0.0) / 0.03) * exp(-bs.x * bs.x / 0.5) * smoothstep(-0.03, 0.0, above);
  col += vec3(0.35, 0.12, 0.45) * haze * 0.12;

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
    console.error(gl.getShaderInfoLog(sh));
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
    console.error(gl.getProgramInfoLog(prog));
    return null;
  }
  return prog;
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */
export default function Page() {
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
      console.warn("WebGL2 not supported");
      return;
    }

    const prog = createProgram(gl);
    if (!prog) return;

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
    const uMobile = gl.getUniformLocation(prog, "uMobile");
    const uMotion = gl.getUniformLocation(prog, "uMotion");
    const uDpr = gl.getUniformLocation(prog, "uDpr");
    const uCloudMotion = gl.getUniformLocation(prog, "uCloudMotion");
    const uCloudAnimate = gl.getUniformLocation(prog, "uCloudAnimate");
    gl.uniform1f(gl.getUniformLocation(prog, "uHorizon"), CONFIG.horizon);
    gl.uniform1f(gl.getUniformLocation(prog, "uCamH"), CONFIG.cameraHeight);
    gl.uniform1f(gl.getUniformLocation(prog, "uExposure"), CONFIG.exposure);

    let alive = true;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forceFrozenFrame = new URLSearchParams(window.location.search).get("freeze") === "1";
    let reducedMotion = forceFrozenFrame || reducedMotionQuery.matches;
    const desktopBreakpointQuery = window.matchMedia("(min-width: 48rem) and (orientation: landscape)");
    let mobileLayout = !desktopBreakpointQuery.matches;

    let dpr = 1;
    let rafId = 0;
    const start = performance.now();
    const draw = (now = performance.now()) => {
      const elapsed = (now - start) * 0.001;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, CONFIG.seed);
      gl.uniform1f(uMobile, mobileLayout ? 1.0 : 0.0);
      gl.uniform1f(uMotion, reducedMotion ? 0.0 : elapsed);
      gl.uniform1f(uCloudMotion, reducedMotion ? 0.0 : elapsed);
      gl.uniform1f(uCloudAnimate, reducedMotion ? 0.0 : 1.0);
      gl.uniform1f(uDpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const stopLoop = () => {
      if (rafId === 0) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const loop = (now: number) => {
      rafId = 0;
      if (!alive || reducedMotion || document.hidden) return;
      draw(now);
      rafId = requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (!alive || reducedMotion || document.hidden || rafId !== 0) return;
      rafId = requestAnimationFrame(loop);
    };
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = forceFrozenFrame || ev.matches;
      draw();
      if (reducedMotion) stopLoop();
      else startLoop();
    };
    const onBreakpointChange = (ev: MediaQueryListEvent) => {
      mobileLayout = !ev.matches;
      draw();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        draw();
        startLoop();
      }
    };
    reducedMotionQuery.addEventListener("change", onMotionChange);
    desktopBreakpointQuery.addEventListener("change", onBreakpointChange);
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
      const dprCap = mobileLayout ? CONFIG.mobileMaxDpr : CONFIG.maxDpr;
      dpr = Math.min(window.devicePixelRatio || 1, dprCap);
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

    const textTex = mountTexture(0, "uTextTex", "uHasText", textImg.src);
    const cloudsTex = mountTexture(1, "uCloudsTex", "uHasClouds", cloudsImg.src);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    startLoop();

    return () => {
      alive = false;
      stopLoop();
      ro.disconnect();
      reducedMotionQuery.removeEventListener("change", onMotionChange);
      desktopBreakpointQuery.removeEventListener("change", onBreakpointChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      gl.deleteTexture(textTex);
      gl.deleteTexture(cloudsTex);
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
        <style>{`
          @media (min-width: 48rem) and (orientation: portrait) {
            .portrait-tablet-desktop-header,
            .portrait-tablet-desktop-crystals,
            .portrait-tablet-desktop-strings {
              display: none;
            }

            .portrait-tablet-mobile-header,
            .portrait-tablet-mobile-crystals,
            .portrait-tablet-mobile-strings {
              display: block;
            }

            .portrait-tablet-stage {
              width: 100vw;
              height: 100vh;
            }

            .portrait-tablet-wordmark {
              position: fixed;
              top: 65%;
              left: 50%;
              width: 82vw;
              height: auto;
              min-width: 280px;
              aspect-ratio: 605 / 169;
              transform: translate(-50%, -50%);
            }
          }
        `}</style>
        <canvas
          ref={canvasRef}
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            display: "block",
          }}
        />
        <div className="portrait-tablet-stage pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full md:w-[min(100vw,177.7778vh)] md:h-[min(100vh,56.25vw)]">
          <Crystals />
          <ExcelWordmark />
        </div>
      </main>
      <Navbar />
      <section
        id="home"
        aria-labelledby="home-heading"
        tabIndex={-1}
        className="relative z-10 h-screen"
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
          className="relative z-10 flex min-h-screen items-center justify-center px-6 py-24"
          style={{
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