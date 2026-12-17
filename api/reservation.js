/**
 * POST /api/reservation
 * Validation, champ piège, 5 envois / heure par empreinte, insertion service_role, notification facultative.
 * Jamais de clé dans le client. SUPABASE_SERVICE_ROLE_KEY uniquement ici.
 */
import { createHash } from "node:crypto";

const TYPES = new Set(["table", "espace-de-fetes", "evenement"]);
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
  const type = trim(payload.type, 40);
  if (!TYPES.has(type)) errors.push("type");

  const name = trim(payload.name, 120);
  if (name.length < 2) errors.push("name");

  const phone = trim(payload.phone, 30);
  if (phone.length < 6) errors.push("phone");

  const emailRaw = trim(payload.email, 160);
  const email = emailRaw || null;
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push("email");

  const requested_date = trim(payload.requested_date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(requested_date)) errors.push("requested_date");

  let requested_time = trim(payload.requested_time, 8) || null;
  if (requested_time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(requested_time)) errors.push("requested_time");
  if (requested_time && requested_time.length === 5) requested_time = `${requested_time}:00`;

  const party_size = Number(payload.party_size);
  if (!Number.isInteger(party_size) || party_size < 1 || party_size > 5000) errors.push("party_size");

  const event_type = trim(payload.event_type, 120);
  const budget = trim(payload.budget, 120);
  const message = trim(payload.message, 4000);
  const package_id = trim(payload.package_id, 40) || null;
  const event_id = trim(payload.event_id, 40) || null;
  const uuid = /^[0-9a-f-]{36}$/i;
  if (package_id && !uuid.test(package_id)) errors.push("package_id");
  if (event_id && !uuid.test(event_id)) errors.push("event_id");

  if (type === "espace-de-fetes" && !event_type) errors.push("event_type");

  return {
    errors,
    row: {
      type,
      status: "nouveau",
      name,
      phone,
      email,
      requested_date,
      requested_time,
      party_size,
      package_id,
      event_id,
      event_type: type === "espace-de-fetes" ? event_type : "",
      budget: type === "espace-de-fetes" ? budget : "",
      message,
    },
  };
}

async function notify(row) {
  const to = process.env.NOTIFY_EMAIL;
  const subject = `Nouvelle demande (${row.type}) — ${row.name}`;
  const text = [
    `Type : ${row.type}`,
    `Nom : ${row.name}`,
    `Téléphone : ${row.phone}`,
    row.email ? `Email : ${row.email}` : null,
    `Date : ${row.requested_date}${row.requested_time ? ` ${row.requested_time}` : ""}`,
    `Personnes : ${row.party_size}`,
    row.event_type ? `Événement : ${row.event_type}` : null,
    row.budget ? `Budget : ${row.budget}` : null,
    row.message ? `Message : ${row.message}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  if (process.env.RESEND_API_KEY && to) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || "Bar Resto <noreply@resto-tass.vercel.app>",
        to: [to],
        subject,
        text,
      }),
    }).catch(() => {});
    return;
  }

  if (process.env.WEB3FORMS_ACCESS_KEY) {
    await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        access_key: process.env.WEB3FORMS_ACCESS_KEY,
        subject,
        from_name: row.name,
        email: row.email || "noreply@resto-tass.vercel.app",
        message: text,
      }),
    }).catch(() => {});
  }
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "POST") {
    json(res, 405, { ok: false, error: "method" });
    return;
  }

  let payload;
  try {
    payload = await readBody(req);
  } catch {
    json(res, 400, { ok: false, error: "json" });
    return;
  }

  /* Piège anti-robot : succès silencieux, aucune écriture. */
  if (trim(payload.website, 200) || trim(payload.company, 200)) {
    json(res, 200, { ok: true });
    return;
  }

  const { errors, row } = validate(payload || {});
  if (errors.length) {
    json(res, 400, { ok: false, error: "validation", fields: errors });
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
    `/rest/v1/reservation_requests?client_hash=eq.${encodeURIComponent(hash)}&created_at=gte.${encodeURIComponent(since)}&select=id`,
    { prefer: "count=exact" }
  );
  const range = recent.headers.get("content-range");
  const total = range?.split("/")[1];
  const count = total === "*" || total == null ? (Array.isArray(recent.data) ? recent.data.length : 0) : Number(total);
  if (count >= MAX_PER_HOUR) {
    json(res, 429, { ok: false, error: "rate" });
    return;
  }

  const insert = await supabase(url, key, "/rest/v1/reservation_requests", {
    method: "POST",
    prefer: "return=minimal",
    body: { ...row, client_hash: hash },
  });
  if (!insert.ok) {
    json(res, 502, { ok: false, error: "store" });
    return;
  }

  await notify(row);
  json(res, 200, { ok: true });
}
