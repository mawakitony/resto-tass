import { mkdirSync } from "node:fs";
import sharp from "sharp";

mkdirSync("public", { recursive: true });
mkdirSync("docs/assets/logo", { recursive: true });

const DARK_INK = { r: 0xf2, g: 0xef, b: 0xe9 };
const lightIcon = "docs/assets/logo-bar-resto/logo-bar-resto/icon-512.png";

async function toDark(pngBuffer) {
  const { data, info } = await sharp(pngBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] < 8) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max ? (max - min) / max : 0;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (sat < 0.22 && lum < 100) {
      data[i] = DARK_INK.r;
      data[i + 1] = DARK_INK.g;
      data[i + 2] = DARK_INK.b;
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).png().toBuffer();
}

async function writeSizes(buf, base) {
  const trimmed = await sharp(buf).trim({ threshold: 4 }).png().toBuffer();
  for (const [suffix, h] of [
    ["", 40],
    ["@2x", 80],
  ]) {
    const png = await sharp(trimmed).resize({ height: h, fit: "inside" }).png().toBuffer();
    const webp = await sharp(png).webp({ quality: 92 }).toBuffer();
    await sharp(png).toFile(`public/${base}${suffix}.png`);
    await sharp(webp).toFile(`public/${base}${suffix}.webp`);
    await sharp(png).toFile(`docs/assets/logo/${base}${suffix}.png`);
    await sharp(webp).toFile(`docs/assets/logo/${base}${suffix}.webp`);
  }
  return trimmed;
}

const lightRaw = await sharp(lightIcon).png().toBuffer();
const darkRaw = await toDark(lightRaw);
const light = await writeSizes(lightRaw, "mark-bar-resto");
const dark = await writeSizes(darkRaw, "mark-bar-resto-dark");

async function favicon(mark, size, radius = 0) {
  const pad = Math.round(size * 0.18);
  const inner = await sharp(mark)
    .resize({ width: size - pad * 2, height: size - pad * 2, fit: "inside" })
    .png()
    .toBuffer();
  const meta = await sharp(inner).metadata();
  let base = sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0xf6, g: 0xf3, b: 0xee, alpha: 1 } },
  }).composite([
    {
      input: inner,
      left: Math.round((size - meta.width) / 2),
      top: Math.round((size - meta.height) / 2),
    },
  ]);
  if (radius) {
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`
    );
    base = base.composite([{ input: mask, blend: "dest-in" }]);
  }
  return base.png().toBuffer();
}

await sharp(await favicon(light, 32)).toFile("public/favicon-32.png");
await sharp(await favicon(light, 180, 36)).toFile("public/apple-touch-icon.png");
await sharp(await favicon(light, 192, 40)).toFile("public/icon-192.png");
await sharp(await favicon(light, 512, 96)).toFile("public/icon-512.png");

// Logos complets footer (≥ 160 px de large)
for (const [src, name] of [
  ["docs/assets/logo-bar-resto/logo-bar-resto/logo-bar-resto.png", "logo-bar-resto"],
  ["docs/assets/logo-bar-resto/logo-bar-resto/logo-bar-resto-dark.png", "logo-bar-resto-dark"],
]) {
  const resized = await sharp(src).resize({ width: 200, fit: "inside" }).png().toBuffer();
  const webp = await sharp(resized).webp({ quality: 92 }).toBuffer();
  await sharp(resized).toFile(`public/${name}.png`);
  await sharp(webp).toFile(`public/${name}.webp`);
}

console.log("marks + logos footer OK");
