// Bake a lighting-only floor texture from the reference. Run from the repo root.
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const reference = fileURLToPath(new URL("../design/mockup-start.jpeg", import.meta.url));
const output = fileURLToPath(new URL("../src/app/assets/floor-light-map.webp", import.meta.url));
const W = 320, H = 180, scale = 5;
const { data } = await sharp(reference).resize(1600, 900, { fit: "fill" })
  .resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });

function rgbToLab(r, g, b) {
  const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  r = linear(r); g = linear(g); b = linear(b);
  const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const x = f((0.4124564*r + 0.3575761*g + 0.1804375*b) / 0.95047);
  const y = f(0.2126729*r + 0.7151522*g + 0.0721750*b);
  const z = f((0.0193339*r + 0.119192*g + 0.9503041*b) / 1.08883);
  return [116*y - 16, 500*(x-y), 200*(y-z)];
}

function labToRgb(L, a, b) {
  const fy = (L + 16) / 116;
  const f = t => t > 6/29 ? t*t*t : (116*t - 16) / (24389/27);
  const x = f(fy + a/500) * 0.95047, y = f(fy), z = f(fy - b/200) * 1.08883;
  const encode = t => Math.round(255 * Math.max(0, Math.min(1, t <= 0.0031308 ? 12.92*t : 1.055*Math.pow(t, 1/2.4)-0.055)));
  return [encode(3.2404542*x-1.5371385*y-0.4985314*z),
    encode(-0.969266*x+1.8760108*y+0.041556*z),
    encode(0.0556434*x-0.2040259*y+1.0572252*z)];
}

const count = W * H;
const channels = Array.from({ length: 3 }, () => new Float64Array(count));
const mask = new Uint8Array(count);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y*W+x, k = i*3;
  const lab = rgbToLab(data[k], data[k+1], data[k+2]);
  for (let c=0; c<3; c++) channels[c][i] = lab[c];
  // Exclude the hanging word and beam from the floor reconstruction.
  mask[i] = +(y*scale >= 540 && y*scale <= 682 && x*scale >= 490 && x*scale <= 1140);
}

function blur(src, sigma) {
  const radius = Math.ceil(sigma * 3);
  const weights = Array.from({length: radius*2+1}, (_,i) => Math.exp(-0.5*((i-radius)/sigma)**2));
  const sum = weights.reduce((a,b)=>a+b,0);
  const tmp = new Float64Array(count), dst = new Float64Array(count);
  for (let y=0;y<H;y++) for(let x=0;x<W;x++) {
    let v=0;
    for(let k=-radius;k<=radius;k++) v += src[y*W+Math.max(0,Math.min(W-1,x+k))]*weights[k+radius];
    tmp[y*W+x]=v/sum;
  }
  for (let y=0;y<H;y++) for(let x=0;x<W;x++) {
    let v=0;
    for(let k=-radius;k<=radius;k++) v += tmp[Math.max(0,Math.min(H-1,y+k))*W+x]*weights[k+radius];
    dst[y*W+x]=v/sum;
  }
  return dst;
}

// The 65px-radius percentile rejects dark shadow strokes. Masked pixels
// never enter the percentile, preventing bright letters from leaking in.
const light = new Float64Array(count);
const smoothLight = blur(channels[0], 8);
for (let y=0;y<H;y++) for(let x=0;x<W;x++) {
  const i=y*W+x;
  if (y*scale < 540 || mask[i]) continue;
  const values=[];
  // Detrend the window before taking its percentile. Otherwise a steep
  // light gradient biases the result toward the brighter side of the pool.
  const gx=(smoothLight[y*W+Math.min(W-1,x+3)]-smoothLight[y*W+Math.max(0,x-3)])/6;
  const gy=(smoothLight[Math.min(H-1,y+3)*W+x]-smoothLight[Math.max(0,y-3)*W+x])/6;
  for(let dy=-13;dy<=13;dy++) for(let dx=-13;dx<=13;dx++) {
    const xx=x+dx, yy=y+dy;
    if(dx*dx+dy*dy>169 || xx<0 || xx>=W || yy<108 || yy>=H || mask[yy*W+xx]) continue;
    values.push(channels[0][yy*W+xx] - gx*dx - gy*dy);
  }
  values.sort((a,b)=>a-b);
  light[i]=values[Math.floor((values.length-1)*0.85)] ?? 0;
}

// Harmonic extension fills the excluded area from surrounding floor.
// A soft central prior extrapolates the pool beneath the obscuring letters.
const chroma = [blur(channels[1], 8), blur(channels[2], 8)];
const fields = [light, ...chroma];
const priors = [70, 31, 6];
for(let c=0;c<3;c++) {
  const field=fields[c];
  for(let y=108;y<H;y++) for(let x=0;x<W;x++) if(mask[y*W+x]) {
    const dx=(x*scale-807)/260, dy=(y*scale-650)/200;
    field[y*W+x]=priors[c]*Math.exp(-0.30*(dx*dx+dy*dy));
  }
  for(let iter=0;iter<500;iter++) {
    const next=field.slice();
    for(let y=109;y<H-1;y++) for(let x=1;x<W-1;x++) if(mask[y*W+x]) {
      const i=y*W+x;
      const dx=(x*scale-807)/95, dy=(y*scale-620)/65;
      const anchor=0.035*Math.exp(-dx*dx-dy*dy);
      next[i]=((field[i-1]+field[i+1]+field[i-W]+field[i+W])*0.25+anchor*priors[c])/(1+anchor);
    }
    field.set(next);
  }
}
// The obscured centre is a smooth projected light profile, not a flat
// interpolation between the bright lower boundary and the dark upper one.
for(let y=108;y<=136;y++) for(let x=98;x<=228;x++) {
  const i=y*W+x;
  const edge=Math.min(x*scale-490,1140-x*scale,y*scale-540,682-y*scale);
  const t=Math.max(0,Math.min(1,edge/50));
  const blend=t*t*(3-2*t);
  const dx=(x*scale-807)/235, dy=(y*scale-650)/190;
  const level=69*Math.exp(-0.95*dx*dx-0.70*dy*dy);
  const chromaScale=Math.pow(level/69,0.35);
  const model=[level,32*chromaScale,6*chromaScale];
  for(let c=0;c<3;c++) fields[c][i]=fields[c][i]*(1-blend)+model[c]*blend;
}
const L = blur(light, 5);
const a = blur(chroma[0], 3), b = blur(chroma[1], 3);
const pixels = Buffer.alloc(count*3);
const smooth = (lo,hi,v) => {const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo))); return t*t*(3-2*t)};
for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
  const i=y*W+x;
  // Fade all boundaries to black, including the upper boundary.
  const edgeFade=smooth(0,90,x*scale)*smooth(0,90,(W-1-x)*scale);
  // Above the obscured pool, extrapolate the 610px profile with a Gaussian.
  // This extends the light into darkness without a horizontal crop.
  const anchorRow=122;
  const upper=y<anchorRow ? Math.exp(-1.5*((anchorRow-y)*scale/105)**2) : 1;
  const sample=y<anchorRow ? anchorRow*W+x : i;
  const fade=upper*edgeFade;
  const rgb=labToRgb(L[sample]*fade,a[sample]*fade,b[sample]*fade);
  pixels.set(rgb,i*3);
}
await sharp(pixels,{raw:{width:W,height:H,channels:3}}).resize(256,144,{fit:"fill"})
  .webp({lossless:true, effort:6}).toFile(output);
console.log(`Wrote ${output}`);
