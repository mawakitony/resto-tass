import { site } from "../config/site.js";
import { siteOrigin } from "./eventJsonLd.js";

const DAY_OF_WEEK = {
  mon: "https://schema.org/Monday",
  tue: "https://schema.org/Tuesday",
  wed: "https://schema.org/Wednesday",
  thu: "https://schema.org/Thursday",
  fri: "https://schema.org/Friday",
  sat: "https://schema.org/Saturday",
  sun: "https://schema.org/Sunday",
};

function absolute(path, origin) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
}

function openingHours(raw) {
  const week = raw?.week && typeof raw.week === "object" ? raw.week : {};
  const specs = [];
  for (const [day, schemaDay] of Object.entries(DAY_OF_WEEK)) {
    const ranges = Array.isArray(week[day]) ? week[day] : [];
    for (const range of ranges) {
      const opens = String(range?.open || "").trim();
      const closes = String(range?.close || "").trim();
      if (!opens || !closes) continue;
      specs.push({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: schemaDay,
        opens,
        closes,
      });
    }
  }
  return specs;
}

/**
 * Données structurées schema.org/Restaurant pour l'accueil.
 * Champs vides omis : rien n'est inventé (cuisine = noms des pôles publiés).
 */
export function restaurantJsonLd({ settings = {}, poles = [] } = {}) {
  const origin = siteOrigin();
  const name = settings.name || site.name;
  const street = [settings.address, settings.neighborhood].filter(Boolean).join(", ");
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name,
    url: origin || undefined,
    telephone: settings.phone || undefined,
    image: absolute("/og-image.jpg", origin) || undefined,
    menu: origin ? `${origin}/carte` : "/carte",
    priceRange: settings.price_range || undefined,
    servesCuisine: poles.map((pole) => pole?.name).filter(Boolean),
  };

  if (street || site.city) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: street || undefined,
      addressLocality: site.city,
      addressCountry: site.countryCode,
    };
  }

  if (settings.latitude != null && settings.longitude != null) {
    data.geo = {
      "@type": "GeoCoordinates",
      latitude: Number(settings.latitude),
      longitude: Number(settings.longitude),
    };
  }

  const hours = openingHours(settings.opening_hours);
  if (hours.length) data.openingHoursSpecification = hours;
  if (!data.servesCuisine.length) delete data.servesCuisine;

  return JSON.parse(JSON.stringify(data));
}
