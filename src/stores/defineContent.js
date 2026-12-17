import { ref } from "vue";
import { defineStore } from "pinia";
import { fetchPublished } from "../lib/content";

export function defineContentStore(id, { table, single = false, select, order, extra, fallback }) {
  return defineStore(id, () => {
    /* Données de repli dès la création : le premier rendu ne voit jamais `null`. */
    const items = ref(single ? [] : fallback());
    const row = ref(single ? fallback() : null);
    const status = ref("idle");
    const origin = ref("local");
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
          if (single) row.value = fallback();
          else items.value = fallback();
          origin.value = "local";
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
