<template>
  <div ref="root" class="public-page event-page">
    <RouterLink class="ev-back" to="/evenements">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M13 8H3M7 4L3 8l4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      {{ t("events.detail.back") }}
    </RouterLink>

    <div v-if="loading" class="ev-detail" aria-busy="true">
      <div class="ev-poster ev-sk-poster" aria-hidden="true"><span class="sk-block"></span></div>
      <div class="ev-info" aria-hidden="true">
        <span class="ev-sk-line sk-block"></span>
        <span class="ev-sk-title sk-block"></span>
        <span class="ev-sk-line sk-block"></span>
        <span class="sk-btn has-arrow">{{ t("events.detail.book") }}</span>
      </div>
    </div>

    <section v-else-if="!event" class="hero ev-missing">
      <SectionHeader as="h1" motion="hero" :eyebrow="site.name" :title="t('events.detail.notFoundTitle')" />
      <p class="public-lead">{{ t("events.detail.notFoundText") }}</p>
      <div class="public-actions">
        <Button to="/evenements" arrow>{{ t("events.detail.back") }}</Button>
        <Button to="/" variant="ghost">{{ t("pages.back") }}</Button>
      </div>
    </section>

    <template v-else>
      <article class="ev-detail">
        <div class="ev-poster">
          <img
            v-if="poster.src"
            :src="poster.src"
            :srcset="poster.srcset || undefined"
            sizes="(min-width: 900px) 460px, calc(100vw - 40px)"
            :width="poster.width || 1200"
            :height="poster.height || 1600"
            :alt="poster.alt || event.title"
            fetchpriority="high"
            decoding="async"
          />
          <span v-else class="ev-poster-empty" aria-hidden="true">{{ event.title }}</span>
        </div>
        <div class="ev-info">
          <p class="ev-status" :class="`is-${status}`">
            <span v-if="status === 'live'" class="ev-dot" aria-hidden="true"></span>{{ t(`events.status.${status}`) }}
          </p>
          <h1 class="ev-title">{{ event.title }}</h1>
          <p v-if="event.subtitle" class="ev-subtitle">{{ event.subtitle }}</p>
          <p class="ev-date">
            <time :datetime="event.starts_at">{{ dateLabel }}</time>
            <template v-if="untilLabel"> · <time :datetime="event.ends_at">{{ untilLabel }}</time></template>
          </p>
          <ul v-if="venue || price" class="ev-meta">
            <li v-if="venue">{{ venue }}</li>
            <li v-if="price">{{ price }}</li>
          </ul>
          <div v-if="!isPast && (booking || whatsapp.href)" class="public-actions ev-actions">
            <Button v-if="booking" :to="booking.to" :href="booking.href" :external="Boolean(booking.href)" arrow>{{ t("events.detail.book") }}</Button>
            <Button v-if="whatsapp.href" :href="whatsapp.href" external :variant="booking ? 'ghost' : 'primary'" :arrow="!booking">{{ whatsapp.label }}</Button>
          </div>
          <p v-if="isPast" class="ev-past-note">{{ t("events.detail.pastNote") }}</p>
          <p v-if="event.description" class="ev-description">{{ event.description }}</p>
        </div>
      </article>

      <EventGallery v-if="isPast && (event.video || media.length)" :title="event.title" :video="event.video" :media="media" />

      <div v-if="isPast" class="public-actions">
        <Button to="/evenements" variant="ghost" arrow>{{ t("events.detail.upcomingLink") }}</Button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import Button from "../components/ui/Button.vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import EventGallery from "../components/events/EventGallery.vue";
import { useReveal } from "../composables/useReveal";
import { useNow } from "../composables/useNow";
import { site } from "../config/site.js";
import { mediaSrc } from "../lib/content.js";
import { entryLabel, eventBooking, eventEnd, isUpcoming } from "../lib/events.js";
import { eventJsonLd, serializeJsonLd, siteOrigin } from "../lib/eventJsonLd.js";
import { formatDay, formatTimeOf } from "../lib/hours.js";
import { whatsappUrl } from "../lib/whatsapp.js";
import { isSettled, useEventMediaStore, useEventsStore, usePolesStore, useSettingsStore } from "../stores";

