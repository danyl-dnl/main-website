"use client";
import { useEffect, useRef, useState } from "react";
import Navbar, { type SectionId } from "../components/navbar";
import TelescopeExplorer from "@/components/home/telescope-explorer";
import ExcelWorldView from "@/components/home/excel-world-view";
import VortexRocks, {
  type VortexOriginState,
} from "@/components/home/vortex-rocks";
import { playVolcanicEruptionSound } from "@/components/home/volcanic-audio";
import { getSceneLayout, type SceneLayout } from "./scene-layout";
import Competitions from "@/components/competitions/competitions";
import Events from "@/components/events/events";
import Schedule from "@/components/schedule/schedule";


const CONFIG = {
  exposure: 1.15,
  maxDpr: 1.5,
  mobileMaxDpr: 1.25,
};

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
uniform float uCenterT;
uniform float uZoom;
uniform float uErupt;
uniform vec3  uPulse;

out vec4 outColor;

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
      float band1 = exp(-pow((rr - 1.62) / 0.16, 2.0));
      float band2 = exp(-pow((rr - 1.98) / 0.09, 2.0)) * 0.72;
      float gap   = 1.0 - 0.85 * exp(-pow((rr - 1.82) / 0.035, 2.0));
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
    occ = smoothstep(1.0, 0.94, r2);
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

  float centerT = clamp(uCenterT, 0.0, 1.0);
  float zoomT = clamp(uZoom, 0.0, 1.0);
  vec2 wc = uWorldCenter + uPointer * vec2(0.015, 0.010) * (1.0 - centerT);
  float flyScale = mix(1.22, 1.0, clamp(uFly, 0.0, 1.0));
  float zoomMag = mix(1.0, 7.2, pow(zoomT, 1.65));
  vec2 zoomedUv = wc + (uv - wc) / zoomMag;
  vec2 pW = ((uv - wc) * vec2(aspect, 1.0) * flyScale) / zoomMag;
  float rWorld = length(pW);

  // Panoramic universe across the left, upper, and top-right sky toward the navbar —
  // carving out ONLY the bottom-right dark corner right behind the kid & rock
  vec2 kidCorner = vec2(clamp(uVisorUv.x + 0.04, 0.68, 0.96), clamp(uVisorUv.y - 0.14, 0.0, 0.44));
  vec2 dKid = (uv - kidCorner) * vec2(aspect, 1.0);
  float kidRadX = aspect > 1.05 ? 0.66 : 0.72;
  float kidRadY = aspect > 1.05 ? 0.54 : 0.42;
  float kidDist = length(vec2(dKid.x / kidRadX, dKid.y / kidRadY));
  float outerMask = smoothstep(0.62, 1.24, kidDist);
  float universeMask = mix(outerMask, 1.0, smoothstep(0.08, 0.85, max(centerT, zoomT)));

  /* ================= 1. PROJECTION RAYS FROM KID'S SPECS -> VORTEX ================= */
  {
    vec2 axis = wc - uVisorUv;
    vec2 axisAsp = axis * vec2(aspect, 1.0);
    float beamLen = max(length(axisAsp), 0.001);
    vec2 dir = axisAsp / beamLen;
    vec2 ortho = vec2(-dir.y, dir.x);

    vec2 toFrag = (uv - uVisorUv) * vec2(aspect, 1.0);
    float along = dot(toFrag, dir);
    float perp  = dot(toFrag, ortho);

    if (along > -0.015 && along < beamLen * 1.38) {
      float tBeam = clamp(along / beamLen, 0.0, 1.38);
      // Narrow bright apex right at his specs fanning directly onto the portal
      float halfW = mix(0.010, 0.34, clamp(tBeam, 0.0, 1.20));
      float coneEdge = exp(-pow(perp / max(halfW, 0.001), 2.0));
      float originMask = smoothstep(-0.008, 0.032, along);
      float farFade = 1.0 - smoothstep(0.86, 1.34, tBeam);

      float fanCoord = perp / max(along + 0.04, 0.04);
      float raysFine = 0.82 + 0.18 * sin(fanCoord * 28.0 + noise(vec2(fanCoord * 10.0, along * 1.4 - ct * 0.4)) * 2.0);
      float raysCoarse = 0.62 + 0.38 * fbm3(vec2(fanCoord * 14.0, along * 2.6 - ct * 0.9));
      float specPulse = 0.72 + 0.28 * pow(0.5 + 0.5 * sin(along * 12.0 - ct * 2.8), 2.0);
      float nearSpecsBoost = 0.52 + 0.78 * exp(-along * 4.5);

      float clickSurge = 1.0;
      if (uPulse.z >= 0.0 && uPulse.z < 1.2) {
        float pulseFront = exp(-pow((tBeam - uPulse.z * 1.35) / 0.14, 2.0));
        clickSurge += pulseFront * 1.65 * (1.0 - smoothstep(0.0, 1.2, uPulse.z));
      }

      vec3 beamTint = mix(compSoft, mix(compPink, eventPeriw, 0.55), smoothstep(0.12, 0.95, tBeam));
      float beamLum = coneEdge * originMask * farFade * raysFine * raysCoarse * specPulse * nearSpecsBoost * clickSurge;
      col += beamTint * beamLum * 0.50 * (1.0 - smoothstep(0.0, 0.70, max(centerT, zoomT)));
    }
  }

  /* ================= 2. VAST 3D MULTIVERSE UNIVERSE OF EXCEL ================= */
  if (universeMask > 0.001) {
    // Sweeping cosmic Milky Way rift stretching across the scene and zooming smoothly around wc
    vec2 drift1 = vec2(ct * 0.052, -ct * 0.022) * uCloudAnimate;
    vec2 drift2 = vec2(-ct * 0.034, ct * 0.026) * uCloudAnimate;
    vec2 uP = (zoomedUv - vec2(aspect > 1.05 ? 0.30 : 0.50, 0.50)) * vec2(aspect, 1.0) * flyScale + uPointer * vec2(0.022, 0.014) * (1.0 - centerT);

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

    // Sweeping full-height cosmic cloud lanes across top-left, mid-left, bottom-left, and upper canopy
    float bandDiag = exp(-pow((uP.y - uP.x * 0.52 + (w1.y) * 0.25) / 0.34, 2.0));
    float topCanopy = exp(-pow((uP.y - 0.34) / 0.28, 2.0));
    float lowLeftArm = exp(-pow((uP.y + 0.30) / 0.28, 2.0)) * smoothstep(0.25, -0.55, uP.x);
    float cosmicDensity = clamp(bandDiag * 0.85 + topCanopy * 0.62 + lowLeftArm * 0.72 + 0.16, 0.0, 1.2);
    float centerCalm = 0.42 + 0.58 * smoothstep(0.10, 0.34, rWorld);

    float hueShift = clamp(0.48 + uP.x * 0.72 + (neb - 0.5) * 0.85, 0.0, 1.0);
    vec3 nebulaCol = mix(compPink, eventBlue, hueShift);
    vec3 highlightCol = mix(compSoft, eventPeriw, clamp(wisp * 0.6 + hueShift * 0.5, 0.0, 1.0));

    vec3 uniCol = nebulaCol * smoothstep(0.28, 0.76, neb) * cosmicDensity * centerCalm * 0.56;
    uniCol += highlightCol * pow(max(wisp, 0.0), 2.4) * cosmicDensity * 0.28;
    uniCol += mix(compWhite, eventPeriw, 0.5) * smoothstep(0.55, 0.88, fineDust) * bandDiag * 0.16;

    // Fast-spinning volcanic vortex & swirling caldera magma noise centered at portal eye
    vec2 tiltP = pW;
    float tiltAngle = 0.34 + uPointer.y * 0.08;
    vec2 galPlane = vec2(
      tiltP.x * cos(-tiltAngle) - tiltP.y * sin(-tiltAngle),
      (tiltP.x * sin(-tiltAngle) + tiltP.y * cos(-tiltAngle)) * 2.05
    );
    float galR = length(galPlane);
    float galAng = atan(galPlane.y, galPlane.x);
    float eruptBoost = 1.0 + clamp(uErupt, 0.0, 1.0) * 1.45;
    float swirlAngle = galAng + 4.4 * log(max(galR, 0.04)) - ct * 2.8 * uCloudAnimate;
    float arms = 0.5 + 0.5 * cos(swirlAngle * 2.0);
    float fineArms = ridged(vec2(galR * 6.5 - ct * 1.95 * uCloudAnimate, sin(swirlAngle) * 2.0));
    float ringRipples = pow(0.5 + 0.5 * cos(galR * 44.0 - ct * 7.5 * uCloudAnimate), 3.0) * exp(-galR * 4.6);
    float galFalloff = exp(-galR * galR / 0.13) * (0.28 + 0.72 * arms);
    uniCol += mix(compPink, eventBlue, clamp(0.45 + pW.x * 1.1, 0.0, 1.0)) * (galFalloff * 0.48 + fineArms * exp(-galR * 3.8) * 0.24 + ringRipples * 0.32) * eruptBoost;

    // Turbulent volcanic magma caldera cracks & ash noise inside the swirling eye
    float ventTurb = ridged(galPlane * 7.5 + vec2(ct * 1.4, -ct * 1.1) * uCloudAnimate);
    float ventNoise = fbm3(galPlane * 12.0 - vec2(ct * 2.2, ct * 1.6) * uCloudAnimate);
    float calderaGlow = exp(-galR * galR / (0.018 + clamp(uErupt, 0.0, 1.0) * 0.025));
    uniCol += mix(compPink, compWhite, pow(ventTurb, 2.2)) * calderaGlow * (0.55 + 0.85 * ventNoise) * eruptBoost;
    uniCol += mix(compSoft, eventPeriw, ventNoise) * (hash12(frag + floor(ct * 24.0)) - 0.5) * (0.05 + clamp(uErupt, 0.0, 1.0) * 0.09) * exp(-galR * 2.8);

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

    // Subtle 3D orbital portal glow directly cradling the EXCEL wordmark (not isolating the rest of space)
    float rimD = (rWorld - 0.36) / 0.055;
    float portalGlow = exp(-rimD * rimD) * (0.35 + 0.65 * wisp);
    uniCol += mix(compSoft, eventPeriw, 0.5 + 0.5 * sin(galAng + ct * 0.35)) * portalGlow * 0.18;

    // Two ray-shaded 3D planets (bottom-left ringed Saturn + upper-center striped sphere)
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

    // Multiverse element placed below the ringed planet: glowing Quantum Rift Ring + Pulsar Star
    vec2 riftOrigin = vec2(aspect > 1.05 ? -0.22 : -0.16, aspect > 1.05 ? -0.37 : -0.34) + uPointer * vec2(0.012, 0.008);
    vec2 riftDiff = uP - riftOrigin;
    float riftRot = -0.38 + sin(ct * 0.22) * 0.06 * uCloudAnimate;
    vec2 riftPlane = vec2(
      riftDiff.x * cos(riftRot) - riftDiff.y * sin(riftRot),
      (riftDiff.x * sin(riftRot) + riftDiff.y * cos(riftRot)) * 2.2
    );
    float riftR = length(riftPlane);
    float riftAng = atan(riftPlane.y, riftPlane.x);
    float riftRing = exp(-pow((riftR - 0.056) / 0.0055, 2.0)) * (0.55 + 0.45 * sin(riftAng * 2.0 - ct * 1.8 * uCloudAnimate));
    float riftInner = exp(-pow((riftR - 0.032) / 0.004, 2.0)) * 0.65;
    float pulsarCore = exp(-dot(riftDiff, riftDiff) / 0.00018);
    float pulsarRays = exp(-abs(riftDiff.x) * 42.0) * exp(-abs(riftDiff.y) * 9.0)
                     + exp(-abs(riftDiff.y) * 42.0) * exp(-abs(riftDiff.x) * 9.0);
    uniCol += mix(compSoft, eventPeriw, 0.5 + 0.5 * sin(riftAng + ct * 0.8)) * (riftRing * 0.92 + riftInner * 0.55);
    uniCol += compWhite * (pulsarCore * 0.95 + pulsarRays * 0.28);

    // Blazing diagonal meteor streaking across the upper-left cosmos next to the spiral galaxy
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
      float tailMask = exp(-pow(mPerp / tailW, 2.0)) * (1.0 - tailT) * smoothstep(-0.008, 0.004, mAlong);
      float headGlow = exp(-dot(mRel, mRel) / 0.000045);
      vec3 meteorCol = mix(compWhite, mix(compSoft, eventPeriw, tailT), smoothstep(0.0, 0.45, tailT));
      uniCol += meteorCol * (tailMask * 1.15 + headGlow * 1.35) * mFade;
    }

    // Second diagonal falling meteor across the mid-upper sky on a staggered cycle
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
      float tail2Mask = exp(-pow(m2Perp / tail2W, 2.0)) * (1.0 - tail2T) * smoothstep(-0.008, 0.004, m2Along);
      float head2Glow = exp(-dot(m2Rel, m2Rel) / 0.00004);
      vec3 meteor2Col = mix(compWhite, mix(eventPeriw, compSoft, tail2T), smoothstep(0.0, 0.45, tail2T));
      uniCol += meteor2Col * (tail2Mask * 1.1 + head2Glow * 1.25) * m2Fade;
    }

    float totalOcc = clamp(p1.a + p2.a, 0.0, 1.0);
    uniCol = uniCol * (1.0 - totalOcc * 0.88) + (p1.rgb + p2.rgb) * 0.94;
    float tunnelLum = 1.0 + sin(smoothstep(0.15, 0.85, zoomT) * 3.14159265) * 0.28;
    float insideDim = mix(1.0, 0.44, smoothstep(0.58, 1.0, zoomT));
    col += uniCol * universeMask * tunnelLum * insideDim;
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
    "erupting" | "centering" | "zooming" | "inside" | "outside"
  >("erupting");

  const sequenceRef = useRef<{
    phase: "erupting" | "centering" | "zooming" | "inside" | "outside";
    startAt: number;
  }>({
    phase: "erupting",
    startAt: 0,
  });
  const cachedRestRef = useRef<{ x: number; y: number }>({ x: 0.32, y: 0.56 });
  const vortexOriginRef = useRef<VortexOriginState>({
    nx: 0.32,
    ny: 0.44,
    spawning: true,
    opacity: 1,
  });

  const navigateTo = (section: SectionId) => {
    if (section === "home") {
      sequenceRef.current = { phase: "erupting", startAt: performance.now() };
      setWorldState("erupting");
    }
    setActiveSection(section);
    window.history.replaceState(null, "", `#${section}`);
  };

  const enterExcelWorld = () => {
    if (worldState !== "erupting" && worldState !== "outside") return;
    playVolcanicEruptionSound();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sequenceRef.current = { phase: "inside", startAt: performance.now() };
      setWorldState("inside");
      return;
    }
    sequenceRef.current = { phase: "centering", startAt: performance.now() };
    setWorldState("centering");
  };

  const exitExcelWorld = () => {
    sequenceRef.current = { phase: "outside", startAt: performance.now() };
    setWorldState("outside");
  };

  // Automatic 4s stone eruption -> smooth center glide -> portal zoom -> sections
  useEffect(() => {
    if (activeSection !== "home") return;

    if (
      (worldState === "erupting" ||
        worldState === "centering" ||
        worldState === "zooming") &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      sequenceRef.current = { phase: "inside", startAt: performance.now() };
      const tId = window.setTimeout(() => setWorldState("inside"), 0);
      return () => window.clearTimeout(tId);
    }

    sequenceRef.current = { phase: worldState, startAt: performance.now() };

    if (worldState === "erupting") {
      const id = window.setTimeout(() => setWorldState("centering"), 4000);
      return () => window.clearTimeout(id);
    }
    if (worldState === "centering") {
      const id = window.setTimeout(() => setWorldState("zooming"), 1500);
      return () => window.clearTimeout(id);
    }
    if (worldState === "zooming") {
      const id = window.setTimeout(() => setWorldState("inside"), 1750);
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
    isHomeActiveRef.current = activeSection === "home";
    if (activeSection === "home") {
      resumeLoopRef.current?.();
    }
  }, [activeSection]);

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
    const uCloudMotion = gl.getUniformLocation(prog, "uCloudMotion");
    const uCloudAnimate = gl.getUniformLocation(prog, "uCloudAnimate");
    const uPointer = gl.getUniformLocation(prog, "uPointer");
    const uWorldCenter = gl.getUniformLocation(prog, "uWorldCenter");
    const uVisorUv = gl.getUniformLocation(prog, "uVisorUv");
    const uFly = gl.getUniformLocation(prog, "uFly");
    const uCenterT = gl.getUniformLocation(prog, "uCenterT");
    const uZoom = gl.getUniformLocation(prog, "uZoom");
    const uErupt = gl.getUniformLocation(prog, "uErupt");
    const uPulse = gl.getUniformLocation(prog, "uPulse");
    const uExposure = gl.getUniformLocation(prog, "uExposure");
    gl.uniform1f(uExposure, CONFIG.exposure);
    gl.uniform2f(uPointer, 0, 0);
    gl.uniform2f(uWorldCenter, 0.32, 0.56);
    gl.uniform2f(uVisorUv, 0.80, 0.42);
    gl.uniform1f(uFly, 1);
    gl.uniform1f(uCenterT, 0);
    gl.uniform1f(uZoom, 0);
    gl.uniform1f(uErupt, 0);
    gl.uniform3f(uPulse, 0.5, 0.2, -1.0);

    let alive = true;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const forceFrozenFrame = new URLSearchParams(window.location.search).get("freeze") === "1";
    let reducedMotion = forceFrozenFrame || reducedMotionQuery.matches;
    let sceneLayout = getSceneLayout(window.innerWidth, document.documentElement.clientHeight);
    setLayout(sceneLayout);

    let dpr = 1;
    let rafId = 0;
    let lastSmallFrame = 0;
    const targetPointer = { x: 0, y: 0, active: false };
    const smoothPointer = { x: 0, y: 0 };
    const pulseState = { x: 0.5, y: 0.2, start: -9999 };
    const start = performance.now();
    const draw = (now = performance.now()) => {
      const elapsed = (now - start) * 0.001;

      if (!reducedMotion) {
        const driftX = Math.sin(elapsed * 0.32) * 0.18;
        const driftY = Math.cos(elapsed * 0.24) * 0.11;
        const tx = targetPointer.active ? targetPointer.x : driftX;
        const ty = targetPointer.active ? targetPointer.y : driftY;
        smoothPointer.x += (tx - smoothPointer.x) * 0.065;
        smoothPointer.y += (ty - smoothPointer.y) * 0.065;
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

      const quintic = (t: number) =>
        t * t * t * (t * (t * 6 - 15) + 10);

      const seq = sequenceRef.current;
      if (seq.startAt === 0) seq.startAt = now;

      if (seq.phase === "erupting" || seq.phase === "outside") {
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
      }

      let centerT = 0;
      let zoomT = 0;
      let eruptVal = 0.3;
      let rocksSpawning = true;
      let rocksOpacity = 1;

      if (seq.phase === "erupting") {
        const eT = Math.min(1, Math.max(0, (now - seq.startAt) / 4000));
        eruptVal = 0.35 + 0.22 * Math.sin(elapsed * 2.8) + 0.28 * eT;
      } else if (seq.phase === "centering") {
        const t = Math.min(1, Math.max(0, (now - seq.startAt) / 1500));
        centerT = quintic(t);
        zoomT = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 2) * 0.06 : 0;
        eruptVal = 0.65 * (1 - 0.35 * t);
        rocksSpawning = false;
        rocksOpacity = 1 - quintic(t);
      } else if (seq.phase === "zooming") {
        const t = Math.min(1, Math.max(0, (now - seq.startAt) / 1750));
        centerT = 1;
        const smoothZip =
          t * t * (3 - 2 * t) * 0.35 + Math.pow(t, 2.25) * 0.65;
        zoomT = 0.06 + 0.94 * smoothZip;
        eruptVal = 0.42 * (1 - t * 0.85);
        rocksSpawning = false;
        rocksOpacity = 0;
      } else if (seq.phase === "inside") {
        centerT = 1;
        zoomT = 1;
        eruptVal = 0;
        rocksSpawning = false;
        rocksOpacity = 0;
      } else {
        // "outside" interactive resting mode after exiting visor
        eruptVal = 0.25 + 0.14 * Math.sin(elapsed * 2.1);
      }

      const restPt = cachedRestRef.current;
      const worldCx = restPt.x + (0.5 - restPt.x) * centerT;
      const worldCy = restPt.y + (0.5 - restPt.y) * centerT;
      const ptrMul = 1 - centerT;

      vortexOriginRef.current.nx =
        worldCx + smoothPointer.x * 0.015 * ptrMul;
      vortexOriginRef.current.ny =
        1 - (worldCy + smoothPointer.y * 0.01 * ptrMul);
      vortexOriginRef.current.spawning = rocksSpawning;
      vortexOriginRef.current.opacity = rocksOpacity;

      let visorX = 0.80;
      let visorY = 0.42;
      const visorEl = mainEl?.querySelector<HTMLElement>("[data-visor-anchor='true']");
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

      const pulseAge = pulseState.start > 0 ? (now - pulseState.start) * 0.001 : -1.0;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uCloudMotion, reducedMotion ? 0.0 : elapsed);
      gl.uniform1f(uCloudAnimate, reducedMotion ? 0.0 : 1.0);
      gl.uniform2f(uPointer, smoothPointer.x, smoothPointer.y);
      gl.uniform2f(uWorldCenter, worldCx, worldCy);
      gl.uniform2f(uVisorUv, visorX, visorY);
      gl.uniform1f(uFly, flyVal);
      gl.uniform1f(uCenterT, centerT);
      gl.uniform1f(uZoom, zoomT);
      gl.uniform1f(uErupt, eruptVal);
      gl.uniform3f(uPulse, pulseState.x, pulseState.y, pulseAge >= 0 && pulseAge < 1.25 ? pulseAge : -1.0);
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
      if ((sceneLayout === "tablet" || sceneLayout === "mobile") && now - lastSmallFrame < 1000 / 30) {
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
    const onPointerLeave = () => {
      targetPointer.active = false;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!isHomeActiveRef.current || reducedMotion) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("a, nav, [role='dialog']")) return;
      pulseState.x = Math.max(0, Math.min(1, event.clientX / Math.max(window.innerWidth, 1)));
      pulseState.y = Math.max(0, Math.min(1, 1 - event.clientY / Math.max(window.innerHeight, 1)));
      pulseState.start = performance.now();
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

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
      const smallScreen = sceneLayout === "tablet" || sceneLayout === "mobile";
      const dprCap = smallScreen ? CONFIG.mobileMaxDpr : CONFIG.maxDpr;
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
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resumeLoopRef.current = null;
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <>
      <main
        ref={mainRef}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          background: "#000",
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
              worldState !== "zooming" &&
              worldState !== "inside"
            }
            originRef={vortexOriginRef}
          />
        </div>

        {worldState !== "inside" && (
          <TelescopeExplorer
            active={activeSection === "home"}
            entering={worldState === "centering" || worldState === "zooming"}
          />
        )}
        {activeSection === "home" && worldState !== "inside" && (
          <div
            ref={stageRef}
            className={`scene-stage pointer-events-none fixed transition-opacity duration-1000 ease-out ${
              worldState === "centering" || worldState === "zooming"
                ? "opacity-0"
                : "opacity-100"
            }`}
            data-layout={layout}
            style={{ zIndex: 10 }}
          >
            {/* Clickable swirling vortex core aligned with .scene-wordmark */}
            <button
              type="button"
              data-vortex-anchor="true"
              onClick={enterExcelWorld}
              aria-label="Enter the swirling EXCEL multiverse portal"
              className={`scene-wordmark group flex aspect-square max-w-[220px] items-center justify-center rounded-full border-0 bg-transparent p-0 focus:outline-none sm:max-w-[260px] ${
                worldState === "erupting" || worldState === "outside"
                  ? "pointer-events-auto cursor-pointer"
                  : "pointer-events-none"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-32 w-32 rounded-full border border-[#f24dcc]/0 transition-all duration-300 group-hover:scale-110 group-hover:border-[#ff9cd8]/45 group-hover:shadow-[0_0_48px_rgba(242,77,204,0.42)] sm:h-40 sm:w-40"
              />
            </button>
          </div>
        )}
      </main>

      {activeSection === "home" && worldState === "inside" && (
        <ExcelWorldView onExit={exitExcelWorld} onNavigate={navigateTo} />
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
          <h1 id="home-heading" className="sr-only">
            EXCEL Tech Fest
          </h1>
        </section>
      )}
      {activeSection === "competitions" && <Competitions />}
      {activeSection === "events" && <Events />}
      {activeSection === "schedule" && <Schedule />}
    </>
  );
}
