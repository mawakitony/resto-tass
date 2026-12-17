<template>
  <div ref="root" class="public-page events-page">
    <header class="hero events-hero">
      <SectionHeader as="h1" motion="hero" :eyebrow="t('events.eyebrow', { name: site.name, city: site.city })" :title="t('events.title')" />
      <p class="public-lead">{{ t("events.lead") }}</p>
    </header>

    <ul v-if="loading" class="events-grid" aria-busy="true">
      <li v-for="n in 3" :key="n" class="events-sk" aria-hidden="true">
        <span class="events-sk-media sk-block"></span>
        <span class="events-sk-line sk-block"></span>
        <span class="events-sk-title sk-block"></span>
      </li>
    </ul>

    <div v-else-if="!upcoming.length && !past.length" class="events-empty">
      <h2 class="events-empty-title">{{ t("events.empty.noneTitle") }}</h2>
      <p class="events-empty-text">{{ t("events.empty.noneText") }}</p>
      <p v-if="dev" class="events-empty-text dev-placeholder">{{ t("events.empty.noneDev") }}</p>
      <div v-if="waHref" class="public-actions">
        <Button :href="waHref" external arrow>{{ t("events.empty.whatsapp") }}</Button>
      </div>
    </div>

    <template v-else>
      <section class="home-section" aria-labelledby="events-upcoming">
        <SectionHeader id="events-upcoming" :eyebrow="t('events.upcoming.eyebrow')" :title="t('events.upcoming.title')" />
        <ul v-if="upcoming.length" class="events-grid" data-reveal-stagger>
          <li v-for="(card, index) in upcoming" :key="card.slug">
            <EventCard :card="card" :priority="index === 0" />
          </li>
        </ul>
        <div v-else class="events-empty">
          <h3 class="events-empty-title">{{ t("events.empty.upcomingTitle") }}</h3>
          <p class="events-empty-text">{{ t("events.empty.upcomingText") }}</p>
          <div v-if="waHref" class="public-actions">
            <Button :href="waHref" external arrow>{{ t("events.empty.whatsapp") }}</Button>
          </div>
        </div>
      </section>

      <section v-if="past.length" class="home-section" aria-labelledby="events-past">
        <SectionHeader id="events-past" :eyebrow="t('events.past.eyebrow')" :title="t('events.past.title')" />
        <ul class="events-grid is-past" data-reveal-stagger>
          <li v-for="card in past" :key="card.slug">
            <EventCard :card="card" compact />
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import Button from "../components/ui/Button.vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import EventCard from "../components/events/EventCard.vue";
import { useReveal } from "../composables/useReveal";
import { useNow } from "../composables/useNow";
import { site } from "../config/site.js";
import { bootstrap, hasSnapshot } from "../lib/bootstrap.js";
import { mediaSrc } from "../lib/content.js";
import { entryLabel, isUpcoming } from "../lib/events.js";
import { formatDay, formatTimeOf } from "../lib/hours.js";
import { whatsappUrl } from "../lib/whatsapp.js";
import { isSettled, useEventsStore, usePolesStore, useSettingsStore } from "../stores";

const { t, locale } = useI18n();
const root = ref(null);
const now = useNow();
const dev = import.meta.env.DEV;
useReveal(root);

const eventsStore = useEventsStore();
const polesStore = usePolesStore();
const settingsStore = useSettingsStore();

onMounted(() => {
  /* Arrivée directe sur /evenements : l'accueil charge ces stores en différé. */
  [eventsStore, polesStore, settingsStore].forEach((store) => store.load());
});

const waHref = computed(() => whatsappUrl(settingsStore.row?.whatsapp));
const poleNames = computed(() => new Map(polesStore.items.map((pole) => [pole.id, pole.name])));

function toCard(event, past) {
  return {
    slug: event.slug,
    title: event.title,
    subtitle: event.subtitle || "",
    iso: event.starts_at,
    date: past
      ? formatDay(event.starts_at, locale.value, { weekday: null, year: "numeric" })
      : formatDay(event.starts_at, locale.value),
    time: past ? "" : formatTimeOf(event.starts_at),
    venue: event.venue_label || poleNames.value.get(event.venue_pole_id) || "",
    price: past ? "" : entryLabel(event, t),
    image: mediaSrc(past ? event.cover_image || event.poster : event.poster || event.cover_image),
    status: past ? "past" : Date.parse(event.starts_at) <= now.value ? "live" : "upcoming",
  };
}

/** Premier à venir depuis l'instantané : affichable avant la réponse Supabase (LCP). */
const seededUpcoming = computed(() => {
  const event = bootstrap.nextEvent;
  if (!hasSnapshot || !event?.slug || !isUpcoming(event, now.value)) return [];
  return [toCard(event, false)];
});

const loading = computed(() => !isSettled(eventsStore) && !seededUpcoming.value.length);

const upcoming = computed(() => {
  if (!isSettled(eventsStore)) return seededUpcoming.value;
  return eventsStore.items
    .filter((event) => isUpcoming(event, now.value))
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
    .map((event) => toCard(event, false));
});

const past = computed(() => {
  if (!isSettled(eventsStore)) return [];
  return eventsStore.items
    .filter((event) => !isUpcoming(event, now.value))
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))
    .map((event) => toCard(event, true));
});

useHead({
  title: computed(() => t("events.metaTitle", { name: site.name, city: site.city })),
  meta: [
    {
      name: "description",
      content: computed(() => t("events.metaDescription", { city: site.city })),
    },
  ],
});
</script>

<style scoped>
.events-page {
  gap: clamp(48px, 8vw, 104px);
  padding: clamp(24px, 6vw, 72px) 0 24px;
}

.events-hero {
  display: grid;
  gap: 16px;
}

.events-grid {
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.events-grid.is-past {
  gap: 12px;
}

.events-sk {
  display: grid;
  gap: 12px;
  padding-bottom: 20px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
}

.events-sk-media {
  aspect-ratio: 4 / 5;
  height: auto;
}

.events-sk-line,
.events-sk-title {
  width: 55%;
  height: 14px;
  margin-inline: 18px;
  border-radius: 6px;
}

.events-sk-title {
  width: 75%;
  height: 28px;
}

.events-empty {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: clamp(28px, 5vw, 48px) clamp(22px, 4vw, 40px);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-card);
}

.events-empty-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 1.25rem + 1vw, 2rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.events-empty-text {
  max-width: 52ch;
  margin: 0;
  color: var(--ink-soft);
  font-size: var(--text-body);
  line-height: 1.5;
}

.events-empty .public-actions {
  margin-top: 8px;
}

@media (max-width: 639px) {
  .events-empty .public-actions :deep(.ui-btn) {
    width: 100%;
  }
}

@media (min-width: 640px) {
  .events-grid,
  .events-grid.is-past {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
  }
}

@media (min-width: 1024px) {
  .events-grid,
  .events-grid.is-past {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
