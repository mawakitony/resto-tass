import { site } from "../config/site.js";
import { eventBooking } from "./events.js";

/** Le franc CFA du Togo (UEMOA) : code ISO 4217 XOF. */
const CURRENCY = "XOF";

export function siteOrigin() {
  const configured = (import.meta.env.VITE_SITE_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  return typeof window === "undefined" ? "" : window.location.origin;
}

function absolute(path, origin) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * Données structurées schema.org/Event (événements à venir uniquement).
 * Champs vides omis : rien n'est deviné (pas de prix, d'adresse ni d'heure de fin inventés).
 */
export function eventJsonLd(event, { venue = "", settings = {}, image = "", resolve } = {}) {
  if (!event) return null;
  const origin = siteOrigin();
  const url = absolute(`/evenements/${event.slug}`, origin);
  const address = {
    "@type": "PostalAddress",
    streetAddress: [settings.address, settings.neighborhood].filter(Boolean).join(", ") || undefined,
    addressLocality: site.city,
    addressCountry: site.countryCode,
  };
  const place = { "@type": "Place", name: venue || settings.name || site.name, address };
  if (settings.latitude != null && settings.longitude != null) {
    place.geo = { "@type": "GeoCoordinates", latitude: Number(settings.latitude), longitude: Number(settings.longitude) };
  }

  const data = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description || event.subtitle || undefined,
    startDate: event.starts_at,
    endDate: event.ends_at || undefined,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: place,
    image: image ? [image] : undefined,
    url,
    organizer: { "@type": "Organization", name: settings.name || site.name, url: origin || undefined },
  };

  if (event.prix_entree_fcfa != null) {
    const booking = eventBooking(event);
    const offerUrl = booking?.href || (booking?.to && resolve ? absolute(resolve(booking.to), origin) : url);
    data.offers = {
      "@type": "Offer",
      price: Number(event.prix_entree_fcfa),
      priceCurrency: CURRENCY,
      availability: "https://schema.org/InStock",
      url: offerUrl,
    };
  }

  return JSON.parse(JSON.stringify(data));
}

/** Sérialisation sûre dans une balise <script> (pas de « </script> » possible). */
export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
