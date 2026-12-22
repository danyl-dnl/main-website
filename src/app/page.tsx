"use client";
import { useEffect, useRef, useState } from "react";
import Navbar, { type SectionId } from "../components/navbar";
import ExcelWordmark from "./excel-wordmark";
import { MultiversePlanets } from "@/components/home/multiverse-elements";
import AmbientParticles from "@/components/home/ambient-particles";
import TelescopeExplorer from "@/components/home/telescope-explorer";
import { getSceneLayout, type SceneLayout } from "./scene-layout";
import Competitions from "@/components/competitions/competitions";
import Events from "@/components/events/events";
import Schedule from "@/components/schedule/schedule";


const CONFIG = {
  exposure: 1.12,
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
uniform float uFly;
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

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;
  float ct = uCloudMotion;

  // Plain pure-black (#000000) background with moving volumetric clouds in
  // exact Competitions pink (#f24dcc, #ff9cd8, #d98ab4) & Events blue (#6366f1, #818cf8, #a5b4fc)
  vec3 col = vec3(0.0);

  vec3 compPink    = vec3(0.95, 0.30, 0.80); // #f24dcc
  vec3 compMauve   = vec3(0.85, 0.54, 0.71); // #d98ab4
  vec3 compSoft    = vec3(1.00, 0.61, 0.85); // #ff9cd8
  vec3 eventBlue   = vec3(0.39, 0.40, 0.95); // #6366f1
  vec3 eventPeriw  = vec3(0.51, 0.55, 0.97); // #818cf8
  vec3 eventViolet = vec3(0.49, 0.38, 0.88); // #7c60e0

  float flyScale = mix(1.24, 1.0, clamp(uFly, 0.0, 1.0));
  vec2 p = ((uv - 0.5) * vec2(aspect, 1.0) + uPointer * vec2(0.035, 0.02)) * flyScale;
  float rCenter = length(p);

  // Subtle interactive breeze ripple around pointer
  vec2 cursorUv = vec2(uPointer.x * 0.5 + 0.5, 0.5 - uPointer.y * 0.5);
  vec2 cDelta = (uv - cursorUv) * vec2(aspect, 1.0);
  float breeze = exp(-dot(cDelta, cDelta) * 5.0) * uCloudAnimate;

  // Dual opposing wind velocities so clouds visibly billow & drift in motion
  vec2 drift1 = vec2(ct * 0.055, -ct * 0.020) * uCloudAnimate;
  vec2 drift2 = vec2(-ct * 0.036, ct * 0.026) * uCloudAnimate;
  vec2 q = p * 2.05 - cDelta * breeze * 0.38;

  vec2 w1 = vec2(
    fbm3(q * 1.1 + drift1 + vec2(2.3, 7.1)),
    fbm3(q * 1.1 + drift2 + vec2(9.4, 1.6))
  ) - 0.5;
  vec2 w2 = vec2(
    fbm(q * 1.9 + w1 * 1.6 - drift2 * 1.1 + vec2(4.1, 6.2)),
    fbm(q * 1.9 + w1 * 1.6 + drift1 * 1.1 + vec2(5.7, 3.3))
  ) - 0.5;

  float billow = fbm(q * 1.55 + w1 * 1.85 + drift1 * 0.9);
  float wisps  = ridged(q * 2.25 + w2 * 1.95 - drift2 * 0.85);
  float detail = fbm3(q * 3.8 + w2 * 1.2 + vec2(ct * 0.07, -ct * 0.03) * uCloudAnimate);

  // Sweeping cosmic cloud banks floating in outer space above the bottom rock horizon
  float cloudLeftTop   = exp(-dot((p - vec2(-0.62,  0.26)) / vec2(0.50, 0.24), (p - vec2(-0.62,  0.26)) / vec2(0.50, 0.24)));
  float cloudLeftBot   = exp(-dot((p - vec2(-0.52, -0.08)) / vec2(0.52, 0.23), (p - vec2(-0.52, -0.08)) / vec2(0.52, 0.23)));
  float cloudRightTop  = exp(-dot((p - vec2( 0.56,  0.27)) / vec2(0.52, 0.24), (p - vec2( 0.56,  0.27)) / vec2(0.52, 0.24)));
  float cloudRightBot  = exp(-dot((p - vec2( 0.54, -0.09)) / vec2(0.48, 0.22), (p - vec2( 0.54, -0.09)) / vec2(0.48, 0.22)));
  float horizonClear   = smoothstep(0.06, 0.26, uv.y);
  float centerGap      = smoothstep(0.16, 0.44, rCenter);

  float bankMask = clamp(
    (cloudLeftTop * 0.85 + cloudLeftBot * 0.90 + cloudRightTop * 0.95 + cloudRightBot * 0.85) * (0.28 + 0.72 * centerGap) * horizonClear,
    0.0,
    1.25
  );

  float rawCloud = (billow * 0.70 + wisps * 0.38 + detail * 0.16 - 0.34) * bankMask;
  float density  = smoothstep(0.06, 0.58, rawCloud);
  float rimWisp  = pow(max(wisps, 0.0), 2.5) * bankMask;

  // Color balance: pink-dominated clouds on left, blue-indigo clouds on right, with interweaving wisps
  float hueSplit = clamp(
    0.5 + p.x * 0.42 + (fbm3(q * 1.15 + w1 * 1.2) - 0.5) * 0.85,
    0.0,
    1.0
  );
  vec3 pinkShade = mix(compMauve * 0.72, mix(compPink, compSoft, 0.38), smoothstep(0.28, 0.78, billow));
  vec3 blueShade = mix(eventViolet * 0.75, mix(eventBlue, eventPeriw, 0.48), smoothstep(0.28, 0.78, detail));
  vec3 cloudCol  = mix(pinkShade, blueShade, hueSplit);

  col += cloudCol * density * 0.72;
  col += mix(compSoft, eventPeriw, hueSplit) * rimWisp * 0.26;

  // Interactive click wave rippling through space/clouds
  if (uPulse.z >= 0.0 && uPulse.z < 1.5) {
    vec2 cp = (vec2(uPulse.x, uPulse.y) - 0.5) * vec2(aspect, 1.0);
    float dWave = length(p - cp);
    float waveR = uPulse.z * 0.85;
    float ringProfile = exp(-pow((dWave - waveR) / 0.055, 2.0));
    float fade = (1.0 - smoothstep(0.0, 1.5, uPulse.z)) * smoothstep(0.0, 0.05, uPulse.z);
    vec3 waveCol = mix(compPink, eventPeriw, 0.5 + 0.5 * sin(dWave * 8.0));
    col += waveCol * ringProfile * fade * (0.14 + 0.55 * density);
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
    const uFly = gl.getUniformLocation(prog, "uFly");
    const uPulse = gl.getUniformLocation(prog, "uPulse");
    const uExposure = gl.getUniformLocation(prog, "uExposure");
    gl.uniform1f(uExposure, CONFIG.exposure);
    gl.uniform2f(uPointer, 0, 0);
    gl.uniform1f(uFly, 1);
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
      gl.uniform1f(uFly, flyVal);
      gl.uniform3f(uPulse, pulseState.x, pulseState.y, pulseAge >= 0 && pulseAge < 1.55 ? pulseAge : -1.0);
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
      if (target?.closest("a, button, nav, [role='dialog']")) return;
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
        </div>
        <AmbientParticles active={activeSection === "home"} />
        <MultiversePlanets active={activeSection === "home"} />
        <TelescopeExplorer active={activeSection === "home"} />
        <div
          ref={stageRef}
          className="scene-stage pointer-events-none fixed"
          data-layout={layout}
          style={{ zIndex: 10 }}
        >
          <ExcelWordmark />
        </div>
      </main>
    
      <Navbar
        layout={layout}
        activeSection={activeSection}
        onNavigate={(section) => {
          setActiveSection(section);
          window.history.replaceState(null, "", `#${section}`);
        }}
      />
      {activeSection === "home" && (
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
