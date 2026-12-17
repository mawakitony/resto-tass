/**
 * Calcule size-adjust / ascent-override / descent-override des polices de repli
 * (Arial, Roboto, Georgia…) pour qu'elles occupent la même place que Geist / Fraunces.
 * Usage: node scripts/font-metrics.mjs
 */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { join } from "node:path";
import fr from "../src/i18n/fr.js";

const FONTS = "node_modules/@fontsource";
const SYS = process.env.FONTS_DIR || "C:\\Windows\\Fonts";

function tables(buffer) {
  const out = {};
  const signature = buffer.toString("ascii", 0, 4);
  if (signature === "wOFF") {
    const count = buffer.readUInt16BE(12);
    for (let i = 0; i < count; i += 1) {
      const at = 44 + i * 20;
      const tag = buffer.toString("ascii", at, at + 4);
      const offset = buffer.readUInt32BE(at + 4);
      const comp = buffer.readUInt32BE(at + 8);
      const orig = buffer.readUInt32BE(at + 12);
      const raw = buffer.subarray(offset, offset + comp);
      out[tag] = comp < orig ? inflateSync(raw) : raw;
    }
    return out;
  }
  const count = buffer.readUInt16BE(4);
  for (let i = 0; i < count; i += 1) {
    const at = 12 + i * 16;
    const tag = buffer.toString("ascii", at, at + 4);
    const offset = buffer.readUInt32BE(at + 8);
    const length = buffer.readUInt32BE(at + 12);
    out[tag] = buffer.subarray(offset, offset + length);
  }
  return out;
}

function cmap(table) {
  const map = new Map();
  const count = table.readUInt16BE(2);
  let best = null;
  for (let i = 0; i < count; i += 1) {
    const platform = table.readUInt16BE(4 + i * 8);
    const encoding = table.readUInt16BE(6 + i * 8);
    const offset = table.readUInt32BE(8 + i * 8);
    const format = table.readUInt16BE(offset);
    if (format === 12) best = { offset, format };
    else if (format === 4 && (platform === 3 || platform === 0) && !best) best = { offset, format, encoding };
  }
  const { offset, format } = best;
  if (format === 12) {
    const groups = table.readUInt32BE(offset + 12);
    for (let g = 0; g < groups; g += 1) {
      const at = offset + 16 + g * 12;
      const start = table.readUInt32BE(at);
      const end = table.readUInt32BE(at + 4);
      const glyph = table.readUInt32BE(at + 8);
      for (let c = start; c <= end && c < 0x3000; c += 1) map.set(c, glyph + c - start);
    }
    return map;
  }
  const segX2 = table.readUInt16BE(offset + 6);
  const ends = offset + 14;
  const starts = ends + segX2 + 2;
  const deltas = starts + segX2;
  const ranges = deltas + segX2;
  for (let s = 0; s < segX2 / 2; s += 1) {
    const end = table.readUInt16BE(ends + s * 2);
    const start = table.readUInt16BE(starts + s * 2);
    const delta = table.readInt16BE(deltas + s * 2);
    const rangeAt = ranges + s * 2;
    const range = table.readUInt16BE(rangeAt);
    for (let c = start; c <= end && c !== 0xffff; c += 1) {
      let glyph;
      if (range === 0) glyph = (c + delta) & 0xffff;
      else {
        const at = rangeAt + range + (c - start) * 2;
        glyph = table.readUInt16BE(at);
        if (glyph) glyph = (glyph + delta) & 0xffff;
      }
      map.set(c, glyph);
    }
  }
  return map;
}

function load(path) {
  const t = tables(readFileSync(path));
  const upm = t.head.readUInt16BE(18);
  const hhea = {
    ascent: t.hhea.readInt16BE(4),
    descent: t.hhea.readInt16BE(6),
    lineGap: t.hhea.readInt16BE(8),
  };
  const metrics = t.hhea.readUInt16BE(34);
  const os2 = {
    useTypo: Boolean(t["OS/2"].readUInt16BE(62) & 0x80),
    typoAscent: t["OS/2"].readInt16BE(68),
    typoDescent: t["OS/2"].readInt16BE(70),
    typoLineGap: t["OS/2"].readInt16BE(72),
    winAscent: t["OS/2"].readUInt16BE(74),
    winDescent: t["OS/2"].readUInt16BE(76),
  };
  const glyphs = cmap(t.cmap);
  const advance = (code) => {
    const glyph = glyphs.get(code);
    if (glyph == null) return null;
    const index = Math.min(glyph, metrics - 1);
    return t.hmtx.readUInt16BE(index * 4);
  };
  return { path, upm, hhea, os2, advance };
}

