/**
 * POST /api/avis
 * Validation, champ piège, 3 avis / jour par empreinte, insertion service_role, notification facultative.
 * Jamais de clé dans le client. SUPABASE_SERVICE_ROLE_KEY uniquement ici.
 */
import { createHash } from "node:crypto";

const CONTEXTS = new Set(["restaurant", "bar", "patisserie", "fast-food", "espace-de-fetes", "evenement"]);
const MAX_PER_DAY = 3;

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function trim(value, max) {
  return String(value ?? "")
    .trim()
    .slice(0, max);
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

function clientHash(req) {
  const raw = `${clientIp(req)}|${req.headers["user-agent"] || ""}`;
  return createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

function supabaseConfig() {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return { url, key };
}

async function supabase(url, key, path, { method = "GET", body, prefer } = {}) {
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: "application/json",
  };
  if (body) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(`${url}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: response.ok, status: response.status, data, headers: response.headers };
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

/** Africa/Lome est UTC+0 : le jour civil commence à minuit UTC. */
function lomeDayStartIso() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

function validate(payload) {
  const errors = [];
  const first_name = trim(payload.first_name, 40);
  if (first_name.length < 2) errors.push("first_name");

  const rating = Number(payload.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.push("rating");

  const bodyRaw = String(payload.body ?? "").trim();
  if (bodyRaw.length < 10 || bodyRaw.length > 1000) errors.push("body");
  const body = bodyRaw.slice(0, 1000);

  const visitRaw = trim(payload.visit_context, 40);
  const visit_context = visitRaw || null;
  if (visit_context && !CONTEXTS.has(visit_context)) errors.push("visit_context");

  const emailRaw = trim(payload.email, 160);
  const email = emailRaw || null;
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push("email");

  const phoneRaw = trim(payload.phone, 30);
  const phone = phoneRaw || null;
  if (phone && (phone.length < 6 || phone.length > 30)) errors.push("phone");

  const consent = payload.consent === true || payload.consent === "true" || payload.consent === 1;
  if (!consent) errors.push("consent");

  const messages = {
    first_name: "Indiquez un prénom de 2 à 40 caractères.",
    rating: "Choisissez une note de 1 à 5.",
    body: "L'avis doit contenir entre 10 et 1 000 caractères.",
    visit_context: "Le contexte de visite est invalide.",
    email: "L'email n'est pas valide.",
    phone: "Le numéro de téléphone n'est pas valide.",
    consent: "Le consentement à la publication est obligatoire.",
  };

  return {
    errors,
    message: errors.map((field) => messages[field] || "Vérifiez les champs du formulaire.").join(" "),
    row: {
      status: "en_attente",
      first_name,
      rating,
      body,
      visit_context,
      email,
      phone,
      consent: true,
    },
  };
}

function siteOrigin() {
  const configured = String(process.env.VITE_SITE_URL || process.env.SITE_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "https://resto-tass.vercel.app";
}

async function notify(row, extras = {}) {
  const to = String(process.env.NOTIFY_EMAIL || "").trim();
  const subject = `Nouvel avis à valider — ${row.first_name}`;
  const adminUrl = extras.id ? `${siteOrigin()}/admin/avis/${extras.id}` : `${siteOrigin()}/admin/avis`;
  const text = [
    `Prénom : ${row.first_name}`,
    `Note : ${row.rating} / 5`,
    row.visit_context ? `Contexte : ${row.visit_context}` : null,
    `Avis : ${row.body}`,
    row.email ? `Email : ${row.email}` : null,
    row.phone ? `Téléphone : ${row.phone}` : null,
    `Admin : ${adminUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    if (process.env.RESEND_API_KEY && to) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.NOTIFY_FROM || "Bar Resto <onboarding@resend.dev>",
          to: [to],
          subject,
          text,
        }),
      });
      if (!response.ok) {
        console.error("[avis] notification Resend échouée", response.status);
      } else {
        console.log("[avis] notification Resend", response.status);
      }
      return;
    }

    if (process.env.WEB3FORMS_ACCESS_KEY) {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: process.env.WEB3FORMS_ACCESS_KEY,
          subject,
          from_name: row.first_name,
          email: row.email || to || "noreply@resto-tass.vercel.app",
          message: text,
        }),
      });
      if (!response.ok) {
        console.error("[avis] notification Web3Forms échouée", response.status);
      }
      return;
    }

    console.error("[avis] notification ignorée : RESEND_API_KEY ou WEB3FORMS_ACCESS_KEY absent");
  } catch (error) {
    console.error("[avis] notification échouée", error?.message || error);
  }
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    json(res, 405, { ok: false, error: "method", message: "Utilisez POST pour envoyer un avis." });
    return;
  }

  let payload;
  try {
    payload = await readBody(req);
  } catch {
    json(res, 400, { ok: false, error: "json", message: "Le corps de la requête doit être un JSON valide." });
    return;
  }

  /* Piège anti-robot : succès silencieux, aucune écriture. */
  if (trim(payload.website, 200) || trim(payload.company, 200)) {
    json(res, 200, { ok: true });
    return;
  }

  const { errors, row, message } = validate(payload || {});
  if (errors.length) {
    json(res, 400, { ok: false, error: "validation", fields: errors, message });
    return;
  }

  const { url, key } = supabaseConfig();
  if (!url || !key) {
    json(res, 503, {
      ok: false,
      error: "config",
      hint: "Ajouter SUPABASE_SERVICE_ROLE_KEY (et SUPABASE_URL) dans les variables Vercel, sans préfixe VITE_.",
    });
    return;
  }

  const hash = clientHash(req);
  const since = lomeDayStartIso();
  const recent = await supabase(
    url,
    key,
    `/rest/v1/review_submissions?client_hash=eq.${encodeURIComponent(hash)}&created_at=gte.${encodeURIComponent(since)}&select=id`,
    { prefer: "count=exact" }
  );
  const range = recent.headers.get("content-range");
  const total = range?.split("/")[1];
  const count = total === "*" || total == null ? (Array.isArray(recent.data) ? recent.data.length : 0) : Number(total);
  if (count >= MAX_PER_DAY) {
    json(res, 429, { ok: false, error: "rate", message: "Trop d'avis envoyés aujourd'hui. Réessayez demain." });
    return;
  }

  const insert = await supabase(url, key, "/rest/v1/review_submissions", {
    method: "POST",
    prefer: "return=representation",
    body: { ...row, client_hash: hash },
  });
  if (!insert.ok) {
    json(res, 502, { ok: false, error: "store", message: "L'enregistrement a échoué." });
    return;
  }

  const saved = Array.isArray(insert.data) ? insert.data[0] : insert.data;
  await notify(row, { id: saved?.id });
  json(res, 200, { ok: true });
}
