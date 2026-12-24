<template>
  <div ref="root" class="public-page home">
    <div v-if="announceSlot" class="home-announce-slot">
      <AnnouncementStrip v-if="visibleAnnouncement" :key="visibleAnnouncement.id" :announcement="visibleAnnouncement" @dismiss="dismissAnnouncement" />
    </div>
    <HomeHero
      :settings="settings"
      :poles="poles"
      :status="status"
      :ready="settingsReady"
      :chips-ready="settingsReady && isSettled(polesStore)"
      :poles-ready="isSettled(polesStore)"
      :featured="heroFeatured"
      :next-event="heroEvent"
      :gallery="galleryStore.items"
    />
    <HomeSlot v-slot="{ loading }" name="poles" :state="polesState">
      <PoleCards :loading="loading" :poles="poles" :hours="hours" :now="now" />
    </HomeSlot>
    <!-- Sous le fold : montés après LCP/idle ou interaction — hors fenêtre TBT. -->
    <template v-if="belowFold">
      <HomeSlot v-slot="{ loading }" name="nextEvent" :state="nextEventState">
        <NextEvent :loading="loading" :event="nextEvent" :venue-name="nextEvent ? poleName(nextEvent.venue_pole_id) : ''" :now="now" />
      </HomeSlot>
      <HomeSlot v-slot="{ loading }" name="featured" :state="featuredState">
        <FeaturedItems :loading="loading" :items="featured" :categories="categoriesStore.items" :poles="poles" />
      </HomeSlot>
      <HomeSlot v-slot="{ loading }" name="promo" :state="promoState">
        <PromoCard :loading="loading" :promo="promo" />
      </HomeSlot>
      <HomeSlot v-slot="{ loading }" name="past" :state="pastState">
        <PastEvents :loading="loading" :events="pastEvents" />
      </HomeSlot>
      <HomeSlot v-slot="{ loading }" name="gallery" :state="galleryState">
        <GalleryExtract :loading="loading" :items="galleryItems" />
      </HomeSlot>
      <!-- Sous la galerie : leur arrivée ne déplace que le pied de page, hors écran. -->
      <Testimonials
        :items="testimonialsStore.items"
        :ready="reviewsReady"
        :google-url="settings.google_reviews_url || ''"
      />
      <PracticalInfo v-if="showInfo" :settings="settings" :hours="hours" :now="now" />
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import AnnouncementStrip from "../components/home/AnnouncementStrip.vue";
import HomeHero from "../components/home/HomeHero.vue";
import HomeSlot from "../components/home/HomeSlot.vue";
import PoleCards from "../components/home/PoleCards.vue";
import NextEvent from "../components/home/NextEvent.vue";
import FeaturedItems from "../components/home/FeaturedItems.vue";
import PromoCard from "../components/home/PromoCard.vue";
import PastEvents from "../components/home/PastEvents.vue";
import GalleryExtract from "../components/home/GalleryExtract.vue";
import Testimonials from "../components/home/Testimonials.vue";
import PracticalInfo from "../components/home/PracticalInfo.vue";
import { useBelowFold } from "../composables/useBelowFold";
import { useReveal } from "../composables/useReveal";
import { useCursorBadge } from "../composables/useCursorBadge";
import { useNow } from "../composables/useNow";
import { site } from "../config/site.js";
import { bootstrap, hasSnapshot, snapshotCount } from "../lib/bootstrap.js";
import { serializeJsonLd } from "../lib/eventJsonLd.js";
import { eventEnd, isUpcoming } from "../lib/events.js";
import { restaurantJsonLd } from "../lib/restaurantJsonLd.js";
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

const FEATURED_MAX = 8;
const GALLERY_MAX = 8;
const PAST_MAX = 6;

/**
 * Test uniquement (dev, ou build avec VITE_EMPTY_HOOK=1) : ?empty=poles,nextEvent,featured,promo,past,gallery,announce
 * force ces sections vides comme si l'instantané le disait ; avec &emptyMode=late, elles passent
 * par le squelette puis deviennent vides au chargement. Voir scripts/test-empty-sections.mjs.
 */
const EMPTY_HOOK = import.meta.env.DEV || import.meta.env.VITE_EMPTY_HOOK === "1";
const route = useRoute();
const forcedEmpty = new Set(
  EMPTY_HOOK
    ? String(route.query.empty || "")
        .split(",")
        .map((key) => key.trim())
        .filter(Boolean)
    : []
);
const lateEmpty = EMPTY_HOOK && route.query.emptyMode === "late";

