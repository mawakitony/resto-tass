const TIMEOUT_MS = 5000;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function withTimeout(promise, ms = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export function isPausedError(error) {
  const message = String(error?.message || error || "").toLowerCase();
  return message.includes("paused") || message.includes("project is paused");
}

export async function fetchPublished(table, { single = false, select = "*", order = "position.asc", extra = {} } = {}) {
  if (!supabaseUrl || !supabaseKey) throw new Error("config");
  const params = new URLSearchParams({
    select,
    is_published: "eq.true",
    order,
    ...extra,
  });
  const response = await withTimeout(
    fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/${encodeURIComponent(table)}?${params}`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Accept: single ? "application/vnd.pgrst.object+json" : "application/json",
      },
    })
  );
  const body = await response.json().catch(() => null);
  if (single && response.status === 406 && body?.code === "PGRST116") return null;
  if (!response.ok) throw new Error(body?.message || `http ${response.status}`);
  return body;
}

export async function fetchCount(table, filter = "slug=like.demo-*&is_published=eq.true") {
  if (!supabaseUrl || !supabaseKey) throw new Error("config");
  const response = await withTimeout(
    fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/${encodeURIComponent(table)}?${filter}&select=id`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: "count=exact",
        Range: "0-0",
      },
    })
  );
  if (!response.ok) throw new Error(`http ${response.status}`);
  const range = response.headers.get("content-range");
  const total = range?.split("/")[1];
  return total === "*" ? 0 : Number(total || 0);
}

export function assetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const clean = String(path).replace(/^\/+/, "");
  const root = import.meta.env.VITE_SUPABASE_URL || "";
  if (!root) return "";
  return `${root.replace(/\/$/, "")}/storage/v1/object/public/media/${clean}`;
}

export function mediaSrc(image) {
  if (!image) return { src: "", srcSm: "", srcset: "", alt: "", width: 0, height: 0 };
  if (typeof image === "string") return { src: assetUrl(image), srcSm: assetUrl(image), srcset: "", alt: "", width: 0, height: 0 };
  const large = assetUrl(image.path);
  const small = assetUrl(image.sm_path);
  return {
    src: large,
    srcSm: small || large,
    srcset: small && large ? `${small} ${image.sm_width || 600}w, ${large} ${image.width || 1600}w` : "",
    smWidth: image.sm_width || (small ? 600 : image.width || 0),
    alt: image.alt || "",
    width: image.width || 0,
    height: image.height || 0,
    focusX: image.focus_x,
    focusY: image.focus_y,
  };
}

export function formatFcfa(value) {
  if (value == null || value === "") return "Prix sur demande";
  const n = Number(value);
  if (!Number.isFinite(n)) return "Prix sur demande";
  return `${new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f/g, "\u00a0").replace(/ /g, "\u00a0")}\u00a0FCFA`;
}

export function isDemoSlug(slug) {
  return typeof slug === "string" && slug.startsWith("demo-");
}
