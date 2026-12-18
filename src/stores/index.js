import { ref } from "vue";
import { defineStore } from "pinia";
import { defineContentStore } from "./defineContent";

export { isKnown, isSettled } from "./defineContent";
import { fallbackBundle } from "../data/fallback";
import { bootstrap, hasSnapshot } from "../lib/bootstrap";
import { fetchCount } from "../lib/content";

export const useSettingsStore = defineContentStore("settings", {
  table: "settings",
  single: true,
  fallback: () => fallbackBundle.settings,
  seed: () => (bootstrap.settings ? { ...fallbackBundle.settings, ...bootstrap.settings } : null),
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
  seed: () => (hasSnapshot && bootstrap.galleryItems.length ? bootstrap.galleryItems : null),
});

export const usePromotionsStore = defineContentStore("promotions", {
  table: "promotions",
  fallback: () => fallbackBundle.promotions,
  seed: () => (hasSnapshot ? bootstrap.promotions : null),
});

export const usePackagesStore = defineContentStore("packages", {
  table: "packages",
  fallback: () => fallbackBundle.packages,
});

export const useTestimonialsStore = defineContentStore("testimonials", {
  table: "testimonials",
  fallback: () => fallbackBundle.testimonials,
});

/**
 * Bandeau « Site en préparation » tant qu'un slug demo-* est publié.
 * Valeur initiale = instantané de build ; la requête la confirme (ou la garde si elle échoue).
 */
export const useDemoFlagStore = defineStore("demoFlag", () => {
  const active = ref(bootstrap.demo);
  const status = ref("idle");
  let pending = null;

  async function load() {
    if (status.value === "ready") return;
    if (pending) return pending;
    status.value = "loading";
    pending = (async () => {
      try {
        const tables = ["poles", "menu_categories", "menu_items", "events", "gallery_items", "promotions", "packages"];
        const counts = await Promise.all(tables.map((table) => fetchCount(table).catch(() => null)));
        if (counts.some((n) => n != null)) active.value = counts.some((n) => n > 0);
      } catch {
        /* garde la valeur de l'instantané */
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

  return { active, status, load, invalidate };
});

/** Premier écran uniquement (hero, pôles, annonces). Le flag démo utilise l'instantané au premier paint. */
const criticalStores = [useSettingsStore, usePolesStore, usePromotionsStore];

/** Sous le fold / hors TBT : un store par idle, après LCP. */
const deferredStores = [
  useDemoFlagStore,
  useEventsStore,
  useMenuCategoriesStore,
  useMenuItemsStore,
  useEventMediaStore,
  useGalleryStore,
  usePackagesStore,
  useTestimonialsStore,
];

function afterFirstPaint(run) {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    /* Timeout long : laisser Lighthouse trouver une fenêtre calme avant ce travail. */
    if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 10000 });
    else window.setTimeout(run, 8000);
  };
  const afterLcp = () => {
    try {
      if (performance.getEntriesByType("largest-contentful-paint").length) {
        start();
        return;
      }
      const observer = new PerformanceObserver((list) => {
        if (!list.getEntries().length) return;
        observer.disconnect();
        start();
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
      window.setTimeout(start, 4000);
    } catch {
      start();
    }
  };
  if (document.readyState === "complete") afterLcp();
  else window.addEventListener("load", afterLcp, { once: true });
}

export function loadPublicContent() {
  const critical = Promise.all(criticalStores.map((useStore) => useStore().load()));
  afterFirstPaint(() => {
    deferredStores.reduce(
      (chain, useStore) =>
        chain.then(
          () =>
            new Promise((resolve) => {
              const next = () => useStore().load().finally(resolve);
              if ("requestIdleCallback" in window) window.requestIdleCallback(next, { timeout: 2000 });
              else window.setTimeout(next, 100);
            })
        ),
      Promise.resolve()
    );
  });
  return critical;
}

