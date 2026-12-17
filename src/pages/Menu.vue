<template>
  <div ref="root" class="public-page menu-page">
    <header class="hero menu-hero">
      <SectionHeader as="h1" motion="hero" :eyebrow="t('menu.eyebrow', { name: site.name, city: site.city })" :title="t('menu.title')" />
      <p class="public-lead">{{ t("menu.lead") }}</p>
    </header>

    <div v-if="loading" class="menu-loading" aria-busy="true">
      <div class="menu-sk-tabs" aria-hidden="true">
        <span v-for="n in 4" :key="n" class="menu-sk-tab"></span>
      </div>
      <span class="menu-sk-search" aria-hidden="true"></span>
      <ul class="menu-sk-list" aria-hidden="true">
        <li v-for="n in 4" :key="n" class="menu-sk-card"><span class="sk-block"></span></li>
      </ul>
    </div>

    <MenuEmpty v-else-if="!entries.length" kind="none" :whatsapp="whatsapp" />

    <div v-else ref="body" class="menu-body">
      <MenuTabs :tabs="tabsWithCount" :active="activeTab?.key || ''" :dimmed="searching" :panel-id="PANEL_ID" @select="selectTab" />
      <MenuToolbar
        v-model:query="query"
        v-model:tags="selectedTags"
        :available-tags="availableTags"
        :count="resultCount"
        :filtered="hasFilters"
        :searching="searching"
        @reset="resetFilters"
      />
      <div :id="PANEL_ID" class="menu-panel" role="tabpanel" :aria-labelledby="activeTab ? `menu-tab-${activeTab.key}` : undefined">
        <p v-if="!searching && activeTab?.tagline" class="menu-tagline">{{ activeTab.tagline }}</p>
        <template v-if="groups.length">
          <MenuCategoryNav v-if="groups.length > 1" ref="catNav" :categories="groups" />
          <MenuCategoryList :groups="groups" @open="openItem" />
        </template>
        <MenuEmpty v-else-if="hasFilters" kind="filtered" @reset="resetFilters" />
        <MenuEmpty v-else kind="pole" :pole="activeTab?.name || ''" :whatsapp="whatsapp" />
      </div>
    </div>

    <PromoCard v-if="promo" class="menu-promo" :promo="promo" />

    <MenuItemDetail :item="detail" :whatsapp="whatsapp" @close="detail = null" />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import PromoCard from "../components/home/PromoCard.vue";
import MenuTabs from "../components/menu/MenuTabs.vue";
import MenuToolbar from "../components/menu/MenuToolbar.vue";
import MenuCategoryNav from "../components/menu/MenuCategoryNav.vue";
import MenuCategoryList from "../components/menu/MenuCategoryList.vue";
import MenuItemDetail from "../components/menu/MenuItemDetail.vue";
import MenuEmpty from "../components/menu/MenuEmpty.vue";
import { useReveal } from "../composables/useReveal";
import { useNow } from "../composables/useNow";
import { getLenis } from "../composables/useSmoothScroll";
import { site } from "../config/site.js";
import { formatFcfa, mediaSrc } from "../lib/content.js";
import {
  isSettled,
  useMenuCategoriesStore,
  useMenuItemsStore,
  usePolesStore,
  usePromotionsStore,
  useSettingsStore,
} from "../stores";

/** Mêmes clés que les liens de PoleCards (/carte#bar…). */
const MENU_KINDS = ["bar", "restaurant", "patisserie", "fast-food"];
const VENUE_KIND = "espace-de-fetes";
/** Ordre d'affichage et clés i18n (menu.tag.*) des étiquettes autorisées en base. */
const TAGS = [
  { value: "nouveau", key: "nouveau" },
  { value: "best-seller", key: "bestSeller" },
  { value: "maison", key: "maison" },
  { value: "vegetarien", key: "vegetarien" },
  { value: "epice", key: "epice" },
];
const PANEL_ID = "menu-panel";
const HEADER_OFFSET = 88;

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const root = ref(null);
const body = ref(null);
const catNav = ref(null);
const now = useNow();
useReveal(root);

const settingsStore = useSettingsStore();
const polesStore = usePolesStore();
const categoriesStore = useMenuCategoriesStore();
const itemsStore = useMenuItemsStore();
const promotionsStore = usePromotionsStore();

