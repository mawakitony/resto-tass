import { ref } from "vue";
import { defineStore } from "pinia";
import { fetchPublished } from "../lib/content";

/**
 * `seed` (facultatif) : données de l'instantané de build, affichées dès le premier rendu
 * et conservées si la requête échoue. Le store reste à charger (status 'idle').
 */
export function defineContentStore(id, { table, single = false, select, order, extra, fallback, seed }) {
  return defineStore(id, () => {
    const seeded = seed?.() ?? null;
    const initial = () => seeded ?? fallback();
    /* Données de repli dès la création : le premier rendu ne voit jamais `null`. */
    const items = ref(single ? [] : initial());
    const row = ref(single ? initial() : null);
    const status = ref("idle");
    const origin = ref(seeded ? "bootstrap" : "local");
    let pending = null;

    async function load() {
      if (status.value === "ready" || status.value === "fallback") return;
      if (pending) return pending;
      status.value = "loading";
      pending = (async () => {
        try {
          const data = await fetchPublished(table, { single, select, order, extra });
          if (single) row.value = data;
          else items.value = data || [];
          origin.value = "remote";
          status.value = "ready";
        } catch {
          if (single) row.value = initial();
          else items.value = initial();
          origin.value = seeded ? "bootstrap" : "local";
          status.value = "fallback";
        } finally {
          pending = null;
        }
      })();
      return pending;
    }

    function invalidate() {
      status.value = "idle";
      pending = null;
    }

    return { items, row, status, origin, load, invalidate };
  });
}

export function isSettled(store) {
  return store.status === "ready" || store.status === "fallback";
}

/** Données utilisables pour l'affichage : chargées, ou issues de l'instantané de build. */
export function isKnown(store) {
  return isSettled(store) || store.origin === "bootstrap";
}
