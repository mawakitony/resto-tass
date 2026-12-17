/**
 * Crawlers (WhatsApp, Facebook, etc.) : injecte Open Graph avec l'affiche de l'événement.
 * Les visiteurs reçoivent la SPA inchangée.
 */
const BOT =
  /bot|crawl|spider|slurp|facebookexternalhit|facebot|whatsapp|twitterbot|linkedinbot|telegrambot|slackbot|discordbot|preview|embedly|quora|pinterest|redditbot/i;

function env(name) {
  return String(process.env[name] || "").trim();
}

function assetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const root = (env("VITE_SUPABASE_URL") || env("SUPABASE_URL")).replace(/\/$/, "");
  if (!root) return "";
  return `${root}/storage/v1/object/public/media/${String(path).replace(/^\/+/, "")}`;
}

function escapeAttr(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

export const config = {
  matcher: ["/evenements/:slug"],
};

export default async function middleware(request) {
  const ua = request.headers.get("user-agent") || "";
  if (!BOT.test(ua)) return;

  const url = new URL(request.url);
  const match = url.pathname.match(/^\/evenements\/([^/]+)\/?$/);
  if (!match) return;

  const slug = decodeURIComponent(match[1]);
  const base = (env("VITE_SUPABASE_URL") || env("SUPABASE_URL")).replace(/\/$/, "");
  const anon = env("VITE_SUPABASE_ANON_KEY");
  if (!base || !anon) return;

  let event = null;
  try {
    const response = await fetch(
      `${base}/rest/v1/events?slug=eq.${encodeURIComponent(slug)}&is_published=eq.true&select=slug,title,subtitle,description,poster,cover_image&limit=1`,
      { headers: { apikey: anon, Authorization: `Bearer ${anon}`, Accept: "application/json" } }
    );
    const rows = response.ok ? await response.json() : [];
    event = Array.isArray(rows) ? rows[0] : null;
  } catch {
    return;
  }
  if (!event) return;

  let html = "";
  try {
    const page = await fetch(new URL("/index.html", url.origin), {
      headers: {
        accept: "text/html",
        cookie: request.headers.get("cookie") || "",
      },
    });
    html = page.ok ? await page.text() : "";
  } catch {
    return;
  }
  if (!html) return;

  const poster = event.poster || event.cover_image;
  const image = assetUrl(poster?.path) || `${url.origin}/og-image.jpg`;
  const title = `${event.title} · ${env("SITE_NAME") || "Bar Resto"}`;
  const description = String(event.subtitle || event.description || title)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  const pageUrl = `${url.origin}/evenements/${event.slug}`;

  const tags = [
    `<meta property="og:title" content="${escapeAttr(title)}" />`,
    `<meta property="og:description" content="${escapeAttr(description)}" />`,
    `<meta property="og:image" content="${escapeAttr(image)}" />`,
    `<meta property="og:url" content="${escapeAttr(pageUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${escapeAttr(image)}" />`,
    `<title>${escapeAttr(title)}</title>`,
  ].join("\n    ");

  html = html.replace(/<meta property="og:image"[^>]*>/, "");
  html = html.replace(/<title>[^<]*<\/title>/, "");
  html = html.replace("</head>", `    ${tags}\n  </head>`);

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-cache",
    },
  });
}
