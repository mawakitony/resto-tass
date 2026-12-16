import { mkdirSync } from "node:fs";
import sharp from "sharp";

mkdirSync("docs/assets/previews", { recursive: true });

async function header(bg, logoPath, textColor, out) {
  const logo = await sharp(logoPath).resize({ height: 56, fit: "inside" }).png().toBuffer();
  const lm = await sharp(logo).metadata();
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="120">
    <rect width="1280" height="120" fill="${bg}"/>
    <text x="${40 + lm.width + 14}" y="68" font-family="Segoe UI, sans-serif" font-size="22" font-weight="600" fill="${textColor}">Bar Resto</text>
    <rect x="420" y="34" width="440" height="52" rx="26" fill="none" stroke="${textColor}" stroke-opacity="0.18"/>
    <text x="640" y="66" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="14" fill="${textColor}" fill-opacity="0.85">Carte · Événements · Espace de fêtes · Galerie · Contact</text>
    <rect x="1100" y="36" width="140" height="48" rx="24" fill="#0D7251"/>
    <text x="1170" y="66" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="14" font-weight="600" fill="#F6F3EE">Réserver</text>
  </svg>`);
  await sharp(svg)
    .composite([{ input: logo, left: 40, top: Math.round((120 - lm.height) / 2) }])
    .png()
    .toFile(out);
  console.log(out);
}

await header("#F6F3EE", "public/logo-bar-resto.png", "#15130F", "docs/assets/previews/header-clair.png");
await header("#121110", "public/logo-bar-resto-dark.png", "#F2EFE9", "docs/assets/previews/header-sombre.png");
