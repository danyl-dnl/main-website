/**
 * Real-time 2D Eulerian Navier-Stokes incompressible fluid solver (WebGL2).
 * Implements the full PavelDoGreat / Jos Stam pipeline:
 *   Splat -> Curl -> Vorticity Confinement -> Divergence -> Jacobi Pressure -> Gradient Subtract -> Advection
 * Uses the EXCEL cosmic palette (magenta, rose pink, violet, indigo, cyan).
 */

interface DoubleFbo {
  read: Fbo;
  write: Fbo;
  swap: () => void;
  w: number;
  h: number;
}

interface Fbo {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const SPLAT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec2 uPoint;
uniform vec3 uColor;
uniform float uRadius;
uniform float uEncodeBias;
out vec4 outColor;

void main() {
  vec4 base = texture(uTarget, vUv);
  vec2 p = vUv - uPoint;
  p.x *= uAspect;
  float splat = exp(-dot(p, p) / max(uRadius, 1e-5));
  if (uEncodeBias > 0.5) {
    vec2 val = (base.rg - 0.5) * 2.0 + uColor.rg * splat;
    val = clamp(val, vec2(-1.0), vec2(1.0));
    outColor = vec4(val * 0.5 + 0.5, 0.0, 1.0);
  } else {
    outColor = vec4(clamp(base.rgb + uColor * splat, 0.0, 2.2), 1.0);
  }
}
`;

const CURL_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uVelocity;
uniform vec2 uTexel;
out vec4 outColor;

void main() {
  float L = (texture(uVelocity, clamp(vUv - vec2(uTexel.x, 0.0), 0.0, 1.0)).g - 0.5) * 2.0;
  float R = (texture(uVelocity, clamp(vUv + vec2(uTexel.x, 0.0), 0.0, 1.0)).g - 0.5) * 2.0;
  float T = (texture(uVelocity, clamp(vUv + vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 2.0;
  float B = (texture(uVelocity, clamp(vUv - vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 2.0;
  float vorticity = R - L - T + B;
  outColor = vec4(clamp(0.5 * vorticity * 0.25 + 0.5, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`;

const VORTICITY_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform vec2 uTexel;
uniform float uCurlStrength;
uniform float uDt;
out vec4 outColor;

void main() {
  float L = (texture(uCurl, clamp(vUv - vec2(uTexel.x, 0.0), 0.0, 1.0)).r - 0.5) * 4.0;
  float R = (texture(uCurl, clamp(vUv + vec2(uTexel.x, 0.0), 0.0, 1.0)).r - 0.5) * 4.0;
  float T = (texture(uCurl, clamp(vUv + vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 4.0;
  float B = (texture(uCurl, clamp(vUv - vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 4.0;
  float C = (texture(uCurl, vUv).r - 0.5) * 4.0;

  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * C;
  force.y *= -1.0;

  vec2 vel = (texture(uVelocity, vUv).rg - 0.5) * 2.0;
  vel += force * uDt;
  vel = clamp(vel, vec2(-1.0), vec2(1.0));
  outColor = vec4(vel * 0.5 + 0.5, 0.0, 1.0);
}
`;

const DIVERGENCE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uVelocity;
uniform vec2 uTexel;
out vec4 outColor;

void main() {
  vec2 c = (texture(uVelocity, vUv).rg - 0.5) * 2.0;
  vec2 uvL = vUv - vec2(uTexel.x, 0.0);
  vec2 uvR = vUv + vec2(uTexel.x, 0.0);
  vec2 uvT = vUv + vec2(0.0, uTexel.y);
  vec2 uvB = vUv - vec2(0.0, uTexel.y);

  float L = (texture(uVelocity, clamp(uvL, 0.0, 1.0)).r - 0.5) * 2.0;
  float R = (texture(uVelocity, clamp(uvR, 0.0, 1.0)).r - 0.5) * 2.0;
  float T = (texture(uVelocity, clamp(uvT, 0.0, 1.0)).g - 0.5) * 2.0;
  float B = (texture(uVelocity, clamp(uvB, 0.0, 1.0)).g - 0.5) * 2.0;

  if (uvL.x < 0.0) L = -c.x;
  if (uvR.x > 1.0) R = -c.x;
  if (uvT.y > 1.0) T = -c.y;
  if (uvB.y < 0.0) B = -c.y;

  float div = 0.5 * (R - L + T - B);
  outColor = vec4(clamp(div * 0.25 + 0.5, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`;

const CLEAR_PRESSURE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTexture;
uniform float uValue;
out vec4 outColor;

void main() {
  float p = (texture(uTexture, vUv).r - 0.5) * 2.0 * uValue;
  outColor = vec4(clamp(p * 0.5 + 0.5, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`;

const PRESSURE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
uniform vec2 uTexel;
out vec4 outColor;

void main() {
  float L = (texture(uPressure, clamp(vUv - vec2(uTexel.x, 0.0), 0.0, 1.0)).r - 0.5) * 2.0;
  float R = (texture(uPressure, clamp(vUv + vec2(uTexel.x, 0.0), 0.0, 1.0)).r - 0.5) * 2.0;
  float T = (texture(uPressure, clamp(vUv + vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 2.0;
  float B = (texture(uPressure, clamp(vUv - vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 2.0;
  float div = (texture(uDivergence, vUv).r - 0.5) * 4.0;
  float p = (L + R + B + T - div) * 0.25;
  outColor = vec4(clamp(p * 0.5 + 0.5, 0.0, 1.0), 0.0, 0.0, 1.0);
}
`;

const GRADIENT_SUBTRACT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
uniform vec2 uTexel;
out vec4 outColor;

void main() {
  float L = (texture(uPressure, clamp(vUv - vec2(uTexel.x, 0.0), 0.0, 1.0)).r - 0.5) * 2.0;
  float R = (texture(uPressure, clamp(vUv + vec2(uTexel.x, 0.0), 0.0, 1.0)).r - 0.5) * 2.0;
  float T = (texture(uPressure, clamp(vUv + vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 2.0;
  float B = (texture(uPressure, clamp(vUv - vec2(0.0, uTexel.y), 0.0, 1.0)).r - 0.5) * 2.0;
  vec2 vel = (texture(uVelocity, vUv).rg - 0.5) * 2.0;
  vel -= vec2(R - L, T - B);
  vel = clamp(vel, vec2(-1.0), vec2(1.0));
  outColor = vec4(vel * 0.5 + 0.5, 0.0, 1.0);
}
`;

const ADVECTION_WARP_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uWarp;
uniform vec2 uTexel;
uniform float uDt;
out vec4 outColor;

void main() {
  vec2 vel = (texture(uVelocity, vUv).rg - 0.5) * 2.0;
  vec2 coord = clamp(vUv - uDt * vel * uTexel * 48.0, uTexel, 1.0 - uTexel);
  vec2 advUv = texture(uWarp, coord).rg;
  // Very slow calm relaxation toward identity (~14s) so swirls linger like real fluid, NOT elastic jelly!
  vec2 relaxed = mix(advUv, vUv, 1.0 - exp(-uDt * 0.08));
  outColor = vec4(clamp(relaxed, 0.0, 1.0), 0.0, 1.0);
}
`;

const ADVECTION_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uDt;
uniform float uDissipation;
uniform float uEncodeBias;
out vec4 outColor;

void main() {
  vec2 vel = (texture(uVelocity, vUv).rg - 0.5) * 2.0;
  vec2 coord = clamp(vUv - uDt * vel * uTexel * 52.0, uTexel, 1.0 - uTexel);
  vec4 result = texture(uSource, coord);
  float decay = 1.0 + uDissipation * uDt;
  if (uEncodeBias > 0.5) {
    vec2 v = (result.rg - 0.5) * 2.0 / decay;
    outColor = vec4(v * 0.5 + 0.5, 0.0, 1.0);
  } else {
    outColor = vec4(result.rgb / decay, 1.0);
  }
}
`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error("Fluid solver shader error:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function link(gl: WebGL2RenderingContext, frag: string) {
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error("Fluid solver link error:", gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}

function makeFbo(
  gl: WebGL2RenderingContext,
  w: number,
  h: number,
  halfFloat: boolean,
  clearBias = false,
): Fbo {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);

  if (halfFloat) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    }
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  }

  gl.viewport(0, 0, w, h);
  if (clearBias) {
    gl.clearColor(0.5, 0.5, 0.0, 1.0);
  } else {
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
  }
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex, w, h };
}

function makeDoubleFbo(
  gl: WebGL2RenderingContext,
  w: number,
  h: number,
  halfFloat: boolean,
  clearBias = false,
): DoubleFbo {
  let a = makeFbo(gl, w, h, halfFloat, clearBias);
  let b = makeFbo(gl, w, h, halfFloat, clearBias);
  return {
    get read() { return a; },
    get write() { return b; },
    swap() { const t = a; a = b; b = t; },
    w,
    h,
  };
}

/** EXCEL cosmic palette (magenta, rose pink, violet, indigo, cyan) */
const EXCEL_PALETTE: Array<[number, number, number]> = [
  [0.96, 0.24, 0.76], // magenta
  [1.00, 0.44, 0.70], // rose pink
  [0.52, 0.16, 0.90], // electric violet
  [0.24, 0.28, 0.94], // deep indigo
  [0.18, 0.78, 1.00], // cosmic cyan
  [0.72, 0.18, 0.84], // orchid purple
];

export class SpacePlasmaFluid {
  private gl: WebGL2RenderingContext;
  private vao: WebGLVertexArrayObject;
  private splatProg: WebGLProgram;
  private curlProg: WebGLProgram;
  private vortProg: WebGLProgram;
  private divProg: WebGLProgram;
  private clearProg: WebGLProgram;
  private pressProg: WebGLProgram;
  private gradProg: WebGLProgram;
  private advProg: WebGLProgram;
  private warpProg: WebGLProgram;

  private velocity: DoubleFbo;
  private dye: DoubleFbo;
  private warp: DoubleFbo;
  private pressure: DoubleFbo;
  private curl: Fbo;
  private divergence: Fbo;
  private colorCursor = 0;
  private ambientTimer = 0;

  constructor(gl: WebGL2RenderingContext, vao: WebGLVertexArrayObject, canHalfFloat: boolean) {
    this.gl = gl;
    this.vao = vao;

    this.splatProg = link(gl, SPLAT_FRAG)!;
    this.curlProg = link(gl, CURL_FRAG)!;
    this.vortProg = link(gl, VORTICITY_FRAG)!;
    this.divProg = link(gl, DIVERGENCE_FRAG)!;
    this.clearProg = link(gl, CLEAR_PRESSURE_FRAG)!;
    this.pressProg = link(gl, PRESSURE_FRAG)!;
    this.gradProg = link(gl, GRADIENT_SUBTRACT_FRAG)!;
    this.advProg = link(gl, ADVECTION_FRAG)!;
    this.warpProg = link(gl, ADVECTION_WARP_FRAG)!;

    const simRes = 128;
    const dyeRes = 384;
    this.velocity = makeDoubleFbo(gl, simRes, simRes, canHalfFloat, true);
    this.dye = makeDoubleFbo(gl, dyeRes, dyeRes, canHalfFloat, false);
    this.warp = makeDoubleFbo(gl, 256, 256, canHalfFloat, false);
    this.pressure = makeDoubleFbo(gl, simRes, simRes, canHalfFloat, true);
    this.curl = makeFbo(gl, simRes, simRes, canHalfFloat, true);
    this.divergence = makeFbo(gl, simRes, simRes, canHalfFloat, true);

    this.resetWarp();
    this.seedSwirls();
  }

  public get dyeTexture(): WebGLTexture {
    return this.dye.read.tex;
  }

  public get warpTexture(): WebGLTexture {
    return this.warp.read.tex;
  }

  public get velocityTexture(): WebGLTexture {
    return this.velocity.read.tex;
  }

  private resetWarp() {
    // Initialize warp FBO to exact identity UVs (x, y)
    const gl = this.gl;
    const w = this.warp.w;
    const h = this.warp.h;
    const tmpProg = link(gl, `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
void main() { outColor = vec4(vUv, 0.0, 1.0); }
`)!;
    gl.useProgram(tmpProg);
    this.drawTo(this.warp.read);
    this.drawTo(this.warp.write);
    gl.deleteProgram(tmpProg);
    void w;
    void h;
  }

  private drawTo(target: Fbo) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.w, target.h);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  public splat(x: number, y: number, dx: number, dy: number, colorScale = 0.65, radius = 0.0042) {
    const gl = this.gl;
    const c = EXCEL_PALETTE[this.colorCursor % EXCEL_PALETTE.length];
    this.colorCursor++;

    gl.useProgram(this.splatProg);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uAspect"), 1.0);
    gl.uniform2f(gl.getUniformLocation(this.splatProg, "uPoint"), x, y);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uRadius"), radius);

    // Velocity splat
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.splatProg, "uTarget"), 0);
    gl.uniform3f(gl.getUniformLocation(this.splatProg, "uColor"), dx, dy, 0);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uEncodeBias"), 1.0);
    this.drawTo(this.velocity.write);
    this.velocity.swap();

    // Dye splat in EXCEL colors
    gl.bindTexture(gl.TEXTURE_2D, this.dye.read.tex);
    gl.uniform3f(
      gl.getUniformLocation(this.splatProg, "uColor"),
      c[0] * colorScale,
      c[1] * colorScale,
      c[2] * colorScale,
    );
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uRadius"), radius * 1.15);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uEncodeBias"), 0.0);
    this.drawTo(this.dye.write);
    this.dye.swap();
  }

  /**
   * Velocity-ONLY splat (like dragging a clean paintbrush through wet cosmic paint!):
   * Moves and mixes the ACTUAL blue, pink, and violet pixels already on the floor.
   */
  public stir(x: number, y: number, dx: number, dy: number, radius = 0.0042) {
    const gl = this.gl;
    gl.useProgram(this.splatProg);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uAspect"), 1.0);
    gl.uniform2f(gl.getUniformLocation(this.splatProg, "uPoint"), x, y);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uRadius"), radius);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.splatProg, "uTarget"), 0);
    gl.uniform3f(gl.getUniformLocation(this.splatProg, "uColor"), dx, dy, 0);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uEncodeBias"), 1.0);
    this.drawTo(this.velocity.write);
    this.velocity.swap();
  }

  public splatColor(
    x: number,
    y: number,
    dx: number,
    dy: number,
    r: number,
    g: number,
    b: number,
    radius = 0.032,
  ) {
    const gl = this.gl;
    gl.useProgram(this.splatProg);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uAspect"), 1.0);
    gl.uniform2f(gl.getUniformLocation(this.splatProg, "uPoint"), x, y);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uRadius"), radius);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.splatProg, "uTarget"), 0);
    gl.uniform3f(gl.getUniformLocation(this.splatProg, "uColor"), dx, dy, 0);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uEncodeBias"), 1.0);
    this.drawTo(this.velocity.write);
    this.velocity.swap();

    gl.bindTexture(gl.TEXTURE_2D, this.dye.read.tex);
    gl.uniform3f(gl.getUniformLocation(this.splatProg, "uColor"), r, g, b);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uRadius"), radius * 1.35);
    gl.uniform1f(gl.getUniformLocation(this.splatProg, "uEncodeBias"), 0.0);
    this.drawTo(this.dye.write);
    this.dye.swap();
  }

  public seedSwirls() {
    // Seed exact EXCEL floor paint map: cyan/blue left, magenta/pink center, violet/cyan right
    this.splatColor(0.22, 0.48, 0.06, 0.04, 0.14, 0.62, 0.90, 0.036);
    this.splatColor(0.36, 0.44, 0.04, -0.04, 0.48, 0.18, 0.85, 0.034);
    this.splatColor(0.50, 0.50, -0.04, 0.04, 0.92, 0.28, 0.72, 0.038);
    this.splatColor(0.64, 0.44, -0.04, -0.04, 0.78, 0.22, 0.68, 0.034);
    this.splatColor(0.78, 0.48, -0.06, 0.04, 0.14, 0.60, 0.88, 0.036);
  }

  public clear() {
    const gl = this.gl;
    for (const f of [this.velocity.read, this.velocity.write, this.pressure.read, this.pressure.write, this.curl, this.divergence]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.fbo);
      gl.viewport(0, 0, f.w, f.h);
      gl.clearColor(0.5, 0.5, 0.0, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    for (const f of [this.dye.read, this.dye.write]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.fbo);
      gl.viewport(0, 0, f.w, f.h);
      gl.clearColor(0.0, 0.0, 0.0, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.resetWarp();
    this.seedSwirls();
  }

  public step(dt: number) {
    const gl = this.gl;
    const tx = 1 / this.velocity.w;
    const ty = 1 / this.velocity.h;

    // Gentle ambient velocity-only stir (never dumps random colors!)
    this.ambientTimer += dt;
    if (this.ambientTimer > 2.6) {
      this.ambientTimer = 0;
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.18 + Math.random() * 0.22;
      this.stir(
        0.5 + Math.cos(ang) * rad,
        0.5 + Math.sin(ang) * rad,
        -Math.sin(ang) * 0.12,
        Math.cos(ang) * 0.12,
        0.016,
      );
    }

    // 1. Curl
    gl.useProgram(this.curlProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.curlProg, "uVelocity"), 0);
    gl.uniform2f(gl.getUniformLocation(this.curlProg, "uTexel"), tx, ty);
    this.drawTo(this.curl);

    // 2. Vorticity Confinement
    gl.useProgram(this.vortProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.vortProg, "uVelocity"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curl.tex);
    gl.uniform1i(gl.getUniformLocation(this.vortProg, "uCurl"), 1);
    gl.uniform2f(gl.getUniformLocation(this.vortProg, "uTexel"), tx, ty);
    gl.uniform1f(gl.getUniformLocation(this.vortProg, "uCurlStrength"), 14.0);
    gl.uniform1f(gl.getUniformLocation(this.vortProg, "uDt"), dt);
    this.drawTo(this.velocity.write);
    this.velocity.swap();

    // 3. Divergence
    gl.useProgram(this.divProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.divProg, "uVelocity"), 0);
    gl.uniform2f(gl.getUniformLocation(this.divProg, "uTexel"), tx, ty);
    this.drawTo(this.divergence);

    // 4. Clear pressure (decay = 0.8)
    gl.useProgram(this.clearProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.pressure.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.clearProg, "uTexture"), 0);
    gl.uniform1f(gl.getUniformLocation(this.clearProg, "uValue"), 0.8);
    this.drawTo(this.pressure.write);
    this.pressure.swap();

    // 5. Jacobi Pressure Solve (10 iterations for true incompressible rolling vortices)
    gl.useProgram(this.pressProg);
    gl.uniform2f(gl.getUniformLocation(this.pressProg, "uTexel"), tx, ty);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.divergence.tex);
    gl.uniform1i(gl.getUniformLocation(this.pressProg, "uDivergence"), 0);
    const pLoc = gl.getUniformLocation(this.pressProg, "uPressure");
    for (let i = 0; i < 10; i++) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.pressure.read.tex);
      gl.uniform1i(pLoc, 1);
      this.drawTo(this.pressure.write);
      this.pressure.swap();
    }

    // 6. Gradient Subtract (makes velocity field truly divergence-free!)
    gl.useProgram(this.gradProg);
    gl.uniform2f(gl.getUniformLocation(this.gradProg, "uTexel"), tx, ty);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.pressure.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.gradProg, "uPressure"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.gradProg, "uVelocity"), 1);
    this.drawTo(this.velocity.write);
    this.velocity.swap();

    // 7. Advect Velocity
    gl.useProgram(this.advProg);
    gl.uniform2f(gl.getUniformLocation(this.advProg, "uTexel"), tx, ty);
    gl.uniform1f(gl.getUniformLocation(this.advProg, "uDt"), dt);
    gl.uniform1f(gl.getUniformLocation(this.advProg, "uDissipation"), 0.92);
    gl.uniform1f(gl.getUniformLocation(this.advProg, "uEncodeBias"), 1.0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.advProg, "uVelocity"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.advProg, "uSource"), 1);
    this.drawTo(this.velocity.write);
    this.velocity.swap();

    // 8. Advect Dye (high-res rolling EXCEL cosmic colors!)
    gl.uniform2f(gl.getUniformLocation(this.advProg, "uTexel"), 1 / this.dye.w, 1 / this.dye.h);
    gl.uniform1f(gl.getUniformLocation(this.advProg, "uDissipation"), 0.016);
    gl.uniform1f(gl.getUniformLocation(this.advProg, "uEncodeBias"), 0.0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.dye.read.tex);
    this.drawTo(this.dye.write);
    this.dye.swap();

    // 9. Advect identity UV warp field (moves the ACTUAL procedural floor veins & clouds!)
    gl.useProgram(this.warpProg);
    gl.uniform2f(gl.getUniformLocation(this.warpProg, "uTexel"), 1 / this.warp.w, 1 / this.warp.h);
    gl.uniform1f(gl.getUniformLocation(this.warpProg, "uDt"), dt);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.warpProg, "uVelocity"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.warp.read.tex);
    gl.uniform1i(gl.getUniformLocation(this.warpProg, "uWarp"), 1);
    this.drawTo(this.warp.write);
    this.warp.swap();
  }

  public destroy() {
    const gl = this.gl;
    for (const f of [
      this.velocity.read,
      this.velocity.write,
      this.dye.read,
      this.dye.write,
      this.warp.read,
      this.warp.write,
      this.pressure.read,
      this.pressure.write,
      this.curl,
      this.divergence,
    ]) {
      gl.deleteFramebuffer(f.fbo);
      gl.deleteTexture(f.tex);
    }
    for (const p of [
      this.splatProg,
      this.curlProg,
      this.vortProg,
      this.divProg,
      this.clearProg,
      this.pressProg,
      this.gradProg,
      this.advProg,
      this.warpProg,
    ]) {
      gl.deleteProgram(p);
    }
  }
}
