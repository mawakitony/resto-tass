import { ref } from "vue";
import { defineStore } from "pinia";
import { defineContentStore } from "./defineContent";

export { isSettled } from "./defineContent";
import { fallbackBundle } from "../data/fallback";
import { fetchCount } from "../lib/content";

export const useSettingsStore = defineContentStore("settings", {
  table: "settings",
  single: true,
  fallback: () => fallbackBundle.settings,
});

export const usePolesStore = defineContentStore("poles", {
  table: "poles",
  fallback: () => fallbackBundle.poles,
});

export const useMenuCategoriesStore = defineContentStore("menuCategories", {
  table: "menu_categories",
  fallback: () => fallbackBundle.menuCategories,
});

export const useMenuItemsStore = defineContentStore("menuItems", {
  table: "menu_items",
  fallback: () => fallbackBundle.menuItems,
});

export const useEventsStore = defineContentStore("events", {
  table: "events",
  select: "*,is_upcoming",
  order: "starts_at.asc",
  fallback: () => fallbackBundle.events,
});

export const useEventMediaStore = defineContentStore("eventMedia", {
  table: "event_media",
  fallback: () => fallbackBundle.eventMedia,
});

export const useGalleryStore = defineContentStore("gallery", {
  table: "gallery_items",
  fallback: () => fallbackBundle.galleryItems,
});

export const usePromotionsStore = defineContentStore("promotions", {
  table: "promotions",
  fallback: () => fallbackBundle.promotions,
});

export const usePackagesStore = defineContentStore("packages", {
  table: "packages",
  fallback: () => fallbackBundle.packages,
});

export const useTestimonialsStore = defineContentStore("testimonials", {
  table: "testimonials",
  fallback: () => fallbackBundle.testimonials,
});

const DEMO_HINT_KEY = "demo-banner";

function readDemoHint() {
  try {
    const value = localStorage.getItem(DEMO_HINT_KEY);
    return value === "1" ? true : value === "0" ? false : null;
  } catch {
    return null;
  }
}

function writeDemoHint(active) {
  try {
    localStorage.setItem(DEMO_HINT_KEY, active ? "1" : "0");
  } catch {
    /* stockage indisponible */
  }
}

/**
 * Bandeau « Site en préparation » tant qu'un slug demo-* est publié.
 * `hint` = dernière valeur connue (visite précédente), lue avant le premier rendu
 * pour décider s'il faut réserver la place du bandeau.
 */
export const useDemoFlagStore = defineStore("demoFlag", () => {
  const active = ref(false);
  const status = ref("idle");
  const hint = readDemoHint();
  let pending = null;

  async function load() {
    if (status.value === "ready") return;
    if (pending) return pending;
    status.value = "loading";
    pending = (async () => {
      try {
        const tables = ["poles", "menu_categories", "menu_items", "events", "gallery_items", "promotions", "packages"];
        const counts = await Promise.all(tables.map((table) => fetchCount(table).catch(() => null)));
        active.value = counts.some((n) => n > 0);
        if (counts.some((n) => n != null)) writeDemoHint(active.value);
      } catch {
        active.value = false;
      } finally {
        status.value = "ready";
        pending = null;
      }
    })();
    return pending;
  }

  function invalidate() {
    status.value = "idle";
    pending = null;
  }

  return { active, status, hint, load, invalidate };
});

const publicStores = [
  useSettingsStore,
  usePolesStore,
  useMenuCategoriesStore,
  useMenuItemsStore,
  useEventsStore,
  useEventMediaStore,
  useGalleryStore,
  usePromotionsStore,
  usePackagesStore,
  useTestimonialsStore,
  useDemoFlagStore,
];

export function loadPublicContent() {
  return Promise.all(publicStores.map((useStore) => useStore().load()));
}

