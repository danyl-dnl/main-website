import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, "public/sequence");
const width = 960, height = 540, count = 60;
const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

async function reference(name) {
  const { data, info } = await sharp(path.join(root, "design", `mockup-${name}.jpeg`))
    .resize(width, height, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // Remove the reference's baked UI for these temporary frames. Interpolate
  // across the bar and cue, feathering the repair into the surrounding art.
  const source = Buffer.from(data);
  const sx = width / 1600, sy = height / 900;
  const pixel = (x, y, c) => source[(Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))) * 3 + c];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const X = x / sx, Y = y / sy;
    const bar = smooth(205, 230, X) * (1 - smooth(1370, 1395, X)) * smooth(24, 35, Y) * (1 - smooth(96, 112, Y));
    const cue = smooth(675, 705, X) * (1 - smooth(895, 925, X)) * smooth(755, 775, Y) * (1 - smooth(880, 895, Y));
    for (let c = 0; c < 3; c++) {
      const t = Math.max(0, Math.min(1, (Y - 24) / 88));
      const barFill = pixel(x, Math.round(24 * sy), c) * (1 - t) + pixel(x, Math.round(112 * sy), c) * t;
      const u = Math.max(0, Math.min(1, (X - 675) / 250));
      const cueFill = pixel(Math.round(675 * sx), y, c) * (1 - u) + pixel(Math.round(925 * sx), y, c) * u;
      const i = (y * width + x) * 3 + c;
      data[i] = Math.round((data[i] * (1 - bar) + barFill * bar) * (1 - cue) + cueFill * cue);
    }
  }
  return { data, width: info.width, height: info.height };
}

const [start, end] = await Promise.all([reference("start"), reference("end")]);
for (const set of ["desktop", "mobile"]) await mkdir(path.join(output, set), { recursive: true });

for (let i = 0; i < count; i++) {
  const p = i / (count - 1), t = p * p * (3 - 2 * p);
  const a = await sharp(start.data, { raw: { width, height, channels: 3 } })
    .resize(width + 20, height + 12).extract({ left: 10, top: 6, width, height }).raw().toBuffer();
  const zoom = Math.round(12 * (1 - p));
  const b = await sharp(end.data, { raw: { width, height, channels: 3 } })
    .resize(width + 2 * zoom, height + 2 * Math.round(zoom * height / width))
    .extract({ left: zoom, top: Math.round(zoom * height / width), width, height }).raw().toBuffer();
  const mixed = Buffer.alloc(a.length);
  for (let k = 0; k < mixed.length; k++) mixed[k] = Math.round(a[k] * (1 - t) + b[k] * t);
  const frame = String(i + 1).padStart(4, "0") + ".webp";
  await sharp(mixed, { raw: { width, height, channels: 3 } }).webp({ quality: 52, effort: 5 })
    .toFile(path.join(output, "desktop", "frame-" + frame));
  const mobileFrame = i === count - 2 ? end.data : mixed;
  if (i % 2 === 0) await sharp(mobileFrame, { raw: { width, height, channels: 3 } }).resize(480, 270)
    .webp({ quality: 48, effort: 5 }).toFile(path.join(output, "mobile", `frame-${String(i / 2 + 1).padStart(4, "0")}.webp`));
}
await writeFile(path.join(output, "manifest.json"), JSON.stringify({
  desktop: { count, width, height }, mobile: { count: 30, width: 480, height: 270 },
}, null, 2) + "\n");
console.log("Generated placeholder sequence in public/sequence");
