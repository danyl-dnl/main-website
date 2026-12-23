"use client";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Navbar, { type SectionId } from "../components/navbar";
import TelescopeExplorer, {
  type ExplorerGazePhase,
} from "@/components/home/telescope-explorer";
import VortexRocks, {
  type VortexOriginState,
} from "@/components/home/vortex-rocks";
import { startVolcanicSequenceAudio } from "@/components/home/volcanic-audio";
import { COMPACT_QUERY, getSceneLayout, type SceneLayout } from "./scene-layout";
const ExcelWorldView = lazy(() => import("@/components/home/excel-world-view"));
const Competitions = lazy(() => import("@/components/competitions/competitions"));
const Events = lazy(() => import("@/components/events/events"));
const Schedule = lazy(() => import("@/components/schedule/schedule"));

const CONFIG = {
  exposure: 1.15,
  maxDpr: 1.5,
  mobileMaxDpr: 0.85,
};

const DESKTOP_TIMING = { turn: 3600, erupt: 4000, zoom: 2200 };
const COMPACT_TIMING = { turn: 850, erupt: 1000, zoom: 850 };
const getSequenceTiming = () =>
  window.matchMedia(COMPACT_QUERY).matches ? COMPACT_TIMING : DESKTOP_TIMING;

const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `#version 300 es
precision highp float;

uniform vec2  uRes;
uniform float uExposure;
uniform float uCloudMotion;
uniform float uCloudAnimate;
uniform vec2  uPointer;
uniform vec2  uWorldCenter;
uniform vec2  uVisorUv;
uniform float uFly;
uniform float uSweepT;
uniform vec3 uInteractiveAim;
uniform vec3 uProjectedBeam;
uniform float uFlare;
uniform float uZoom;
uniform float uInsideMix;
uniform float uErupt;

out vec4 outColor;

float sq(float x) { return x * x; }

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

// Ray-traced 3D shaded planet sphere (rgb + solid sphere occlusion in .a)
vec4 render3DPlanet(
  vec2 fragSp,
  vec2 centerOffset,
  float radius,
  vec3 lightDir,
  vec3 cHighlight,
  vec3 cMid,
  vec3 cRim,
  float timeSpin,
  bool hasRing
) {
  vec2 d = (fragSp - centerOffset) / radius;
  float r2 = dot(d, d);
  vec3 outC = vec3(0.0);
  float occ = 0.0;

  // Outer atmospheric scatter halo
  float outerHalo = exp(-max(sqrt(max(r2, 0.0001)) - 1.0, 0.0) * 4.2) * (1.0 - smoothstep(1.0, 2.2, sqrt(max(r2, 0.0001))));
  outC += mix(cMid, cRim, 0.55) * outerHalo * 0.24;

  // 3D inclined planetary ring plane
  float ringAlphaBack = 0.0;
  float ringAlphaFront = 0.0;
  vec3 ringCol = vec3(0.0);
  if (hasRing) {
    float ca = cos(-0.34), sa = sin(-0.34);
    vec2 rotD = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca);
    vec2 rp = vec2(rotD.x, rotD.y / 0.26);
    float rr = length(rp);
    if (rr > 1.30 && rr < 2.25) {
      float band1 = exp(-sq((rr - 1.62) / 0.16));
      float band2 = exp(-sq((rr - 1.98) / 0.09)) * 0.72;
      float gap   = 1.0 - 0.85 * exp(-sq((rr - 1.82) / 0.035));
      float rFade = smoothstep(1.30, 1.38, rr) * (1.0 - smoothstep(2.12, 2.25, rr));
      float dens  = (band1 + band2) * gap * rFade;
      ringCol = mix(cMid, cHighlight, smoothstep(1.4, 2.1, rr));
      if (rp.y < 0.0) ringAlphaFront = dens * 0.82;
      else ringAlphaBack = dens * 0.45;
    }
  }

  if (ringAlphaBack > 0.001 && r2 >= 1.0) {
    outC += ringCol * ringAlphaBack;
  }

  if (r2 < 1.0) {
    float nz = sqrt(max(0.0, 1.0 - r2));
    vec3 N = normalize(vec3(d.x, d.y, nz));
    float lon = atan(N.x, N.z) + timeSpin;
    float lat = asin(clamp(N.y, -1.0, 1.0));

    float bandNoise = fbm(vec2(lon * 1.9, lat * 7.5 + sin(lon * 2.0) * 0.12));
    float detail = fbm3(vec2(lon * 3.8, lat * 12.0));
    vec3 surfCol = mix(cMid * 0.45, cHighlight, smoothstep(0.32, 0.74, bandNoise * 0.72 + detail * 0.28));

    float diff = smoothstep(-0.15, 0.92, dot(N, normalize(lightDir)));
    float fresnel = pow(1.0 - nz, 3.2);
    vec3 planetShaded = surfCol * (0.04 + 0.96 * diff) + cRim * fresnel * (0.35 + 0.65 * diff);
    outC = planetShaded;
    occ = 1.0 - smoothstep(0.94, 1.0, r2);
  }

  if (ringAlphaFront > 0.001) {
    outC = mix(outC, ringCol, ringAlphaFront * 0.88);
  }

  return vec4(outC, occ);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;
  float ct = uCloudMotion;

  // Exact Competitions pink & Events indigo-blue palette
  vec3 compPink    = vec3(0.95, 0.30, 0.80); // #f24dcc
  vec3 compSoft    = vec3(1.00, 0.61, 0.85); // #ff9cd8
  vec3 compWhite   = vec3(1.00, 0.87, 0.95); // #ffdeee
  vec3 eventBlue   = vec3(0.39, 0.40, 0.95); // #6366f1
  vec3 eventPeriw  = vec3(0.51, 0.55, 0.97); // #818cf8

  // Start with pure plain black (#000000) everywhere
  vec3 col = vec3(0.0);

  float sweepT = clamp(uSweepT, 0.0, 1.0);
  float flareAmp = clamp(uFlare, 0.0, 1.0);
  float zoomT = clamp(uZoom, 0.0, 1.0);
  float insideMix = clamp(uInsideMix, 0.0, 1.0);
  vec2 wc = uWorldCenter + uPointer * vec2(0.015, 0.010) * (1.0 - zoomT);
  float flyScale = mix(1.22, 1.0, clamp(uFly, 0.0, 1.0));
  float zoomMag = mix(1.0, 6.8, pow(zoomT, 1.55));
  vec2 zoomedUv = wc + (uv - wc) / zoomMag;

  // Panoramic universe across the left, upper, and top-right sky toward the navbar —
  // carving out ONLY the bottom-right dark corner right behind the kid & robot
  vec2 kidCorner = vec2(clamp(uVisorUv.x + 0.04, 0.68, 0.96), clamp(uVisorUv.y - 0.14, 0.0, 0.44));
  vec2 dKid = (uv - kidCorner) * vec2(aspect, 1.0);
  float kidRadX = aspect > 1.05 ? 0.64 : 0.70;
  float kidRadY = aspect > 1.05 ? 0.50 : 0.40;
  float kidDist = length(vec2(dKid.x / kidRadX, dKid.y / kidRadY));
  float outerMask = smoothstep(0.58, 1.20, kidDist);
  float universeMask = mix(outerMask, 1.0, smoothstep(0.08, 0.75, zoomT));

  // Aspect-corrected ray vector from the child's headlamp glass
  vec2 toFragAsp = (uv - uVisorUv) * vec2(aspect, 1.0);

  /* Headlamp fallback for browsers without the 3D explorer. */
  float beamSpotlight = 0.0;
  if (uProjectedBeam.z < 0.0) {
    // Sweep beam directly in one continuous arc from initial right-world gaze to final left EXCEL world
    vec2 rightDir = normalize(vec2(1.0, 0.30));
    vec2 wcRel = (wc - uVisorUv) * vec2(aspect, 1.0);
    vec2 wcDir = normalize(wcRel);
    float rightAng = atan(rightDir.y, rightDir.x);
    float wcAng = atan(wcDir.y, wcDir.x);
    if (wcAng < rightAng) wcAng += 6.2831853;
    float curAng = mix(rightAng, wcAng, sweepT);
    vec2 aimRel = (uInteractiveAim.xy - uVisorUv) * vec2(aspect, 1.0);
    if (length(aimRel) > 0.015) {
      float aimAng = atan(aimRel.y, aimRel.x);
      float delta = atan(sin(aimAng - curAng), cos(aimAng - curAng));
      curAng += delta * uInteractiveAim.z;
    }
    vec2 dir = vec2(cos(curAng), sin(curAng));
    vec2 ortho = vec2(-dir.y, dir.x);

    float lateralVis = 1.0 - 0.30 * sin(sweepT * 3.14159265);
    float leftLock = smoothstep(0.65, 1.0, sweepT);

    float along = dot(toFragAsp, dir);
    float perp  = dot(toFragAsp, ortho);
    float beamLen = mix(0.44, max(length(wcRel), 0.45), leftLock);
    beamLen = mix(beamLen, max(length(aimRel), 0.12), uInteractiveAim.z);

    if (along > -0.008 && along < beamLen * 1.45) {
      float tBeam = clamp(along / beamLen, 0.0, 1.45);
      // Inner and outer cone half-angles are 15 and 25 degrees.
      float angle = atan(abs(perp), max(along, 0.0001));
      float penumbra = 1.0 - smoothstep(0.2617994, 0.4363323, angle);
      float coneEdge = penumbra * exp(-1.6 * sq(angle / 0.24));
      float originMask = smoothstep(0.0, 0.018, along);
      float farFade = 1.0 - smoothstep(0.78, 1.38, tBeam);
      float softMist = 0.84 + 0.16 * fbm3(vec2(perp * 12.0, along * 2.0 - ct * 0.25));
      // Regularized inverse-square falloff in aspect-corrected screen units.
      float distanceSq = dot(toFragAsp, toFragAsp);
      float depthFalloff = 0.0324 / max(distanceSq, 0.0324);
      float beamVisibility = 1.0;
      float beamLum = coneEdge * originMask * farFade * softMist * depthFalloff * lateralVis * beamVisibility;
      beamSpotlight = coneEdge * originMask * farFade * lateralVis * beamVisibility;

      vec3 beamTint = mix(compWhite, mix(eventPeriw, compPink, 0.30 + 0.45 * sweepT), smoothstep(0.06, 0.78, tBeam));
      col += beamTint * beamLum * mix(0.28, 0.38, uInteractiveAim.z) * (1.0 - smoothstep(0.0, 0.48, zoomT));
    }
  }

  /* ================= 2A. MYSTERIOUS RIGHT-HAND COSMOS (ILLUMINATED INITIALLY BEFORE TURN) ================= */
  float rightVisibility = 1.0 - smoothstep(0.14, 0.56, sweepT);
  if (rightVisibility > 0.001) {
    vec2 rP = (uv - vec2(aspect > 1.05 ? 0.86 : 0.82, 0.66)) * vec2(aspect, 1.0);
    float rNeb = fbm(rP * 2.8 + vec2(ct * 0.032, -ct * 0.024) * uCloudAnimate);
    float rWisp = ridged(rP * 4.0 - vec2(ct * 0.025, ct * 0.018) * uCloudAnimate);

    // Wide right & upper-right illumination cone showing the full scene cleanly ahead of the child
    // A soft sky vignette is independent of the lamp. Avoid angular seams
    // at the visor when the view crosses the atan branch cut.
    vec2 skyFalloff = rP * vec2(1.1, 1.35);
    float skyAmbient = exp(-dot(skyFalloff, skyFalloff) * 3.0);
    float rightSpot = clamp(skyAmbient + beamSpotlight * 0.28, 0.0, 1.0);

    vec3 rCol = mix(eventBlue, compPink, smoothstep(0.24, 0.82, rNeb) * 0.58) * smoothstep(0.18, 0.74, rNeb) * 0.66;
    rCol += mix(eventPeriw, compSoft, rNeb) * pow(max(rWisp, 0.0), 2.1) * 0.32;

    // 1. Complete 3D ringed exoplanet safely inside the right sky (zero edge clipping)
    vec4 rOrb = render3DPlanet(
      rP,
      vec2(0.02, -0.02) + uPointer * vec2(0.012, 0.008),
      0.044,
      vec3(-0.75, -0.25, 0.62),
      eventPeriw,
      eventBlue,
      compPink,
      ct * 0.16 * uCloudAnimate,
      true
    );

    // 2. Rose-pink companion moon hovering upper-right
    vec4 rMoon = render3DPlanet(
      rP,
      vec2(-0.11, 0.14) + uPointer * vec2(0.009, 0.006),
      0.024,
      vec3(0.70, -0.30, 0.65),
      compWhite,
      compPink,
      eventPeriw,
      -ct * 0.24 * uCloudAnimate,
      false
    );

    float rOcc = clamp(rOrb.a + rMoon.a, 0.0, 1.0);
    rCol = rCol * (1.0 - rOcc * 0.88) + (rOrb.rgb + rMoon.rgb) * 0.96;

    // 3. Blazing diagonal comet streaking across the right-hand sky
    float rcCycle = fract(ct * 0.30 * uCloudAnimate + 0.22);
    vec2 rcHead = mix(vec2(0.20, 0.24), vec2(-0.16, -0.04), rcCycle);
    vec2 rcDir = normalize(vec2(-0.36, -0.28));
    vec2 rcRel = rP - rcHead;
    float rcAlong = dot(rcRel, -rcDir);
    float rcPerp = dot(rcRel, vec2(-rcDir.y, rcDir.x));
    float rcFade = sin(rcCycle * 3.14159265);
    if (rcAlong > -0.01 && rcAlong < 0.15) {
      float rct = rcAlong / 0.15;
      float rcm = exp(-sq(rcPerp / mix(0.0034, 0.0004, rct))) * (1.0 - rct) * smoothstep(-0.006, 0.004, rcAlong);
      rCol += mix(compWhite, mix(compSoft, eventPeriw, rct), smoothstep(0.0, 0.5, rct)) * (rcm * 1.15 + exp(-dot(rcRel, rcRel) / 0.000038) * 1.3) * rcFade;
    }

    // 4. Crisp 4-point beacon star + sparkling right-side starfield
    vec2 bRel = rP - vec2(-0.15, 0.02);
    float bCore = exp(-dot(bRel, bRel) / 0.00012);
    float bRays = exp(-abs(bRel.x) * 48.0) * exp(-abs(bRel.y) * 10.0)
                + exp(-abs(bRel.y) * 48.0) * exp(-abs(bRel.x) * 10.0);
    rCol += mix(compWhite, compSoft, 0.35) * (bCore * 1.05 + bRays * 0.42);

    vec2 rStarCell = rP * 24.0;
    vec2 rStarId = floor(rStarCell);
    float rRnd = hash12(rStarId + 3.1);
    if (rRnd > 0.80) {
      vec2 rJit = vec2(hash12(rStarId + 9.2), hash12(rStarId + 21.4)) - 0.5;
      float rD = length(fract(rStarCell) - 0.5 - rJit * 0.5);
      float rTw = 0.65 + 0.35 * sin(ct * (2.0 + rRnd * 3.0) + rRnd * 18.0);
      rCol += mix(compWhite, mix(compSoft, eventPeriw, fract(rRnd * 11.3)), 0.55) * exp(-rD * rD / 0.0024) * rTw * 0.92;
    }

    col += rCol * rightSpot * rightVisibility * 0.95;
  }

  /* ================= 2B. EXCEL UNIVERSE (VEILED IN DARKNESS UNTIL SWEPT BY HEADLAMP) ================= */
  float sweepGate = smoothstep(0.16, 0.36, sweepT);
  float fullOpen = smoothstep(0.30, 1.0, sweepT);
  float leftLight = clamp(fullOpen + beamSpotlight * 0.32 * sweepGate, 0.0, 1.15);

  if (universeMask > 0.001 && leftLight > 0.001) {
    vec2 pW = ((uv - wc) * vec2(aspect, 1.0) * flyScale) / zoomMag;
    float rWorld = length(pW);

    vec2 drift1 = vec2(ct * 0.052, -ct * 0.022) * uCloudAnimate;
    vec2 drift2 = vec2(-ct * 0.034, ct * 0.026) * uCloudAnimate;
    vec2 uP = (zoomedUv - vec2(aspect > 1.05 ? 0.30 : 0.50, 0.50)) * vec2(aspect, 1.0) * flyScale + uPointer * vec2(0.022, 0.014) * (1.0 - zoomT);

    vec2 w1 = vec2(
      fbm3(uP * 2.2 + drift1 + vec2(1.4, 6.2)),
      fbm3(uP * 2.2 + drift2 + vec2(8.1, 2.7))
    ) - 0.5;
    vec2 w2 = vec2(
      fbm(uP * 3.6 + w1 * 1.7 - drift2 + vec2(4.2, 5.1)),
      fbm(uP * 3.6 + w1 * 1.7 + drift1 + vec2(7.3, 1.9))
    ) - 0.5;

    float neb = fbm(uP * 2.6 + w1 * 1.85 + drift1);
    float wisp = ridged(uP * 3.8 + w2 * 1.95 - drift2);
    float fineDust = fbm3(uP * 6.5 + w2 * 1.3);

    // Sweeping full-height cosmic cloud lanes across left & upper sky
    float bandDiag = exp(-sq((uP.y - uP.x * 0.52 + (w1.y) * 0.25) / 0.34));
    float topCanopy = exp(-sq((uP.y - 0.34) / 0.28));
    float lowLeftArm = exp(-sq((uP.y + 0.30) / 0.28)) * (1.0 - smoothstep(-0.55, 0.25, uP.x));
    float cosmicDensity = clamp(bandDiag * 0.85 + topCanopy * 0.62 + lowLeftArm * 0.72 + 0.16, 0.0, 1.2);
    float centerCalm = 0.42 + 0.58 * smoothstep(0.10, 0.34, rWorld);

    float hueShift = clamp(0.48 + uP.x * 0.72 + (neb - 0.5) * 0.85, 0.0, 1.0);
    vec3 nebulaCol = mix(compPink, eventBlue, hueShift);
    vec3 highlightCol = mix(compSoft, eventPeriw, clamp(wisp * 0.6 + hueShift * 0.5, 0.0, 1.0));

    vec3 uniCol = nebulaCol * smoothstep(0.28, 0.76, neb) * cosmicDensity * centerCalm * 0.56;
    uniCol += highlightCol * pow(max(wisp, 0.0), 2.4) * cosmicDensity * 0.28;
    uniCol += mix(compWhite, eventPeriw, 0.5) * smoothstep(0.55, 0.88, fineDust) * bandDiag * 0.16;

    // Crisp deep-space starfield
    vec2 starCell = uP * 26.0;
    vec2 starId = floor(starCell);
    vec2 starF = fract(starCell) - 0.5;
    float starRnd = hash12(starId);
    if (starRnd > 0.86) {
      vec2 starJit = vec2(hash12(starId + 11.3), hash12(starId + 27.9)) - 0.5;
      float starD = length(starF - starJit * 0.58);
      float tw = 0.65 + 0.35 * sin(ct * (1.8 + starRnd * 3.0) + starRnd * 24.0);
      vec3 starTint = mix(compWhite, mix(compSoft, eventPeriw, fract(starRnd * 17.3)), 0.55);
      uniCol += starTint * exp(-starD * starD / 0.0022) * tw * 0.88;
    }

    // Swirling volcanic vortex core at wc erupting rocks & magma noise before zooming in
    vec2 tiltP = pW;
    float tiltAngle = 0.34 + uPointer.y * 0.08;
    vec2 galPlane = vec2(
      tiltP.x * cos(-tiltAngle) - tiltP.y * sin(-tiltAngle),
      (tiltP.x * sin(-tiltAngle) + tiltP.y * cos(-tiltAngle)) * 2.05
    );
    float galR = length(galPlane);
    float galAng = atan(galPlane.y, galPlane.x);
    float eruptBoost = 1.0 + clamp(uErupt, 0.0, 1.0) * 1.45;
    float spinRate = mix(0.95, 2.8, clamp(uErupt + zoomT * 0.5, 0.0, 1.0));
    float swirlAngle = galAng + 4.4 * log(max(galR, 0.04)) - ct * spinRate * uCloudAnimate;
    float arms = 0.5 + 0.5 * cos(swirlAngle * 2.0);
    float fineArms = ridged(vec2(galR * 6.5 - ct * (0.85 + clamp(uErupt, 0.0, 1.0) * 1.1) * uCloudAnimate, sin(swirlAngle) * 2.0));
    float ringRipples = pow(0.5 + 0.5 * cos(galR * 44.0 - ct * 7.5 * uCloudAnimate), 3.0) * exp(-galR * 4.6);
    float galFalloff = exp(-galR * galR / 0.13) * (0.28 + 0.72 * arms);
    uniCol += mix(compPink, eventBlue, clamp(0.45 + pW.x * 1.1, 0.0, 1.0)) * (galFalloff * 0.48 + fineArms * exp(-galR * 3.8) * 0.24 + ringRipples * 0.32) * eruptBoost;

    // Turbulent volcanic magma tendrils & ash grain noise along swirling throat (hollow tunnel eye on zoom)
    float throatEye = mix(0.28 + 0.72 * smoothstep(0.008, 0.042, galR), smoothstep(0.016, 0.105, galR), smoothstep(0.08, 0.72, zoomT));
    float ventTurb = ridged(galPlane * 7.5 + vec2(ct * 1.4, -ct * 1.1) * uCloudAnimate);
    float ventNoise = fbm3(galPlane * 12.0 - vec2(ct * 2.2, ct * 1.6) * uCloudAnimate);
    float calderaGlow = exp(-galR * galR / (0.022 + clamp(uErupt, 0.0, 1.0) * 0.028)) * (0.45 + 0.55 * arms) * throatEye;
    uniCol += mix(compPink, mix(eventPeriw, compWhite, 0.45), pow(ventTurb, 2.2)) * calderaGlow * (0.48 + 0.72 * ventNoise) * eruptBoost;
    float noiseStrength = mix(0.01, 0.13, clamp(uErupt + zoomT * 0.65, 0.0, 1.0)) * (1.0 - smoothstep(0.75, 1.0, zoomT));
    uniCol += mix(compSoft, eventPeriw, ventNoise) * (hash12(frag + floor(ct * 28.0)) - 0.5) * noiseStrength * exp(-galR * 1.9);

    // Distant second Spiral Galaxy in the upper-left deep universe
    vec2 g2Origin = vec2(aspect > 1.05 ? -0.42 : -0.32, 0.29) + uPointer * vec2(0.010, 0.007);
    vec2 g2Diff = uP - g2Origin;
    float g2A = -0.45;
    vec2 g2Plane = vec2(
      g2Diff.x * cos(g2A) - g2Diff.y * sin(g2A),
      (g2Diff.x * sin(g2A) + g2Diff.y * cos(g2A)) * 1.85
    );
    float g2R = length(g2Plane);
    float g2Swirl = atan(g2Plane.y, g2Plane.x) - 3.8 * log(max(g2R, 0.03)) + ct * 0.18 * uCloudAnimate;
    float g2Arms = 0.4 + 0.6 * cos(g2Swirl * 2.0);
    uniCol += mix(eventPeriw, compSoft, exp(-g2R * 5.0)) * exp(-g2R * g2R / 0.035) * g2Arms * 0.68;

    // Subtle 3D orbital portal glow
    float rimD = (rWorld - 0.36) / 0.055;
    float portalGlow = exp(-rimD * rimD) * (0.35 + 0.65 * wisp);
    uniCol += mix(compSoft, eventPeriw, 0.5 + 0.5 * sin(galAng + ct * 0.35)) * portalGlow * 0.18;

    // Two ray-shaded 3D planets already in place
    vec4 p1 = render3DPlanet(
      uP,
      vec2(aspect > 1.05 ? -0.40 : -0.34, aspect > 1.05 ? -0.20 : 0.28) + uPointer * vec2(0.022, 0.014),
      0.115,
      vec3(0.75, 0.30, 0.65),
      compWhite,
      compPink,
      eventPeriw,
      ct * 0.18 * uCloudAnimate,
      true
    );
    vec4 p2 = render3DPlanet(
      uP,
      vec2(aspect > 1.05 ? 0.30 : 0.36, 0.38) + uPointer * vec2(0.016, 0.010),
      0.068,
      vec3(-0.72, 0.42, 0.60),
      compSoft,
      eventBlue,
      compPink,
      -ct * 0.22 * uCloudAnimate,
      false
    );

    // Glowing Quantum Rift Ring + Pulsar Star below ringed planet
    vec2 riftOrigin = vec2(aspect > 1.05 ? -0.22 : -0.16, aspect > 1.05 ? -0.37 : -0.34) + uPointer * vec2(0.012, 0.008);
    vec2 riftDiff = uP - riftOrigin;
    float riftRot = -0.38 + sin(ct * 0.22) * 0.06 * uCloudAnimate;
    vec2 riftPlane = vec2(
      riftDiff.x * cos(riftRot) - riftDiff.y * sin(riftRot),
      (riftDiff.x * sin(riftRot) + riftDiff.y * cos(riftRot)) * 2.2
    );
    float riftR = length(riftPlane);
    float riftAng = atan(riftPlane.y, riftPlane.x);
    float riftRing = exp(-sq((riftR - 0.056) / 0.0055)) * (0.55 + 0.45 * sin(riftAng * 2.0 - ct * 1.8 * uCloudAnimate));
    float riftInner = exp(-sq((riftR - 0.032) / 0.004)) * 0.65;
    float pulsarCore = exp(-dot(riftDiff, riftDiff) / 0.00018);
    float pulsarRays = exp(-abs(riftDiff.x) * 42.0) * exp(-abs(riftDiff.y) * 9.0)
                     + exp(-abs(riftDiff.y) * 42.0) * exp(-abs(riftDiff.x) * 9.0);
    uniCol += mix(compSoft, eventPeriw, 0.5 + 0.5 * sin(riftAng + ct * 0.8)) * (riftRing * 0.92 + riftInner * 0.55);
    uniCol += compWhite * (pulsarCore * 0.95 + pulsarRays * 0.28);

    // Blazing diagonal meteors
    float mCycle = fract(ct * 0.24 * uCloudAnimate + 0.18);
    vec2 mStart = vec2(aspect > 1.05 ? -0.10 : 0.02, 0.44);
    vec2 mEnd   = vec2(aspect > 1.05 ? -0.36 : -0.26, 0.14);
    vec2 mHead  = mix(mStart, mEnd, mCycle);
    vec2 mDir   = normalize(mEnd - mStart);
    vec2 mOrtho = vec2(-mDir.y, mDir.x);
    vec2 mRel   = uP - mHead;
    float mAlong = dot(mRel, -mDir);
    float mPerp  = dot(mRel, mOrtho);
    float mFade  = sin(mCycle * 3.14159265);
    float mTailLen = 0.16;
    if (mAlong > -0.015 && mAlong < mTailLen) {
      float tailT = clamp(mAlong / mTailLen, 0.0, 1.0);
      float tailW = mix(0.0038, 0.0005, tailT);
      float tailMask = exp(-sq(mPerp / tailW)) * (1.0 - tailT) * smoothstep(-0.008, 0.004, mAlong);
      float headGlow = exp(-dot(mRel, mRel) / 0.000045);
      vec3 meteorCol = mix(compWhite, mix(compSoft, eventPeriw, tailT), smoothstep(0.0, 0.45, tailT));
      uniCol += meteorCol * (tailMask * 1.15 + headGlow * 1.35) * mFade;
    }

    float m2Cycle = fract(ct * 0.21 * uCloudAnimate + 0.64);
    vec2 m2Start = vec2(aspect > 1.05 ? 0.52 : 0.42, 0.46);
    vec2 m2End   = vec2(aspect > 1.05 ? 0.14 : 0.04, 0.12);
    vec2 m2Head  = mix(m2Start, m2End, m2Cycle);
    vec2 m2Dir   = normalize(m2End - m2Start);
    vec2 m2Ortho = vec2(-m2Dir.y, m2Dir.x);
    vec2 m2Rel   = uP - m2Head;
    float m2Along = dot(m2Rel, -m2Dir);
    float m2Perp  = dot(m2Rel, m2Ortho);
    float m2Fade  = sin(m2Cycle * 3.14159265);
    float m2TailLen = 0.14;
    if (m2Along > -0.015 && m2Along < m2TailLen) {
      float tail2T = clamp(m2Along / m2TailLen, 0.0, 1.0);
      float tail2W = mix(0.0034, 0.0004, tail2T);
      float tail2Mask = exp(-sq(m2Perp / tail2W)) * (1.0 - tail2T) * smoothstep(-0.008, 0.004, m2Along);
      float head2Glow = exp(-dot(m2Rel, m2Rel) / 0.00004);
      vec3 meteor2Col = mix(compWhite, mix(eventPeriw, compSoft, tail2T), smoothstep(0.0, 0.45, tail2T));
      uniCol += meteor2Col * (tail2Mask * 1.1 + head2Glow * 1.25) * m2Fade;
    }

    float totalOcc = clamp(p1.a + p2.a, 0.0, 1.0);
    uniCol = uniCol * (1.0 - totalOcc * 0.88) + (p1.rgb + p2.rgb) * 0.94;
    col += uniCol * universeMask * leftLight;
  }

  /* ================= 3. LIVING SWIRLS BACKGROUND INSIDE EXCEL WORLD ================= */
  if (insideMix > 0.001) {
    vec2 bgP = (uv - vec2(0.5, 0.52)) * vec2(aspect, 1.0) + uPointer * vec2(0.018, 0.012);
    float bgR = length(bgP);
    float bgAng = atan(bgP.y, bgP.x);
    float bgSwirlAng = bgAng + 3.1 * log(max(bgR, 0.05)) - ct * 0.48 * uCloudAnimate;
    float bgArms = 0.5 + 0.5 * cos(bgSwirlAng * 2.0);
    float bgFine = ridged(vec2(bgR * 4.2 - ct * 0.42 * uCloudAnimate, sin(bgSwirlAng) * 1.8));
    float bgNeb = fbm(bgP * 1.9 + vec2(ct * 0.04, -ct * 0.03) * uCloudAnimate);
    float bgRipples = sq(0.5 + 0.5 * cos(bgR * 18.0 - ct * 1.4 * uCloudAnimate)) * exp(-bgR * 1.45);
    vec3 swirlHue = mix(compPink, eventBlue, clamp(0.5 + 0.45 * sin(bgAng * 0.5 + bgR * 1.5 - ct * 0.22), 0.0, 1.0));
    vec3 insideSwirls = swirlHue * (0.16 + 0.52 * bgArms * exp(-bgR * 0.88) + 0.22 * bgFine * exp(-bgR * 0.72) + bgRipples * 0.24);
    insideSwirls += mix(compSoft, eventPeriw, bgNeb) * smoothstep(0.28, 0.82, bgNeb) * 0.22;
    insideSwirls *= 0.50;
    col = mix(col, insideSwirls, insideMix);
  }

  col = vec3(1.0) - exp(-col * uExposure);
  col += (hash12(frag) - 0.5) / 255.0;
  col = max(col, vec3(0.0));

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
  const mainRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const isHomeActiveRef = useRef(true);
  const resumeLoopRef = useRef<(() => void) | null>(null);
  const [layout, setLayout] = useState<SceneLayout>("desktop");
  const [activeSection, setActiveSection] = useState<SectionId>("home");
  const [worldState, setWorldState] = useState<
    "look-right" | "turning" | "erupting" | "zooming" | "inside"
  >("look-right");

  const sequenceRef = useRef<{
    phase: "look-right" | "turning" | "erupting" | "zooming" | "inside";
    startAt: number;
  }>({
    phase: "look-right",
    startAt: 0,
  });
  const cachedRestRef = useRef<{ x: number; y: number }>({ x: 0.32, y: 0.56 });
  const audioStopRef = useRef<(() => void) | null>(null);
  const turnProgressRef = useRef(0);
  const explorerAimRef = useRef({ x: 0, y: 0, strength: 0 });
  const projectedBeamRef = useRef({ x: 1, y: 0.3, visibility: 0, active: false });
  const vortexOriginRef = useRef<VortexOriginState>({
    nx: 0.32,
    ny: 0.44,
    spawning: false,
    opacity: 0,
  });

  const navigateTo = (section: SectionId) => {
    if (section === "home") {
      sequenceRef.current = { phase: "look-right", startAt: performance.now() };
      setWorldState("look-right");
    }
    setActiveSection(section);
    window.history.replaceState(null, "", `#${section}`);
  };

  const replayDiscovery = () => {
    sequenceRef.current = { phase: "look-right", startAt: performance.now() };
    setWorldState("look-right");
  };

  const enterExcel = () => {
    setWorldState(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "inside" : "turning");
  };

  // Continuous volcanic rumble & zoom audio starting as illuminated swirl erupts rocks
  useEffect(() => {
    if (activeSection !== "home") {
      audioStopRef.current?.();
      audioStopRef.current = null;
      return;
    }
    if (worldState !== "erupting") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    audioStopRef.current?.();
    const seqStart = performance.now();
    audioStopRef.current = startVolcanicSequenceAudio(
      () => performance.now() - seqStart,
      6200,
    );
  }, [activeSection, worldState]);

  useEffect(() => {
    return () => {
      audioStopRef.current?.();
      audioStopRef.current = null;
    };
  }, []);

  // Sequence: Look right -> Turn left & sweep beam -> Erupt rocks from illuminated swirl (4s) -> Zoom inside -> Sections
  useEffect(() => {
    if (activeSection !== "home") return;

    if (worldState !== "look-right" && worldState !== "inside" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sequenceRef.current = { phase: "inside", startAt: performance.now() };
      const tId = window.setTimeout(() => setWorldState("inside"), 0);
      return () => window.clearTimeout(tId);
    }

    sequenceRef.current = { phase: worldState, startAt: performance.now() };

    if (worldState === "look-right") {
      return;
    }
    if (worldState === "turning") {
      const id = window.setTimeout(() => setWorldState("erupting"), getSequenceTiming().turn);
      return () => window.clearTimeout(id);
    }
    if (worldState === "erupting") {
      const id = window.setTimeout(() => setWorldState("zooming"), getSequenceTiming().erupt);
      return () => window.clearTimeout(id);
    }
    if (worldState === "zooming") {
      const id = window.setTimeout(() => setWorldState("inside"), getSequenceTiming().zoom);
      return () => window.clearTimeout(id);
    }
  }, [activeSection, worldState]);

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "") as SectionId;
      if (
        hash === "home" ||
        hash === "competitions" ||
        hash === "events" ||
        hash === "schedule"
      ) {
        setActiveSection(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  useEffect(() => {
    isHomeActiveRef.current = activeSection === "home" && worldState !== "inside";
    if (isHomeActiveRef.current) {
      resumeLoopRef.current?.();
    }
  }, [activeSection, worldState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: window.matchMedia(COMPACT_QUERY).matches ? "low-power" : "high-performance",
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
    const uCloudMotion = gl.getUniformLocation(prog, "uCloudMotion");
    const uCloudAnimate = gl.getUniformLocation(prog, "uCloudAnimate");
    const uPointer = gl.getUniformLocation(prog, "uPointer");
    const uWorldCenter = gl.getUniformLocation(prog, "uWorldCenter");
    const uVisorUv = gl.getUniformLocation(prog, "uVisorUv");
    const uFly = gl.getUniformLocation(prog, "uFly");
    const uSweepT = gl.getUniformLocation(prog, "uSweepT");
    const uInteractiveAim = gl.getUniformLocation(prog, "uInteractiveAim");
    const uProjectedBeam = gl.getUniformLocation(prog, "uProjectedBeam");
    const uFlare = gl.getUniformLocation(prog, "uFlare");
    const uZoom = gl.getUniformLocation(prog, "uZoom");
    const uInsideMix = gl.getUniformLocation(prog, "uInsideMix");
    const uErupt = gl.getUniformLocation(prog, "uErupt");
    const uExposure = gl.getUniformLocation(prog, "uExposure");
    gl.uniform1f(uExposure, CONFIG.exposure);
    gl.uniform2f(uPointer, 0, 0);
    gl.uniform2f(uWorldCenter, 0.32, 0.56);
    gl.uniform2f(uVisorUv, 0.88, 0.46);
    gl.uniform1f(uFly, 1);
    gl.uniform1f(uSweepT, 0);
    gl.uniform1f(uFlare, 0);
    gl.uniform1f(uZoom, 0);
    gl.uniform1f(uInsideMix, 0);
    gl.uniform1f(uErupt, 0);

    let alive = true;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forceFrozenFrame = new URLSearchParams(window.location.search).get("freeze") === "1";
    let reducedMotion = forceFrozenFrame || reducedMotionQuery.matches;
    let sceneLayout = getSceneLayout(window.innerWidth, document.documentElement.clientHeight);
    let compactScene = window.matchMedia(COMPACT_QUERY).matches;
    setLayout(sceneLayout);

    let dpr = 1;
    let rafId = 0;
    let lastSmallFrame = 0;
    const targetPointer = { x: 0, y: 0, active: false };
    const smoothPointer = { x: 0, y: 0 };
    const start = performance.now();
    let lastDraw = start;
    const draw = (now = performance.now()) => {
      const dt = Math.max(0, Math.min(0.1, (now - lastDraw) / 1000));
      lastDraw = now;
      const pointerEase = 1 - Math.exp(-4.03 * dt);
      const elapsed = (now - start) * 0.001;

      if (!reducedMotion) {
        const driftX = Math.sin(elapsed * 0.32) * 0.18;
        const driftY = Math.cos(elapsed * 0.24) * 0.11;
        const tx = targetPointer.active ? targetPointer.x : driftX;
        const ty = targetPointer.active ? targetPointer.y : driftY;
        smoothPointer.x += (tx - smoothPointer.x) * pointerEase;
        smoothPointer.y += (ty - smoothPointer.y) * pointerEase;
      } else {
        smoothPointer.x = 0;
        smoothPointer.y = 0;
      }

      const mainEl = mainRef.current;
      if (mainEl) {
        mainEl.style.setProperty("--px", smoothPointer.x.toFixed(4));
        mainEl.style.setProperty("--py", smoothPointer.y.toFixed(4));
      }
      const stageEl = stageRef.current;
      if (stageEl) {
        stageEl.style.setProperty("--px", smoothPointer.x.toFixed(4));
        stageEl.style.setProperty("--py", smoothPointer.y.toFixed(4));
      }

      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);

      const seq = sequenceRef.current;
      if (seq.startAt === 0) seq.startAt = now;

      let restCx = vw >= 1024 ? 0.32 : 0.50;
      let restCy = vw >= 1024 ? 0.56 : 0.68;
      if (stageEl) {
        const sr = stageEl.getBoundingClientRect();
        if (sr.width > 10 && sr.height > 10) {
          const lx = vw >= 1024 ? 0.32 : 0.50;
          const ty = vw >= 1024 ? 0.44 : vw >= 768 ? 0.32 : 0.31;
          restCx = (sr.left + sr.width * lx) / vw;
          restCy = 1 - (sr.top + sr.height * ty) / vh;
        }
      }
      cachedRestRef.current = { x: restCx, y: restCy };

      const quintic = (t: number) =>
        t * t * t * (t * (t * 6 - 15) + 10);

      let sweepT = 0;
      let flareVal = 0;
      let zoomT = 0;
      let insideMix = 0;
      let eruptVal = 0;
      let rocksSpawning = false;
      let rocksOpacity = 0;

      if (seq.phase === "look-right") {
        sweepT = 0;
      } else if (seq.phase === "turning") {
        const t = Math.min(1, Math.max(0, (now - seq.startAt) / (compactScene ? COMPACT_TIMING.turn : DESKTOP_TIMING.turn)));
        // Slow unhurried sine ease matching 3600ms .kid-turn-* animation
        sweepT = 0.5 - 0.5 * Math.cos(Math.PI * t);
        flareVal = Math.pow(Math.sin(t * Math.PI), 4.0) * 0.72;
        eruptVal = sweepT > 0.72 ? ((sweepT - 0.72) / 0.28) * 0.35 : 0;
      } else if (seq.phase === "erupting") {
        sweepT = 1;
        const eT = Math.min(1, Math.max(0, (now - seq.startAt) / (compactScene ? COMPACT_TIMING.erupt : DESKTOP_TIMING.erupt)));
        eruptVal = 0.45 + 0.22 * Math.sin(elapsed * 2.8) + 0.28 * eT;
        rocksSpawning = true;
        rocksOpacity = 1;
      } else if (seq.phase === "zooming") {
        sweepT = 1;
        const t = Math.min(1, Math.max(0, (now - seq.startAt) / (compactScene ? COMPACT_TIMING.zoom : DESKTOP_TIMING.zoom)));
        zoomT = quintic(t);
        insideMix = t > 0.56 ? quintic((t - 0.56) / 0.44) : 0;
        eruptVal = 0.68 * (1 - 0.65 * t);
        rocksSpawning = false;
        rocksOpacity = Math.max(0, 1 - quintic(Math.min(1, t / 0.45)));
      } else {
        sweepT = 1;
        zoomT = 1;
        insideMix = 1;
        eruptVal = 0;
      }

      // Sweep illumination arc smoothly across the sky in sync with 3D turnaround
      const aim = explorerAimRef.current;
      const aimEnabled = seq.phase === "look-right" && !reducedMotion;
      const aimTarget = aimEnabled && targetPointer.active ? 1 : 0;
      aim.strength += (aimTarget - aim.strength) * (1 - Math.exp(-4.68 * dt));
      aim.x = smoothPointer.x;
      aim.y = smoothPointer.y;
      // Turn toward the cursor while keeping the authored entrance sweep intact.
      const leftGaze = Math.max(0, Math.min(1, (0.78 - aim.x) / 1.25));
      const easedGaze = leftGaze * leftGaze * (3 - 2 * leftGaze);
      turnProgressRef.current = seq.phase === "look-right" ? easedGaze * aim.strength : sweepT;
      const worldCx = cachedRestRef.current.x;
      const worldCy = cachedRestRef.current.y;
      const ptrMul = 1 - zoomT;

      vortexOriginRef.current.nx =
        worldCx + smoothPointer.x * 0.015 * ptrMul;
      vortexOriginRef.current.ny =
        1 - (worldCy + smoothPointer.y * 0.01 * ptrMul);
      vortexOriginRef.current.spawning = rocksSpawning;
      vortexOriginRef.current.opacity = rocksOpacity;

      let visorX = 0.88;
      let visorY = 0.42;
      const visorEl = mainEl?.querySelector<HTMLElement>("[data-visor-anchor='true'][data-active='true']");
      if (visorEl) {
        const vr = visorEl.getBoundingClientRect();
        if (vr.top !== 0 || vr.left !== 0) {
          visorX = vr.left / vw;
          visorY = 1 - vr.top / vh;
        }
      }

      let flyVal = 1.0;
      let exposureVal = CONFIG.exposure;
      if (!reducedMotion) {
        const flyT = Math.min(1, Math.max(0, elapsed / 2.2));
        flyVal = 1 - Math.pow(1 - flyT, 3.2);
        const surge = Math.sin(Math.min(1, flyT) * Math.PI) * 0.16 * (1 - flyT * 0.4);
        exposureVal = CONFIG.exposure * (0.55 + 0.45 * flyVal + surge);
      }

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uCloudMotion, reducedMotion ? 0.0 : elapsed);
      gl.uniform1f(uCloudAnimate, reducedMotion ? 0.0 : 1.0);
      gl.uniform2f(uPointer, smoothPointer.x, smoothPointer.y);
      gl.uniform2f(uWorldCenter, worldCx, worldCy);
      gl.uniform2f(uVisorUv, visorX, visorY);
      gl.uniform1f(uFly, flyVal);
      gl.uniform1f(uSweepT, aimEnabled ? turnProgressRef.current : sweepT);
      gl.uniform3f(uInteractiveAim, (smoothPointer.x + 1) / 2, (1 - smoothPointer.y) / 2, aim.strength);
      const projected = projectedBeamRef.current;
      gl.uniform3f(uProjectedBeam, projected.x, projected.y, projected.active ? projected.visibility : -1);
      gl.uniform1f(uFlare, flareVal);
      gl.uniform1f(uZoom, zoomT);
      gl.uniform1f(uInsideMix, insideMix);
      gl.uniform1f(uErupt, eruptVal);
      gl.uniform1f(uExposure, exposureVal);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const stopLoop = () => {
      if (rafId === 0) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const loop = (now: number) => {
      rafId = 0;
      if (!alive || reducedMotion || document.hidden || !isHomeActiveRef.current) return;
      if ((compactScene || sceneLayout === "tablet" || sceneLayout === "mobile") &&
        now - lastSmallFrame < 1000 / (compactScene ? 24 : 30)) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastSmallFrame = now;
      draw(now);
      rafId = requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (!alive || reducedMotion || document.hidden || !isHomeActiveRef.current || rafId !== 0) return;
      rafId = requestAnimationFrame(loop);
    };
    resumeLoopRef.current = () => {
      draw();
      startLoop();
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      targetPointer.x = Math.max(-1, Math.min(1, (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2));
      targetPointer.y = Math.max(-1, Math.min(1, (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2));
      targetPointer.active = true;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch" ||
        (event.target instanceof Element && event.target.closest("button, a, input, nav, [role='slider']"))) return;
      targetPointer.x = Math.max(-1, Math.min(1, (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2));
      targetPointer.y = Math.max(-1, Math.min(1, (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2));
      targetPointer.active = true;
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      targetPointer.active = false;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = forceFrozenFrame || ev.matches;
      draw();
      if (reducedMotion) stopLoop();
      else startLoop();
    };
    const onResize = () => {
      compactScene = window.matchMedia(COMPACT_QUERY).matches;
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

    const resize = () => {
      const dprCap = compactScene ? CONFIG.mobileMaxDpr
        : sceneLayout === "tablet" || sceneLayout === "mobile" ? 1.25 : CONFIG.maxDpr;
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
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resumeLoopRef.current = null;
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    };
  }, []);

  const explorerPhase: ExplorerGazePhase =
    worldState === "look-right"
      ? "look-right"
      : worldState === "turning"
        ? "turning"
        : "discovered";

  return (
    <>
      <main
        ref={mainRef}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          background: "radial-gradient(ellipse at 65% 25%, #302043, #0b0815 65%, #05030a)",
          overflow: "hidden",
        }}
      >
        <div
          className="scene-canvas-wrap"
          style={{ position: "absolute", inset: 0, zIndex: 1 }}
        >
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
          <VortexRocks
            active={
              activeSection === "home" &&
              (worldState === "erupting" || worldState === "zooming")
            }
            originRef={vortexOriginRef}
          />
        </div>

        {worldState !== "inside" && (
          <TelescopeExplorer
            active={activeSection === "home"}
            phase={explorerPhase}
            turnRef={turnProgressRef}
            aimRef={explorerAimRef}
            beamRef={projectedBeamRef}
            entering={worldState === "zooming"}
          />
        )}
        {activeSection === "home" && worldState !== "inside" && (
          <div
            ref={stageRef}
            className={`scene-stage pointer-events-none fixed transition-opacity duration-1000 ease-out ${
              worldState === "zooming" ? "opacity-0" : "opacity-100"
            }`}
            data-layout={layout}
            style={{ zIndex: 10 }}
          >
            {/* Non-interactive anchor aligned to the swirling vortex center */}
            <div
              data-vortex-anchor="true"
              aria-hidden="true"
              className="scene-wordmark pointer-events-none"
            />
          </div>
        )}
      </main>

      <Suspense fallback={
        <div role="status" className="fixed inset-0 z-20 flex items-center justify-center bg-[#0d0714] text-[#ffdeee]">
          Loading EXCEL…
        </div>
      }>
        {activeSection === "home" && worldState === "inside" && (
          <ExcelWorldView onExit={replayDiscovery} onNavigate={navigateTo} />
        )}
        {activeSection === "competitions" && <Competitions />}
        {activeSection === "events" && <Events />}
        {activeSection === "schedule" && <Schedule />}
      </Suspense>

      {activeSection === "home" && worldState === "look-right" && (
        <>
        <div className="compact-landing">
          <p className="compact-landing-kicker">Inspire · Innovate · Engineer</p>
          <h1>EXCEL <span>Tech Fest</span></h1>
          <p className="compact-landing-description">Explore the world of EXCEL.</p>
          <button type="button" onClick={enterExcel} className="compact-landing-enter">
            Enter EXCEL <span aria-hidden="true">→</span>
          </button>
          <p className="compact-landing-hint">Tap the sky to aim the explorer</p>
        </div>
        <div className="desktop-entry fixed bottom-8 left-8 z-20 flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={enterExcel}
            className="rounded-full border border-[#f24dcc]/50 bg-[#160c20]/90 px-5 py-3 text-sm text-[#ffdeee] backdrop-blur-md transition hover:bg-[#392043] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f24dcc]"
          >
            Enter EXCEL <span aria-hidden="true">→</span>
          </button>
          <span className="text-xs text-white/65">Move to aim · drag the explorer to rotate</span>
        </div>
        </>
      )}
      <Navbar
        layout={layout}
        activeSection={activeSection}
        onNavigate={navigateTo}
      />

      {activeSection === "home" && worldState !== "inside" && (
        <section
          id="home"
          aria-labelledby="home-heading"
          tabIndex={-1}
          className="pointer-events-none relative z-10"
          style={{ height: "100svh" }}
        >
          <h1 id="home-heading" className="desktop-home-heading sr-only">
            EXCEL Tech Fest
          </h1>
        </section>
      )}
    </>
  );
}