const DAY = 24 * 60 * 60 * 1000;
const DESCRIPTION_MAX = 160;

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const root = ref(null);
const now = useNow();
useReveal(root);

const eventsStore = useEventsStore();
const eventMediaStore = useEventMediaStore();
const polesStore = usePolesStore();
const settingsStore = useSettingsStore();

onMounted(() => {
  [eventsStore, eventMediaStore, polesStore, settingsStore].forEach((store) => store.load());
});

const event = computed(() => eventsStore.items.find((item) => item.slug === route.params.slug) || null);
/* Lien direct : l'événement peut ne pas être encore chargé ; « introuvable » seulement une fois la liste connue. */
const loading = computed(() => !event.value && !isSettled(eventsStore));
const settings = computed(() => settingsStore.row || {});

const upcoming = computed(() => Boolean(event.value) && isUpcoming(event.value, now.value));
const isPast = computed(() => Boolean(event.value) && !upcoming.value);
const status = computed(() => {
  if (isPast.value) return "past";
  return Date.parse(event.value?.starts_at) <= now.value ? "live" : "upcoming";
});

const poster = computed(() => mediaSrc(event.value?.poster || event.value?.cover_image));
const venue = computed(() => {
  if (!event.value) return "";
  return event.value.venue_label || polesStore.items.find((pole) => pole.id === event.value.venue_pole_id)?.name || "";
});
const price = computed(() => entryLabel(event.value, t));

const dayLabel = computed(() => formatDay(event.value?.starts_at, locale.value, { year: "numeric" }));
const dateLabel = computed(() => `${dayLabel.value} · ${formatTimeOf(event.value?.starts_at)}`);
const untilLabel = computed(() => {
  const ends = event.value?.ends_at;
  if (!ends) return "";
  if (eventEnd(event.value) - Date.parse(event.value.starts_at) < DAY) return t("events.detail.until", { time: formatTimeOf(ends) });
  return t("events.detail.untilDay", { date: formatDay(ends, locale.value) });
});

const booking = computed(() => (upcoming.value ? eventBooking(event.value) : null));
const whatsapp = computed(() => {
  const phone = settings.value.whatsapp;
  if (!event.value || !phone) return { href: "", label: "" };
  const params = { title: event.value.title, date: dayLabel.value };
  const canBook = event.value.booking_enabled !== false;
  return {
    href: whatsappUrl(phone, t(canBook ? "events.detail.whatsappBook" : "events.detail.whatsappAsk", params)),
    label: t(canBook ? "events.detail.bookWhatsapp" : "events.detail.ask"),
  };
});

const media = computed(() => {
  const id = event.value?.id;
  if (!id) return [];
  return eventMediaStore.items.filter((item) => item.event_id === id);
});

const jsonLd = computed(() => {
  if (!event.value || !upcoming.value) return null;
  return eventJsonLd(event.value, {
    venue: venue.value,
    settings: settings.value,
    image: poster.value.src,
    resolve: (to) => router.resolve(to).href,
  });
});

const metaDescription = computed(() => {
  const value = event.value;
  if (!value) return t("events.detail.notFoundText");
  const text = (value.subtitle || value.description || "").replace(/\s+/g, " ").trim();
  if (!text) return `${value.title} · ${dayLabel.value}`;
  return text.length > DESCRIPTION_MAX ? `${text.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…` : text;
});