onMounted(() => {
  /* L'accueil charge catégories et plats en différé : sans ça, une arrivée directe sur /carte resterait vide. */
  [polesStore, categoriesStore, itemsStore, promotionsStore, settingsStore].forEach((store) => store.load());
});

const loading = computed(() => ![polesStore, categoriesStore, itemsStore].every(isSettled));
const whatsapp = computed(() => settingsStore.row?.whatsapp || "");

const tagLabels = computed(() => new Map(TAGS.map((tag) => [tag.value, t(`menu.tag.${tag.key}`)])));

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const tabs = computed(() => {
  const usedKinds = new Set();
  return polesStore.items
    .filter((pole) => pole.kind !== VENUE_KIND)
    .map((pole) => {
      let key = pole.slug;
      if (MENU_KINDS.includes(pole.kind) && !usedKinds.has(pole.kind)) {
        key = pole.kind;
        usedKinds.add(pole.kind);
      }
      return { key, id: pole.id, slug: pole.slug, name: pole.name, tagline: pole.tagline || "", count: 0 };
    });
});

const tabByPole = computed(() => new Map(tabs.value.map((tab) => [tab.id, tab])));

const categories = computed(() => categoriesStore.items.filter((category) => tabByPole.value.has(category.pole_id)));
const categoryById = computed(() => new Map(categories.value.map((category) => [category.id, category])));

const entries = computed(() =>
  itemsStore.items
    .filter((item) => categoryById.value.has(item.category_id))
    .map((item) => {
      const category = categoryById.value.get(item.category_id);
      const tab = tabByPole.value.get(category.pole_id);
      const tags = TAGS.filter((tag) => Array.isArray(item.tags) && item.tags.includes(tag.value)).map((tag) => ({
        value: tag.value,
        label: tagLabels.value.get(tag.value),
      }));
      return {
        key: item.id || item.slug,
        categoryId: category.id,
        category: category.name,
        poleKey: tab.key,
        pole: tab.name,
        name: item.name,
        description: item.description || "",
        price: formatFcfa(item.prix_fcfa),
        hasPrice: item.prix_fcfa != null && item.prix_fcfa !== "",
        image: mediaSrc(item.image),
        tags,
        out: item.is_available === false,
        haystack: normalize([item.name, item.description, category.name, ...tags.map((tag) => tag.label)].join(" ")),
      };
    })
);

const countByTab = computed(() => {
  const counts = new Map();
  entries.value.forEach((entry) => counts.set(entry.poleKey, (counts.get(entry.poleKey) || 0) + 1));
  return counts;
});

const tabsWithCount = computed(() => tabs.value.map((tab) => ({ ...tab, count: countByTab.value.get(tab.key) || 0 })));

