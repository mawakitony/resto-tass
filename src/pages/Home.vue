<template>
  <div ref="root" class="public-page home">
    <div class="home-announce-slot" :class="{ 'is-reserved': reserveAnnounce }">
      <AnnouncementStrip v-if="announcement" :key="announcement.id" class="home-announce" :announcement="announcement" />
    </div>
    <HomeHero :settings="settings" :poles="poles" :status="status" :ready="settingsReady" />
    <PoleCards v-if="poles.length" :poles="poles" :hours="hours" :now="now" />
    <NextEvent v-if="nextEvent" :event="nextEvent" :venue-name="poleName(nextEvent.venue_pole_id)" :now="now" />
    <FeaturedItems v-if="featured.length" :items="featured" :categories="categoriesStore.items" :poles="poles" />
    <PromoCard v-if="promo" :promo="promo" />
    <PastEvents v-if="pastEvents.length" :events="pastEvents" />
    <GalleryExtract v-if="galleryItems.length" :items="galleryItems" />
    <Testimonials v-if="testimonialsStore.items.length" :items="testimonialsStore.items" />
    <PracticalInfo v-if="showInfo" :settings="settings" :hours="hours" :now="now" />
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import AnnouncementStrip from "../components/home/AnnouncementStrip.vue";
import HomeHero from "../components/home/HomeHero.vue";
import PoleCards from "../components/home/PoleCards.vue";
import NextEvent from "../components/home/NextEvent.vue";
import FeaturedItems from "../components/home/FeaturedItems.vue";
import PromoCard from "../components/home/PromoCard.vue";
import PastEvents from "../components/home/PastEvents.vue";
import GalleryExtract from "../components/home/GalleryExtract.vue";
import Testimonials from "../components/home/Testimonials.vue";
import PracticalInfo from "../components/home/PracticalInfo.vue";
import { useReveal } from "../composables/useReveal";
import { useCursorBadge } from "../composables/useCursorBadge";
import { useNow } from "../composables/useNow";
import { site } from "../config/site.js";
import { hasHours, openStatus, parseHours } from "../lib/hours.js";
import {
  useEventsStore,
  useGalleryStore,
  useMenuCategoriesStore,
  useMenuItemsStore,
  usePolesStore,
  usePromotionsStore,
  useSettingsStore,
  useTestimonialsStore,
} from "../stores";

const FEATURED_MAX = 8;
const GALLERY_MAX = 8;
const PAST_MAX = 6;
const DEFAULT_EVENT_LENGTH = 6 * 60 * 60 * 1000;

const { t } = useI18n();
const root = ref(null);
const now = useNow();
useReveal(root);
useCursorBadge();

const settingsStore = useSettingsStore();
const polesStore = usePolesStore();
const categoriesStore = useMenuCategoriesStore();
const itemsStore = useMenuItemsStore();
const eventsStore = useEventsStore();
const galleryStore = useGalleryStore();
const promotionsStore = usePromotionsStore();
const testimonialsStore = useTestimonialsStore();

const settings = computed(() => settingsStore.row || {});
const settingsReady = computed(() => settingsStore.status === "ready" || settingsStore.status === "fallback");
const hours = computed(() => parseHours(settings.value.opening_hours));
const status = computed(() => openStatus(hours.value, now.value));
const poles = computed(() => polesStore.items);

function poleName(id) {
  return poles.value.find((pole) => pole.id === id)?.name || "";
}

function eventEnd(event) {
  const end = Date.parse(event.ends_at || "");
  return Number.isFinite(end) ? end : Date.parse(event.starts_at) + DEFAULT_EVENT_LENGTH;
}

/** Valeur calculée par la base (is_upcoming), recoupée avec l'heure courante si l'onglet reste ouvert. */
function isUpcoming(event) {
  return event.is_upcoming !== false && eventEnd(event) > now.value;
}

const nextEvent = computed(() =>
  eventsStore.items
    .filter(isUpcoming)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0] || null
);

const pastEvents = computed(() =>
  eventsStore.items
    .filter((event) => !isUpcoming(event))
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))
    .slice(0, PAST_MAX)
);

const featured = computed(() => itemsStore.items.filter((item) => item.is_featured).slice(0, FEATURED_MAX));

function activePromotion(placement) {
  return (
    promotionsStore.items.find((promo) => {
      const placements = Array.isArray(promo.placements) ? promo.placements : [];
      return placements.includes(placement) && Date.parse(promo.starts_at) <= now.value && now.value < Date.parse(promo.ends_at);
    }) || null
  );
}

const promo = computed(() => activePromotion("accueil"));

const storesLoading = computed(() =>
  [settingsStore, promotionsStore].some((store) => store.status === "idle" || store.status === "loading")
);

const announcement = computed(() => {
  const text = (settings.value.announcement_text || "").trim();
  if (text) {
    const starts = Date.parse(settings.value.announcement_starts_at || "");
    const ends = Date.parse(settings.value.announcement_ends_at || "");
    const started = !Number.isFinite(starts) || starts <= now.value;
    const running = !Number.isFinite(ends) || now.value < ends;
    if (started && running) return { id: `settings-${text.length}-${settings.value.announcement_starts_at || ""}`, title: "", text, link: "" };
  }
  const banner = activePromotion("bandeau");
  if (!banner) return null;
  return { id: `promo-${banner.id || banner.slug}`, title: banner.title, text: banner.body, link: banner.link_url || "" };
});

/** Réserve la place du bandeau pendant le chargement pour éviter un CLS. */
const reserveAnnounce = computed(() => storesLoading.value || Boolean(announcement.value));

const galleryItems = computed(() =>
  galleryStore.items
    .filter((item) => (item.type === "video" ? item.video?.path && item.video?.poster?.path : item.image?.path))
    .slice(0, GALLERY_MAX)
);

const showInfo = computed(() => {
  const value = settings.value;
  return Boolean(value.address || value.neighborhood || value.phone || value.whatsapp || hasHours(hours.value) || value.latitude != null || value.maps_url);
});

useHead({
  title: computed(() => t("home.metaTitle", { name: site.name, city: site.city })),
  meta: [
    {
      name: "description",
      content: computed(() => settings.value.short_description || t("home.subtitle")),
    },
  ],
});
</script>

<style scoped>
.home {
  --home-gap: clamp(72px, 10vw, 128px);
  gap: var(--home-gap);
  padding-bottom: 24px;
}

.home-announce-slot {
  margin-top: 8px;
  margin-bottom: calc(24px - var(--home-gap));
}

.home-announce-slot.is-reserved {
  min-height: 52px;
}

.home-announce {
  margin: 0;
}
</style>