const { t } = useI18n();
const root = ref(null);
const now = useNow();
/* Tests ?empty= : tout monter tout de suite pour mesurer les trous / CLS. */
const belowFold = EMPTY_HOOK ? ref(true) : useBelowFold();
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

const nextEvent = computed(() =>
  eventsStore.items
    .filter((event) => isUpcoming(event, now.value))
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0] || null
);

const pastEvents = computed(() =>
  eventsStore.items
    .filter((event) => !isUpcoming(event, now.value))
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))
    .slice(0, PAST_MAX)
);

const featured = computed(() => itemsStore.items.filter((item) => item.is_featured).slice(0, FEATURED_MAX));
/* L'instantané fige la carte du premier affichage : un plat chargé ensuite ne doit pas remplacer le texte déjà visible. */
const heroFeatured = computed(() => bootstrap.featuredItem || featured.value[0] || null);
const heroEvent = computed(() => {
  if (bootstrap.nextEvent && eventEnd(bootstrap.nextEvent) > now.value) return bootstrap.nextEvent;
  return nextEvent.value;
});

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
  if (forcedEmpty.has("announce")) return null;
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

const visibleAnnouncement = computed(() =>
  announcement.value && !announcementDismissed(announcement.value.id) ? announcement.value : null
);

/**
 * Place du bandeau décidée avant le premier rendu, d'après les données chargées ou, au premier
 * affichage, l'instantané de build (réglages + promotions « bandeau » en cours). Sans annonce : aucune place.
 * Une annonce apparue après le build ne s'affiche qu'au prochain affichage de la page ;
 * seule la fermeture par l'utilisateur retire la place.
 */
const announceSlot = ref(Boolean(visibleAnnouncement.value));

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

/**
 * Tant que les stores chargent : squelette, sauf si l'instantané de build annonce la section
 * vide (`predictedEmpty`) — elle n'est alors jamais insérée au premier écran.
 */
function sectionState(key, stores, hasContent, predictedEmpty) {
  const forced = forcedEmpty.has(key);
  const startEmpty = predictedEmpty || (forced && !lateEmpty);
  return computed(() => {
    if (!stores.every(isSettled)) return startEmpty ? "empty" : "loading";
    return !forced && hasContent() ? "ready" : "empty";
  });
}

const snapshotNextEvent = bootstrap.nextEvent && eventEnd(bootstrap.nextEvent) > now.value;

const polesState = sectionState("poles", [polesStore, settingsStore], () => poles.value.length > 0, snapshotCount("poles") === 0);
const nextEventState = sectionState("nextEvent", [eventsStore, polesStore], () => Boolean(nextEvent.value), hasSnapshot && !snapshotNextEvent);
const featuredState = sectionState(
  "featured",
  [itemsStore, categoriesStore, polesStore],
  () => featured.value.length > 0,
  snapshotCount("featured") === 0
);
const promoState = sectionState("promo", [promotionsStore], () => Boolean(promo.value), hasSnapshot && !promo.value);
const pastState = sectionState("past", [eventsStore], () => pastEvents.value.length > 0, false);
const galleryState = sectionState("gallery", [galleryStore], () => galleryItems.value.length > 0, snapshotCount("gallery") === 0);

const reviewsReady = computed(() => isSettled(testimonialsStore) || snapshotCount("testimonials") === 0);

watch(
  belowFold,
  (ready) => {
    if (ready) testimonialsStore.load();
  },
  { immediate: true }
);

const showInfo = computed(() => {
  const value = settings.value;
  return Boolean(value.address || value.neighborhood || value.phone || value.whatsapp || hasHours(hours.value) || value.latitude != null || value.maps_url);
});

const homeDescription = computed(
  () => settings.value.short_description || t("home.metaDescription", { name: site.name, city: site.city })
);

useHead({
  title: computed(() => t("home.metaTitle", { name: site.name, city: site.city })),
  meta: [
    {
      name: "description",
      content: homeDescription,
    },
  ],
  script: computed(() => {
    if (!settingsReady.value) return [];
    const data = restaurantJsonLd({ settings: settings.value, poles: poles.value });
    return [{ key: "restaurant-jsonld", type: "application/ld+json", innerHTML: serializeJsonLd(data) }];
  }),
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
