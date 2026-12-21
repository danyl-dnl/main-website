import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, writeFile, rm, rename } from "node:fs/promises";
import path from "node:path";

const input = process.argv[2];
if (!input) throw new Error("Usage: node scripts/extract-frames.mjs <input.mp4>");
function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr || command + " failed");
  return result.stdout;
}
run("ffmpeg", ["-version"]);
const probe = JSON.parse(run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", input]));
const stream = probe.streams?.[0];
if (!stream?.width || !stream?.height) throw new Error("No video stream found");
const even = n => Math.max(2, Math.floor(n / 2) * 2);
const scale = Math.min(1, 1920 / stream.width, 1080 / stream.height);
const width = even(stream.width * scale), height = even(stream.height * scale);
const mobileWidth = even(Math.min(1280, width)), mobileHeight = even(height * mobileWidth / width);
const root = path.resolve("public/sequence");
await mkdir(root, { recursive: true });
const staging = await mkdtemp(path.join(root, ".extract-"));
try {
  for (const set of ["desktop", "mobile"]) await mkdir(path.join(staging, set));
  const common = ["-v", "error", "-i", input, "-an", "-c:v", "libwebp", "-compression_level", "6"];
  run("ffmpeg", [...common, "-vf", `scale=${width}:${height}`, "-quality", "78", "-start_number", "1", path.join(staging, "desktop/frame-%04d.webp")]);
  run("ffmpeg", [...common, "-vf", `select=not(mod(n\\,2)),scale=${mobileWidth}:${mobileHeight}`, "-fps_mode", "vfr", "-quality", "72", "-start_number", "1", path.join(staging, "mobile/frame-%04d.webp")]);
  const count = async set => (await readdir(path.join(staging, set))).filter(f => /^frame-\d+\.webp$/.test(f)).length;
  const manifest = {
    desktop: { count: await count("desktop"), width, height },
    mobile: { count: await count("mobile"), width: mobileWidth, height: mobileHeight },
  };
  if (!manifest.desktop.count || !manifest.mobile.count) throw new Error("No frames extracted");
  for (const set of ["desktop", "mobile"]) {
    await rm(path.join(root, set), { recursive: true, force: true });
    await rename(path.join(staging, set), path.join(root, set));
  }
  await writeFile(path.join(root, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(manifest);
} finally {
  await rm(staging, { recursive: true, force: true });
}
