<template>
  <div ref="root" class="public-page home">
    <div v-if="announceSlot" class="home-announce-slot">
      <AnnouncementStrip v-if="visibleAnnouncement" :key="visibleAnnouncement.id" :announcement="visibleAnnouncement" @dismiss="dismissAnnouncement" />
    </div>
    <HomeHero :settings="settings" :poles="poles" :status="status" :ready="settingsReady" :chips-ready="settingsReady && isSettled(polesStore)" />
    <HomeSlot v-slot="{ loading }" :state="polesState">
      <PoleCards :loading="loading" :poles="poles" :hours="hours" :now="now" />
    </HomeSlot>
    <HomeSlot v-slot="{ loading }" :state="nextEventState">
      <NextEvent :loading="loading" :event="nextEvent" :venue-name="nextEvent ? poleName(nextEvent.venue_pole_id) : ''" :now="now" />
    </HomeSlot>
    <HomeSlot v-slot="{ loading }" :state="featuredState">
      <FeaturedItems :loading="loading" :items="featured" :categories="categoriesStore.items" :poles="poles" />
    </HomeSlot>
    <HomeSlot v-slot="{ loading }" :state="promoState">
      <PromoCard :loading="loading" :promo="promo" />
    </HomeSlot>
    <HomeSlot v-slot="{ loading }" :state="pastState">
      <PastEvents :loading="loading" :events="pastEvents" />
    </HomeSlot>
    <HomeSlot v-slot="{ loading }" :state="galleryState">
      <GalleryExtract :loading="loading" :items="galleryItems" />
    </HomeSlot>
    <!-- Sous la galerie : leur arrivée ne déplace que le pied de page, hors écran. -->
    <Testimonials v-if="testimonialsStore.items.length" :items="testimonialsStore.items" />
    <PracticalInfo v-if="showInfo" :settings="settings" :hours="hours" :now="now" />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import AnnouncementStrip from "../components/home/AnnouncementStrip.vue";
import HomeHero from "../components/home/HomeHero.vue";
import HomeSlot from "../components/home/HomeSlot.vue";
import { useReveal } from "../composables/useReveal";
import { useCursorBadge } from "../composables/useCursorBadge";
import { useNow } from "../composables/useNow";
import { site } from "../config/site.js";
import { hasHours, openStatus, parseHours } from "../lib/hours.js";
import {
  isSettled,
  useEventsStore,
  useGalleryStore,
  useMenuCategoriesStore,
  useMenuItemsStore,
  usePolesStore,
  usePromotionsStore,
  useSettingsStore,
  useTestimonialsStore,
} from "../stores";

/* Sections sous le fold : chargées en async pour alléger le parse/compile du premier paint. */
const PoleCards = defineAsyncComponent(() => import("../components/home/PoleCards.vue"));
const NextEvent = defineAsyncComponent(() => import("../components/home/NextEvent.vue"));
const FeaturedItems = defineAsyncComponent(() => import("../components/home/FeaturedItems.vue"));
const PromoCard = defineAsyncComponent(() => import("../components/home/PromoCard.vue"));
const PastEvents = defineAsyncComponent(() => import("../components/home/PastEvents.vue"));
const GalleryExtract = defineAsyncComponent(() => import("../components/home/GalleryExtract.vue"));
const Testimonials = defineAsyncComponent(() => import("../components/home/Testimonials.vue"));
const PracticalInfo = defineAsyncComponent(() => import("../components/home/PracticalInfo.vue"));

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
const settingsReady = computed(() => isSettled(settingsStore));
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

const ANNOUNCE_DISMISSED = "announce:";

function announcementDismissed(id) {
  try {
    return sessionStorage.getItem(`${ANNOUNCE_DISMISSED}${id}`) === "1";
  } catch {
    return false;
  }
}

const announceSettled = computed(() => isSettled(settingsStore) && isSettled(promotionsStore));
const visibleAnnouncement = computed(() =>
  announcement.value && !announcementDismissed(announcement.value.id) ? announcement.value : null
);

/**
 * Place du bandeau décidée avant le premier rendu : connue → seulement s'il y a une annonce ;
 * inconnue → réservée (hauteur fixe) et conservée même si l'annonce s'avère absente.
 * Seule la fermeture par l'utilisateur la retire.
 */
const announceSlot = ref(announceSettled.value ? Boolean(visibleAnnouncement.value) : true);

function dismissAnnouncement() {
  try {
    sessionStorage.setItem(`${ANNOUNCE_DISMISSED}${announcement.value?.id}`, "1");
  } catch {
    /* navigation privée */
  }
  announceSlot.value = false;
}

const galleryItems = computed(() =>
  galleryStore.items
    .filter((item) => (item.type === "video" ? item.video?.path && item.video?.poster?.path : item.image?.path))
    .slice(0, GALLERY_MAX)
);

function sectionState(stores, hasContent) {
  return computed(() => {
    if (!stores.every(isSettled)) return "loading";
    return hasContent() ? "ready" : "empty";
  });
}

const polesState = sectionState([polesStore, settingsStore], () => poles.value.length > 0);
const nextEventState = sectionState([eventsStore, polesStore], () => Boolean(nextEvent.value));
const featuredState = sectionState([itemsStore, categoriesStore, polesStore], () => featured.value.length > 0);
const promoState = sectionState([promotionsStore], () => Boolean(promo.value));
const pastState = sectionState([eventsStore], () => pastEvents.value.length > 0);
const galleryState = sectionState([galleryStore], () => galleryItems.value.length > 0);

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

/* Hauteur fixe, vide ou pleine : l'annonce ne pousse jamais le contenu. */
.home-announce-slot {
  --announce-h: 52px;
  --announce-lines: 2;
  height: var(--announce-h);
  margin-top: 8px;
  margin-bottom: calc(24px - var(--home-gap));
}

@media (max-width: 639px) {
  .home-announce-slot {
    --announce-h: 64px;
    --announce-lines: 3;
  }
}
</style>
