import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nested = path.join(root, "docs/assets/logo-bar-resto/logo-bar-resto");
const outDir = path.join(root, "public");
const docsDir = path.join(root, "docs/assets/logo");
const sourceJpg = path.join(root, "docs/assets/logo-source.jpg");
mkdirSync(outDir, { recursive: true });
mkdirSync(docsDir, { recursive: true });

function contrastRatio(fg, bg) {
  const L = (c) => {
    const s = [c.r, c.g, c.b].map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
  };
  const a = L(fg);
  const b = L(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function iconOnPaper(lightPng, size, radius = 0) {
  const paper = { r: 0xf6, g: 0xf3, b: 0xee, alpha: 1 };
  const pad = Math.round(size * 0.14);
  const mark = await sharp(lightPng)
    .resize({ width: size - pad * 2, height: size - pad * 2, fit: "inside" })
    .png()
    .toBuffer();
  const markMeta = await sharp(mark).metadata();
  let base = sharp({
    create: { width: size, height: size, channels: 4, background: paper },
  }).composite([
    {
      input: mark,
      left: Math.round((size - markMeta.width) / 2),
      top: Math.round((size - markMeta.height) / 2),
    },
  ]);
  if (radius > 0) {
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`
    );
    base = base.composite([{ input: svg, blend: "dest-in" }]);
  }
  return base.png().toBuffer();
}

async function main() {
  const lightSrc = path.join(nested, "logo-bar-resto.png");
  const darkSrc = path.join(nested, "logo-bar-resto-dark.png");
  if (!existsSync(lightSrc) || !existsSync(darkSrc)) {
    throw new Error("Logos transparents introuvables dans docs/assets/logo-bar-resto/");
  }

  // Recréer logo-source.jpg (fond blanc) à partir du PNG clair, pour le chemin attendu.
  const lightRaw = await sharp(lightSrc).trim({ threshold: 1 }).png().toBuffer();
  const darkRaw = await sharp(darkSrc).trim({ threshold: 1 }).png().toBuffer();
  const trimmed = await sharp(lightRaw).metadata();
  const pad = 48;
  const sourceOnWhite = await sharp({
    create: {
      width: trimmed.width + pad * 2,
      height: trimmed.height + pad * 2,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .composite([{ input: lightRaw, left: pad, top: pad }])
    .jpeg({ quality: 95, mozjpeg: true })
    .toFile(sourceJpg);
  console.log(`logo-source.jpg ${sourceOnWhite.width}×${sourceOnWhite.height}`);

  const logoH = 160;
  const lightPng = await sharp(lightRaw).resize({ height: logoH, fit: "inside" }).png().toBuffer();
  const darkPng = await sharp(darkRaw).resize({ height: logoH, fit: "inside" }).png().toBuffer();
  const lightWebp = await sharp(lightPng).webp({ quality: 92 }).toBuffer();
  const darkWebp = await sharp(darkPng).webp({ quality: 92 }).toBuffer();

  const favicon32 = await iconOnPaper(lightRaw, 32);
  const apple180 = await iconOnPaper(lightRaw, 180, 36);
  const icon192 = await iconOnPaper(lightRaw, 192, 40);
  const icon512 = await iconOnPaper(lightRaw, 512, 96);

  const ogBg = await sharp({
    create: { width: 1200, height: 630, channels: 3, background: { r: 0xf6, g: 0xf3, b: 0xee } },
  })
    .png()
    .toBuffer();
  const ogLogo = await sharp(lightRaw).resize({ height: 360, fit: "inside" }).png().toBuffer();
  const ogLogoMeta = await sharp(ogLogo).metadata();
  const ogSvg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
      <text x="600" y="560" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="40" fill="#15130F">Bar Resto · Lomé</text>
    </svg>
  `);
  const ogImage = await sharp(ogBg)
    .composite([
      {
        input: ogLogo,
        left: Math.round((1200 - ogLogoMeta.width) / 2),
        top: Math.round((630 - ogLogoMeta.height) / 2) - 36,
      },
      { input: ogSvg, top: 0, left: 0 },
    ])
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();

  const writes = [
    ["logo-bar-resto.png", lightPng],
    ["logo-bar-resto.webp", lightWebp],
    ["logo-bar-resto-dark.png", darkPng],
    ["logo-bar-resto-dark.webp", darkWebp],
    ["favicon-32.png", favicon32],
    ["apple-touch-icon.png", apple180],
    ["icon-192.png", icon192],
    ["icon-512.png", icon512],
    ["og-image.jpg", ogImage],
  ];

  for (const [name, buf] of writes) {
    await sharp(buf).toFile(path.join(outDir, name));
    await sharp(buf).toFile(path.join(docsDir, name));
    const m = await sharp(buf).metadata();
    console.log(`wrote ${name} ${m.width}×${m.height}`);
  }

  // Accent orange du logo (~#E86A1A clair, #F08A3A sombre) + ratios AA
  const orange = { r: 0xe8, g: 0x6a, b: 0x1a };
  const orangeLight = { r: 0xf0, g: 0x8a, b: 0x3a };
  const paper = { r: 0xf6, g: 0xf3, b: 0xee };
  const ink = { r: 0x15, g: 0x13, b: 0x0f };
  const darkBg = { r: 0x12, g: 0x11, b: 0x10 };
  const darkText = { r: 0xf2, g: 0xef, b: 0xe9 };
  console.log(
    JSON.stringify(
      {
        orangeHex: "#E86A1A",
        orangeDarkHex: "#F08A3A",
        aa: {
          // Texte / icônes : besoin ≥ 4.5 (AA normal) ou ≥ 3 (gros texte / UI)
          inkOnOrange: +contrastRatio(ink, orange).toFixed(2),
          orangeOnPaper: +contrastRatio(orange, paper).toFixed(2),
          paperOnOrange: +contrastRatio(paper, orange).toFixed(2),
          darkBgOnOrangeLight: +contrastRatio(darkBg, orangeLight).toFixed(2),
          orangeLightOnDarkBg: +contrastRatio(orangeLight, darkBg).toFixed(2),
          darkTextOnOrangeLight: +contrastRatio(darkText, orangeLight).toFixed(2),
        },
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