/* ---- Onglet actif = hash de l'URL ---- */
const hashValue = computed(() => {
  try {
    return decodeURIComponent(route.hash.replace(/^#/, ""));
  } catch {
    return "";
  }
});

const activeTab = computed(() => {
  const list = tabsWithCount.value;
  const hash = hashValue.value;
  if (!list.length) return null;
  const direct = hash && list.find((tab) => tab.key === hash || tab.slug === hash);
  if (direct) return direct;
  if (hash.startsWith("cat-")) {
    const category = categories.value.find((item) => item.slug === hash.slice(4));
    const owner = category && tabByPole.value.get(category.pole_id);
    if (owner) return list.find((tab) => tab.key === owner.key);
  }
  return list.find((tab) => tab.count > 0) || list[0];
});

/* ---- Recherche et étiquettes ---- */
const query = ref("");
const selectedTags = ref([]);
const terms = computed(() => normalize(query.value).split(/\s+/).filter(Boolean));
const searching = computed(() => terms.value.length > 0);
const hasFilters = computed(() => searching.value || selectedTags.value.length > 0);

/** Recherche dans toute la carte ; sans recherche, l'onglet actif seulement. */
const scopeEntries = computed(() =>
  searching.value ? entries.value : entries.value.filter((entry) => entry.poleKey === activeTab.value?.key)
);

const availableTags = computed(() => {
  const present = new Set(scopeEntries.value.flatMap((entry) => entry.tags.map((tag) => tag.value)));
  selectedTags.value.forEach((value) => present.add(value));
  return TAGS.filter((tag) => present.has(tag.value)).map((tag) => ({ value: tag.value, label: tagLabels.value.get(tag.value) }));
});

function matches(entry) {
  if (!terms.value.every((term) => entry.haystack.includes(term))) return false;
  return selectedTags.value.every((value) => entry.tags.some((tag) => tag.value === value));
}

const groups = computed(() => {
  const byCategory = new Map();
  scopeEntries.value.forEach((entry) => {
    if (!matches(entry)) return;
    if (!byCategory.has(entry.categoryId)) byCategory.set(entry.categoryId, []);
    byCategory.get(entry.categoryId).push(entry);
  });
  const tabOrder = new Map(tabs.value.map((tab, index) => [tab.key, index]));
  return categories.value
    .filter((category) => byCategory.has(category.id))
    .map((category) => {
      const tab = tabByPole.value.get(category.pole_id);
      return {
        id: `cat-${category.slug}`,
        name: category.name,
        pole: searching.value ? tab.name : "",
        order: tabOrder.get(tab.key),
        items: byCategory.get(category.id),
      };
    })
    .sort((a, b) => a.order - b.order);
});

const resultCount = computed(() => groups.value.reduce((total, group) => total + group.items.length, 0));

function resetFilters() {
  query.value = "";
  selectedTags.value = [];
}

function scrollToY(top) {
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(top, { duration: 0.8 });
    return;
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
}

function selectTab(key) {
  if (searching.value) query.value = "";
  if (key !== activeTab.value?.key) router.replace({ hash: `#${key}` });
  /* Changement d'onglet en bas de liste : revenir au début de la carte, pas au milieu de la suivante. */
  const top = body.value?.getBoundingClientRect().top;
  if (top != null && top < HEADER_OFFSET) scrollToY(window.scrollY + top - HEADER_OFFSET);
}

/* Lien direct vers une catégorie (/carte#cat-entrees) : l'onglet suit, puis défilement une fois la liste rendue. */
watch(
  () => [loading.value, hashValue.value],
  async ([isLoading, hash]) => {
    if (isLoading || !hash.startsWith("cat-")) return;
    await nextTick();
    catNav.value?.scrollToCategory(hash);
  },
  { immediate: true }
);

/* ---- Fiche plat ---- */
const detail = ref(null);

function openItem(entry) {
  detail.value = entry;
}

/* ---- Promotion « carte » ---- */
const promo = computed(
  () =>
    promotionsStore.items.find((item) => {
      const placements = Array.isArray(item.placements) ? item.placements : [];
      return placements.includes("carte") && Date.parse(item.starts_at) <= now.value && now.value < Date.parse(item.ends_at);
    }) || null
);

useHead({
  title: computed(() => t("menu.metaTitle", { name: site.name, city: site.city })),
  meta: [
    {
      name: "description",
      content: computed(() => t("menu.metaDescription", { city: site.city })),
    },
  ],
});
</script>

<style scoped>
.menu-page {
  /* Hauteur de .site-header-bar : la nav des catégories se colle juste dessous. */
  --menu-sticky-top: 76px;
  gap: clamp(24px, 4vw, 40px);
  padding: clamp(24px, 6vw, 72px) 0 24px;
}

.menu-hero {
  display: grid;
  gap: 16px;
}

.menu-body {
  display: grid;
  gap: 20px;
  min-width: 0;
}

/* Bloc (pas grille) : la nav collante doit rester collée sur toute la hauteur du panneau. */
.menu-panel {
  display: block;
  min-width: 0;
}

.menu-tagline {
  margin: 0 0 16px;
  color: var(--ink-soft);
  font-size: var(--text-body);
  line-height: 1.45;
}

.menu-promo {
  margin-top: clamp(40px, 8vw, 88px);
}

.menu-loading {
  display: grid;
  gap: 20px;
}

.menu-sk-tabs {
  display: flex;
  gap: 8px;
  overflow: hidden;
}

.menu-sk-tab,
.menu-sk-search {
  display: block;
  flex: none;
  width: 112px;
  height: 46px;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--ink) 9%, transparent);
  animation: sk-pulse 1.4s ease-in-out infinite;
}

.menu-sk-search {
  width: 100%;
  height: 52px;
}

.menu-sk-list {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.menu-sk-card {
  height: 112px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 20px;
}

@media (min-width: 768px) {
  .menu-sk-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .menu-sk-tab,
  .menu-sk-search {
    animation: none;
  }
}
</style>
