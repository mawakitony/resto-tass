import { formatFcfa } from "./content.js";

const DEFAULT_EVENT_LENGTH = 6 * 60 * 60 * 1000;

/** Fin d'un événement ; sans heure de fin, 6 h après le début (comme public.is_upcoming en base). */
export function eventEnd(event) {
  const end = Date.parse(event?.ends_at || "");
  return Number.isFinite(end) ? end : Date.parse(event?.starts_at) + DEFAULT_EVENT_LENGTH;
}

/** Valeur calculée par la base (is_upcoming), recoupée avec l'heure courante si l'onglet reste ouvert. */
export function isUpcoming(event, now = Date.now()) {
  return event?.is_upcoming !== false && eventEnd(event) > now;
}

/** « Entrée 5 000 FCFA », « Entrée libre », ou "" si le prix n'est pas renseigné. */
export function entryLabel(event, t) {
  const value = event?.prix_entree_fcfa;
  if (value == null || value === "") return "";
  if (Number(value) === 0) return t("events.free");
  return t("events.entry", { price: formatFcfa(value) });
}

/** Lien de réservation : billetterie externe, sinon formulaire /reserver ; null si désactivée. */
export function eventBooking(event) {
  if (!event || event.booking_enabled === false) return null;
  if (event.booking_url) return { href: event.booking_url };
  return { to: { path: "/reserver", query: { evenement: event.slug } } };
}

/** URL d'intégration YouTube / Vimeo (seuls hôtes acceptés par public.valid_video), lecture auto. */
export function videoEmbedUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "";
  }
  const host = parsed.hostname.replace(/^(www\.|m\.)/, "");
  let id = "";
  if (host === "youtu.be") id = parsed.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com") {
    id = parsed.searchParams.get("v") || (parsed.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/) || [])[1] || "";
  }
  if (id && /^[\w-]{6,}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const vimeo = (parsed.pathname.match(/(?:^|\/)(\d{5,})(?:\/|$)/) || [])[1];
    if (vimeo) return `https://player.vimeo.com/video/${vimeo}?autoplay=1`;
  }
  return "";
}
