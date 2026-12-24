/**
 * Instantané de démarrage injecté dans index.html (window.__RESTO_BOOTSTRAP__).
 * Il décide, avant toute requête du navigateur, des emplacements du premier écran :
 * bandeau démo, bandeau d'annonce, sections vides jamais insérées.
 *
 * Lit VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (.env, .env.local ou environnement).
 * Usage autonome : node scripts/build-snapshot.mjs  (affiche un résumé, jamais les clés)
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const TIMEOUT_MS = 8000;
const DEMO_TABLES = ["poles", "menu_categories", "menu_items", "events", "gallery_items", "promotions", "packages"];
const SETTINGS_FIELDS = [
  "name",
  "tagline",
  "short_description",
  "phone",
  "whatsapp",
  "address",
  "neighborhood",
  "maps_url",
  "latitude",
  "longitude",
  "opening_hours",
  "social_links",
  "price_range",
  "google_reviews_url",
  "announcement_text",
  "announcement_starts_at",
  "announcement_ends_at",
  "hero_image",
  "logo",
];
const PROMOTION_FIELDS = ["id", "slug", "title", "body", "link_url", "placements", "starts_at", "ends_at"];
const EVENT_FIELDS = [
  "slug",
  "title",
  "subtitle",
  "starts_at",
  "ends_at",
  "venue_label",
  "prix_entree_fcfa",
  "poster",
  "cover_image",
];
const DEV_TTL_MS = 30_000;

/** Repli quand la base est injoignable : aucune place de bandeau réservée. */
export function emptySnapshot() {
  return { demo: false, settings: null, promotions: [], nextEvent: null, featuredItem: null, galleryItems: [], counts: {} };
}