function width(font, text) {
  let total = 0;
  for (const char of text) {
    const value = font.advance(char.codePointAt(0));
    total += value == null ? font.upm * 0.5 : value;
  }
  return total / font.upm;
}

function strings(node, out = []) {
  if (typeof node === "string") out.push(node.replace(/\{\w+\}|\*/g, ""));
  else if (node && typeof node === "object") Object.values(node).forEach((value) => strings(value, out));
  return out;
}

const corpus = strings(fr).join(" ");
const h1 = "Manger, boire et sous le même toit.";
const h1Italic = "fêter,";

function pct(value) {
  return `${(value * 100).toFixed(2)}%`;
}

function report(label, web, fallback, sample) {
  const ratio = width(web, sample) / width(fallback, sample);
  const ascent = web.hhea.ascent / web.upm;
  const descent = Math.abs(web.hhea.descent) / web.upm;
  const gap = web.hhea.lineGap / web.upm;
  console.log(`\n${label}`);
  console.log(`  web hhea ${web.hhea.ascent}/${web.hhea.descent}/${web.hhea.lineGap} upm ${web.upm} · win ${web.os2.winAscent}/${web.os2.winDescent} · typo ${web.os2.typoAscent}/${web.os2.typoDescent}/${web.os2.typoLineGap} useTypo=${web.os2.useTypo}`);
  console.log(`  size-adjust: ${pct(ratio)}`);
  console.log(`  ascent-override: ${pct(ascent / ratio)}`);
  console.log(`  descent-override: ${pct(descent / ratio)}`);
  console.log(`  line-gap-override: ${pct(gap / ratio)}`);
}

const geist400 = load(join(FONTS, "geist/files/geist-latin-400-normal.woff"));
const geist600 = load(join(FONTS, "geist/files/geist-latin-600-normal.woff"));
const fraunces = load(join(FONTS, "fraunces/files/fraunces-latin-400-italic.woff"));
const mono = load(join(FONTS, "geist-mono/files/geist-mono-latin-400-normal.woff"));
const arial = load(join(SYS, "arial.ttf"));
const arialBold = load(join(SYS, "arialbd.ttf"));
const roboto = load(join(SYS, "Roboto-Regular.ttf"));
const robotoBold = load(join(SYS, "Roboto-Bold.ttf"));
const georgiaItalic = load(join(SYS, "georgiai.ttf"));
const robotoSlab = load(join(SYS, "RobotoSlab-Regular.ttf"));
const consolas = load(join(SYS, "consola.ttf"));
const courier = load(join(SYS, "cour.ttf"));

report("Geist 400 ← Arial (corpus)", geist400, arial, corpus);
report("Geist 600 ← Arial Bold (corpus)", geist600, arialBold, corpus);
report("Geist 600 ← Arial Bold (H1)", geist600, arialBold, h1);
report("Geist 400 ← Roboto (corpus)", geist400, roboto, corpus);
report("Geist 600 ← Roboto Bold (corpus)", geist600, robotoBold, corpus);
report("Geist 600 ← Roboto Bold (H1)", geist600, robotoBold, h1);
report("Fraunces italic ← Georgia Italic (corpus)", fraunces, georgiaItalic, corpus);
report("Fraunces italic ← Georgia Italic (H1 em)", fraunces, georgiaItalic, h1Italic);
report("Fraunces italic ← Roboto Slab (corpus)", fraunces, robotoSlab, corpus);
report("Geist Mono ← Consolas", mono, consolas, corpus);
report("Geist Mono ← Courier New", mono, courier, corpus);