useHead({
  title: computed(() => {
    if (event.value) return t("events.detail.metaTitle", { title: event.value.title, date: dayLabel.value, name: site.name });
    if (loading.value) return `${t("pages.event")} · ${site.name}`;
    return `${t("events.detail.notFoundTitle")} · ${site.name}`;
  }),
  meta: computed(() => {
    const tags = [{ name: "description", content: metaDescription.value }];
    if (!loading.value && !event.value) tags.push({ name: "robots", content: "noindex" });
    if (event.value) {
      const origin = siteOrigin();
      const image = poster.value.src || `${origin}/og-image.jpg`;
      const title = t("events.detail.metaTitle", { title: event.value.title, date: dayLabel.value, name: site.name });
      const pageUrl = `${origin}/evenements/${event.value.slug}`;
      tags.push(
        { property: "og:title", content: title },
        { property: "og:description", content: metaDescription.value },
        { property: "og:image", content: image },
        { property: "og:url", content: pageUrl },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:image", content: image }
      );
    }
    return tags;
  }),
  script: computed(() =>
    jsonLd.value ? [{ key: "event-jsonld", type: "application/ld+json", innerHTML: serializeJsonLd(jsonLd.value) }] : []
  ),
});
</script>

<style scoped>
.event-page {
  gap: clamp(40px, 7vw, 88px);
  padding: clamp(16px, 4vw, 40px) 0 24px;
}

.ev-back {
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 8px;
  min-height: 44px;
  margin-bottom: calc(-1 * clamp(24px, 5vw, 64px));
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-decoration: none;
  text-transform: uppercase;
}

.ev-back:hover {
  color: var(--ink);
}

.ev-back:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
  border-radius: 6px;
}

.ev-missing {
  gap: 24px;
}

.ev-detail {
  display: grid;
  gap: 24px;
  align-items: start;
}

/* Affiche entière (jamais rognée) : texte et dates imprimés restent lisibles. */
.ev-poster {
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: var(--radius-card);
  background: var(--ink-section);
}

.ev-poster img {
  display: block;
  width: 100%;
  height: auto;
  max-height: 72svh;
  object-fit: contain;
}

.ev-poster-empty {
  display: grid;
  width: 100%;
  aspect-ratio: 4 / 3;
  place-items: center;
  padding: 24px;
  color: var(--ink-section-text);
  font-family: var(--font-serif);
  font-size: 2rem;
  font-style: italic;
  text-align: center;
}

.ev-sk-poster {
  aspect-ratio: 4 / 5;
  max-height: 72svh;
  background: transparent;
}

.ev-info {
  display: grid;
  align-content: start;
  gap: 14px;
  min-width: 0;
}

.ev-sk-line,
.ev-sk-title {
  width: 50%;
  height: 14px;
  border-radius: 6px;
}

.ev-sk-title {
  width: 80%;
  height: 44px;
}

.ev-status {
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 8px;
  margin: 0;
  padding: 6px 12px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.ev-status.is-upcoming,
.ev-status.is-live {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--line));
  color: var(--accent-text);
}

.ev-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 25%, transparent);
}

.ev-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 2rem + 2.4vw, 4rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 0.98;
  overflow-wrap: anywhere;
}

.ev-subtitle {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-serif);
  font-size: 1.35rem;
  font-style: italic;
  line-height: 1.3;
}

.ev-date {
  margin: 0;
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 13px;
  letter-spacing: 0.1em;
  line-height: 1.6;
  text-transform: uppercase;
}

.ev-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ev-meta li {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
  font-size: 0.95rem;
}

.ev-actions {
  margin-top: 6px;
}

.ev-past-note {
  margin: 6px 0 0;
  color: var(--ink-soft);
  font-weight: 600;
}

.ev-description {
  max-width: 62ch;
  margin: 10px 0 0;
  color: var(--ink-soft);
  font-size: var(--text-body);
  line-height: 1.55;
  white-space: pre-line;
}

@media (max-width: 639px) {
  .ev-actions :deep(.ui-btn) {
    width: 100%;
  }
}

@media (min-width: 900px) {
  .ev-detail {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1fr);
    gap: clamp(32px, 5vw, 64px);
  }

  .ev-poster {
    position: sticky;
    top: 96px;
  }

  .ev-poster img {
    max-height: calc(100svh - 128px);
  }

  .ev-info {
    padding-top: 8px;
  }
}
</style>
