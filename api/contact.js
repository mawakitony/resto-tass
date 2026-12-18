/**
 * POST /api/contact
 * Validation, champ piège, 5 envois / heure par empreinte, insertion service_role, notification facultative.
 * Jamais de clé dans le client. SUPABASE_SERVICE_ROLE_KEY uniquement ici.
 */
import { createHash } from "node:crypto";

const MAX_PER_HOUR = 5;
const WINDOW_MS = 60 * 60 * 1000;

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

function validate(payload) {
  const errors = [];
  const name = trim(payload.name, 120);
  if (name.length < 2) errors.push("name");

  const phoneRaw = trim(payload.phone, 30);
  const phone = phoneRaw || null;
  if (phone && phone.length < 6) errors.push("phone");

  const emailRaw = trim(payload.email, 160);
  const email = emailRaw || null;
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push("email");

  if (!phone && !email) errors.push("reach");

  const subject = trim(payload.subject, 160);
  const messageRaw = String(payload.message ?? "").trim();
  if (messageRaw.length < 2) errors.push("message");
  if (messageRaw.length > 4000) errors.push("message");
  const message = messageRaw.slice(0, 4000);

  const messages = {
    name: "Indiquez un nom d'au moins 2 caractères.",
    phone: "Indiquez un numéro de téléphone valide.",
    email: "L'email n'est pas valide.",
    reach: "Indiquez un téléphone ou un email pour que nous puissions vous répondre.",
    message: messageRaw.length > 4000
      ? "Le message ne peut pas dépasser 4 000 caractères."
      : "Indiquez un message d'au moins 2 caractères.",
  };

  return {
    errors,
    message: errors.map((field) => messages[field] || "Vérifiez les champs du formulaire.").join(" "),
    row: {
      status: "nouveau",
      name,
      phone,
      email,
      subject,
      message,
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
  const subject = `Nouveau message — ${row.name}`;
  const adminUrl = extras.id ? `${siteOrigin()}/admin/messages/${extras.id}` : `${siteOrigin()}/admin/messages`;
  const text = [
    `Nom : ${row.name}`,
    row.phone ? `Téléphone : ${row.phone}` : null,
    row.email ? `Email : ${row.email}` : null,
    row.subject ? `Sujet : ${row.subject}` : null,
    row.message ? `Message : ${row.message}` : null,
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
        console.error("[contact] notification Resend échouée", response.status);
      } else {
        console.log("[contact] notification Resend", response.status);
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
          from_name: row.name,
          email: row.email || to || "noreply@resto-tass.vercel.app",
          message: text,
        }),
      });
      if (!response.ok) {
        console.error("[contact] notification Web3Forms échouée", response.status);
      }
      return;
    }

    console.error("[contact] notification ignorée : RESEND_API_KEY ou WEB3FORMS_ACCESS_KEY absent");
  } catch (error) {
    console.error("[contact] notification échouée", error?.message || error);
  }
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    json(res, 405, { ok: false, error: "method", message: "Utilisez POST pour envoyer un message." });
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
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const recent = await supabase(
    url,
    key,
    `/rest/v1/contact_messages?client_hash=eq.${encodeURIComponent(hash)}&created_at=gte.${encodeURIComponent(since)}&select=id`,
    { prefer: "count=exact" }
  );
  const range = recent.headers.get("content-range");
  const total = range?.split("/")[1];
  const count = total === "*" || total == null ? (Array.isArray(recent.data) ? recent.data.length : 0) : Number(total);
  if (count >= MAX_PER_HOUR) {
    json(res, 429, { ok: false, error: "rate", message: "Trop de messages. Réessayez dans une heure." });
    return;
  }

  const insert = await supabase(url, key, "/rest/v1/contact_messages", {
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
