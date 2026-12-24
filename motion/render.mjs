import { createServer } from "node:http";
import { copyFileSync, createReadStream, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const motion = path.join(root, "motion");
const out = path.join(motion, "out");
const scenes = path.join(root, "docs/assets/hero-scenes");

for (let i = 1; i <= 5; i += 1) {
  const file = path.join(scenes, `scene-${i}.png`);
  if (!existsSync(file)) {
    console.error(`Image manquante : docs/assets/hero-scenes/scene-${i}.png`);
    process.exit(1);
  }
}

const logoCandidates = [
  path.join(root, "docs/assets/logo-bar-resto/logo-bar-resto-dark.webp"),
  path.join(root, "docs/assets/logo-bar-resto/logo-bar-resto/logo-bar-resto-dark.webp"),
  path.join(root, "docs/assets/logo/logo-bar-resto-dark.png"),
];
const logo = logoCandidates.find((file) => existsSync(file));
if (!logo) {
  console.error("Logo sombre introuvable.");
  process.exit(1);
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function send(res, file) {
  if (!existsSync(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
}

const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/" || url.pathname === "/index.html") return send(res, path.join(motion, "index.html"));
  if (url.pathname === "/scene.js") return send(res, path.join(motion, "scene.js"));
  if (url.pathname === "/gsap.min.js") return send(res, path.join(root, "node_modules/gsap/dist/gsap.min.js"));
  if (url.pathname === "/fonts/geist-latin-700-normal.woff2") {
    return send(res, path.join(root, "node_modules/@fontsource/geist/files/geist-latin-700-normal.woff2"));
  }
  if (url.pathname === "/logo-dark.webp") return send(res, logo);
  const scene = url.pathname.match(/^\/scenes\/scene-([1-5])\.png$/);
  if (scene) return send(res, path.join(scenes, `scene-${scene[1]}.png`));
  res.writeHead(404);
  res.end();
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")}`);
}

async function capture(name, mode, width, height) {
  const dir = path.join(out, name);
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.clock.install({ time: 0 });
  await page.goto(`http://127.0.0.1:${port}/?mode=${mode}&w=${width}&h=${height}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__heroMotion && [...document.images].every((img) => img.complete && img.naturalWidth > 0));
  await page.evaluate(() => document.fonts.ready);
  const duration = await page.evaluate(() => window.__heroMotion.duration);
  const frames = Math.round(duration * 30);
  for (let i = 0; i < frames; i += 1) {
    if (i > 0) await page.clock.runFor(1000 / 30);
    await page.evaluate((time) => window.__heroMotion.seek(time), i / 30);
    await page.waitForFunction(() => [...document.images].every((img) => img.complete && img.naturalWidth > 0));
    await page.screenshot({ path: path.join(dir, `f-${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 });
  }
  await browser.close();
  console.log(`CAPTURE ${name} ${frames} images, ${duration.toFixed(2)} s`);
  return { dir, frames, duration };
}

function encodeHero(framesDir, dest, width, height, crf) {
  run("ffmpeg", [
    "-y",
    "-framerate", "30",
    "-i", path.join(framesDir, "f-%04d.jpg"),
    "-vf", `scale=${width}:${height}:flags=lanczos`,
    "-c:v", "libx264",
    "-preset", "slow",
    "-crf", String(crf),
    "-pix_fmt", "yuv420p",
    "-an",
    "-movflags", "+faststart",
    dest,
  ]);
}

const hero = await capture("hero", "hero", 720, 900);
const hero720 = path.join(out, "hero-720.mp4");
encodeHero(hero.dir, hero720, 720, 900, 28);
const hero540 = path.join(out, "hero-540.mp4");
/* H.264 exige des dimensions paires : 540×676, le cadre du site reste en 4:5. */
encodeHero(hero.dir, hero540, 540, 676, 28);

const social = await capture("social", "social", 1080, 1920);
const socialMp4 = path.join(out, "social-1080x1920.mp4");
run("ffmpeg", [
  "-y",
  "-framerate", "30",
  "-i", path.join(social.dir, "f-%04d.jpg"),
  "-c:v", "libx264",
  "-preset", "slow",
  "-crf", "26",
  "-pix_fmt", "yuv420p",
  "-an",
  "-movflags", "+faststart",
  socialMp4,
]);

const first = path.join(hero.dir, "f-0000.jpg");
await sharp(first).resize(600, 750).webp({ quality: 78 }).toFile(path.join(out, "hero-poster-600.webp"));
await sharp(first).resize(1200, 1500).webp({ quality: 80 }).toFile(path.join(out, "hero-poster-1200.webp"));

const webm = path.join(out, "hero-720.webm");
const av1 = spawnSync("ffmpeg", [
  "-y",
  "-framerate", "30",
  "-i", path.join(hero.dir, "f-%04d.jpg"),
  "-c:v", "libsvtav1",
  "-crf", "36",
  "-preset", "6",
  "-pix_fmt", "yuv420p",
  "-an",
  webm,
], { encoding: "utf8" });
if (av1.status !== 0) console.log("AV1 indisponible, WebM non produit.");

const picks = [
  ["hero", hero.dir, [36, 108, 246, hero.frames - 1]],
  ["social", social.dir, [48, 156, 336, social.frames - 12]],
];
for (const [label, dir, indexes] of picks) {
  indexes.forEach((index, n) => {
    const src = path.join(dir, `f-${String(index).padStart(4, "0")}.jpg`);
    copyFileSync(src, path.join(out, `extrait-${label}-${n + 1}.jpg`));
  });
}

function size(file) {
  return existsSync(file) ? statSync(file).size : 0;
}
const report = {
  hero720: size(hero720),
  hero540: size(hero540),
  social: size(socialMp4),
  webm: size(webm),
  poster600: size(path.join(out, "hero-poster-600.webp")),
  poster1200: size(path.join(out, "hero-poster-1200.webp")),
  heroDuration: hero.duration,
  socialDuration: social.duration,
};
writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

server.close();