function client(env) {
  const base = String(env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY absents");
  const headers = { apikey: key, Authorization: `Bearer ${key}` };

  async function request(table, query, extraHeaders = {}) {
    const response = await fetch(`${base}/rest/v1/${table}?${query}`, {
      headers: { ...headers, ...extraHeaders },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`${table}: http ${response.status}`);
    return response;
  }

  return {
    async rows(table, params) {
      const response = await request(table, new URLSearchParams(params));
      return response.json();
    },
    async count(table, filter) {
      const response = await request(table, `${filter}&select=id`, { Prefer: "count=exact", Range: "0-0" });
      const total = response.headers.get("content-range")?.split("/")[1];
      return total === "*" || total == null ? 0 : Number(total);
    },
  };
}

export async function fetchSnapshot(env) {
  const api = client(env);
  const nowIso = new Date().toISOString();
  const [settingsRows, promotions, events, demoCounts, poles, featured, gallery, testimonials, venueRows, galleryRows, featuredRows] = await Promise.all([
    api.rows("settings", { select: SETTINGS_FIELDS.join(","), is_published: "eq.true", limit: "1" }),
    api.rows("promotions", {
      select: PROMOTION_FIELDS.join(","),
      is_published: "eq.true",
      ends_at: `gt.${nowIso}`,
      order: "position.asc",
    }),
    api.rows("events", {
      select: EVENT_FIELDS.join(","),
      is_published: "eq.true",
      is_upcoming: "is.true",
      order: "starts_at.asc",
      limit: "1",
    }),
    Promise.all(DEMO_TABLES.map((table) => api.count(table, "slug=like.demo-*&is_published=eq.true"))),
    api.count("poles", "is_published=eq.true"),
    api.count("menu_items", "is_published=eq.true&is_featured=eq.true"),
    api.count("gallery_items", "is_published=eq.true"),
    api.count("testimonials", "is_published=eq.true"),
    api.rows("poles", {
      select: "cover_image",
      kind: "eq.espace-de-fetes",
      is_published: "eq.true",
      limit: "1",
    }),
    api.rows("gallery_items", {
      select: "id,slug,type,image,video,caption,album,position",
      is_published: "eq.true",
      order: "position.asc",
    }),
    api.rows("menu_items", {
      select: "name,prix_fcfa",
      is_published: "eq.true",
      is_featured: "eq.true",
      order: "position.asc",
      limit: "1",
    }),
  ]);
  return {
    generatedAt: new Date().toISOString(),
    demo: demoCounts.some((n) => n > 0),
    settings: settingsRows[0] || null,
    promotions,
    nextEvent: events[0] || null,
    featuredItem: featuredRows[0] || null,
    venueCover: venueRows[0]?.cover_image || null,
    galleryItems: galleryRows,
    counts: { poles, featured, gallery, testimonials },
  };
}

function mediaHref(image, base) {
  const path = typeof image?.sm_path === "string" ? image.sm_path : typeof image?.path === "string" ? image.path : "";
  if (!path || !base) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}/storage/v1/object/public/media/${path.replace(/^\/+/, "")}`;
}

/** Ne lève jamais : renvoie le repli et la raison de l'échec. */
export async function buildSnapshot(env) {
  try {
    return { snapshot: await fetchSnapshot(env), error: null };
  } catch (error) {
    return { snapshot: emptySnapshot(), error: error?.message || String(error) };
  }
}

/** JSON sûr dans un <script> inline (pas de </script>, ni de séparateurs de ligne JS). */
export function serializeSnapshot(snapshot) {
  return JSON.stringify(snapshot)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function describe(snapshot) {
  const announcement = snapshot.settings?.announcement_text ? "oui" : "non";
  const counts = Object.entries(snapshot.counts)
    .map(([key, value]) => `${key}=${value}`)
    .join(" ");
  return `démo=${snapshot.demo} annonce=${announcement} promotions=${snapshot.promotions.length} prochain=${snapshot.nextEvent ? snapshot.nextEvent.slug : "aucun"} ${counts}`;
}

export function bootstrapSnapshotPlugin() {
  let env = {};
  let command = "build";
  let logger = console;
  let cached = null;
  let cachedAt = 0;

  async function current() {
    const fresh = cached && (command === "build" || Date.now() - cachedAt < DEV_TTL_MS);
    if (fresh) return cached;
    const { snapshot, error } = await buildSnapshot(env);
    if (error) logger.warn(`[bootstrap] instantané indisponible (${error}) : repli sans bandeau.`);
    else logger.info(`[bootstrap] ${describe(snapshot)}`);
    cached = snapshot;
    cachedAt = Date.now();
    return snapshot;
  }

  return {
    name: "resto-bootstrap",
    configResolved(config) {
      env = config.env;
      command = config.command;
      logger = config.logger;
    },
    transformIndexHtml: {
      order: "post",
      async handler(html) {
        const snapshot = await current();
        const script = `<script>window.__RESTO_BOOTSTRAP__=${serializeSnapshot(snapshot)}</script>`;
        const base = String(env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
        const heroHref = mediaHref(snapshot.settings?.hero_image, base);
        const posterHref = mediaHref(snapshot.nextEvent?.poster || snapshot.nextEvent?.cover_image, base);
        const venueHref = mediaHref(snapshot.venueCover, base);
        const firstGallery = snapshot.galleryItems?.[0];
        const galleryHref = mediaHref(
          firstGallery?.type === "video" ? firstGallery?.video?.poster : firstGallery?.image,
          base
        );
        /* Précharge selon la route : l'affiche d'événement ne doit pas concurrencer la photo LCP de /espace-de-fetes. */
        const preload = `<script>(function(){try{var p=location.pathname.replace(/\\/+$/,"")||"/";var h="";if(p==="/espace-de-fetes")h=${JSON.stringify(venueHref)};else if(p==="/galerie")h=${JSON.stringify(galleryHref)};else if(p==="/")h=${JSON.stringify(heroHref)};else if(p.indexOf("/evenements")===0)h=${JSON.stringify(posterHref)};if(h){var l=document.createElement("link");l.rel="preload";l.as="image";l.href=h;l.setAttribute("fetchpriority","high");document.head.appendChild(l);}}catch(e){}})();</script>\n    `;
        const inject = `${preload}${script}`;
        const entry = html.search(/<script type="module"/);
        if (entry === -1) return html.replace("</head>", `  ${inject}\n  </head>`);
        return `${html.slice(0, entry)}${inject}\n    ${html.slice(entry)}`;
      },
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const { snapshot, error } = await buildSnapshot(loadEnv("production", root, "VITE_"));
  if (error) console.warn(`instantané indisponible : ${error}`);
  console.log(describe(snapshot));
  if (process.argv.includes("--json")) console.log(JSON.stringify(snapshot, null, 2));
}
