import { site } from "../config/site.js";

/** Fallback vide / minimal : aucun contenu inventé présenté comme réel. */
export const emptyHours = {
  week: {
    mon: [],
    tue: [],
    wed: [],
    thu: [],
    fri: [],
    sat: [],
    sun: [],
  },
  exceptions: [],
};

export const fallbackBundle = {
  settings: {
    id: null,
    slug: "etablissement",
    name: site.name,
    tagline: "",
    short_description: "",
    phone: "",
    whatsapp: "",
    email: "",
    address: "",
    neighborhood: "",
    maps_url: "",
    latitude: null,
    longitude: null,
    opening_hours: emptyHours,
    social_links: [],
    announcement_text: "",
    announcement_starts_at: null,
    announcement_ends_at: null,
    price_range: "",
    logo: null,
    hero_image: null,
    hero_video: null,
    legal_notice: "",
    privacy_policy: "",
    is_published: true,
  },
  poles: [],
  menuCategories: [],
  menuItems: [],
  events: [],
  eventMedia: [],
  galleryItems: [],
  promotions: [],
  packages: [],
  testimonials: [],
};
