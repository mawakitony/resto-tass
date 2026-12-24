/**
 * sitemap.xml et robots.txt écrits dans dist au build.
 * Les fiches d'événements publiés sont lues via l'API REST publique.
 * Si Supabase ne répond pas, le sitemap garde les pages publiques.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const TIMEOUT_MS = 8000;
const PUBLIC_PATHS = [
  "/",
  "/carte",
  "/reserver",
  "/evenements",
  "/espace-de-fetes",
  "/galerie",
  "/contact",
  "/avis",
  "/mentions-legales",
  "/politique-de-confidentialite",
];

function xmlEscape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function publicOrigin(env = {}) {
  const configured = String(env.VITE_SITE_URL || process.env.VITE_SITE_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  const production = String(env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "").replace(
    /\/$/,
    ""
  );
  if (production) return production.startsWith("http") ? production : `https://${production}`;
  return "https://resto-tass.vercel.app";
}

async function publishedEventSlugs(env) {
  const base = String(env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY absents");
  const params = new URLSearchParams({
    select: "slug",
    is_published: "eq.true",
    order: "starts_at.asc",
  });
  const response = await fetch(`${base}/rest/v1/events?${params}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`events: http ${response.status}`);
  const rows = await response.json();
  return (Array.isArray(rows) ? rows : [])
    .map((row) => String(row?.slug || "").trim())
    .filter((slug) => slug && !slug.includes("/") && !slug.includes(".."));
}

export async function collectSitemapPaths(env) {
  const paths = [...PUBLIC_PATHS];
  try {
    const slugs = await publishedEventSlugs(env);
    for (const slug of slugs) paths.push(`/evenements/${slug}`);
    return { paths, error: null };
  } catch (error) {
    return { paths, error: error?.message || String(error) };
  }
}

export function renderSitemap(origin, paths) {
  const urls = paths
    .map((item) => {
      const loc = item === "/" ? `${origin}/` : `${origin}${item}`;
      return `  <url>\n    <loc>${xmlEscape(loc)}</loc>\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function renderRobots(origin) {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /connexion",
    "Disallow: /reinitialiser-mot-de-passe",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

export function seoFilesPlugin() {
  let env = {};
  let outDir = "dist";
  let logger = console;
  let command = "build";

  return {
    name: "resto-seo-files",
    configResolved(config) {
      env = config.env;
      outDir = config.build.outDir;
      logger = config.logger;
      command = config.command;
    },
    async closeBundle() {
      if (command !== "build") return;
      const origin = publicOrigin(env);
      const { paths, error } = await collectSitemapPaths(env);
      if (error) logger.warn(`[seo] événements indisponibles (${error}) : sitemap sans fiches.`);
      else logger.info(`[seo] sitemap ${paths.length} URL`);
      const dir = path.resolve(outDir);
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, "sitemap.xml"), renderSitemap(origin, paths), "utf8");
      await writeFile(path.join(dir, "robots.txt"), renderRobots(origin), "utf8");
    },
  };
}
