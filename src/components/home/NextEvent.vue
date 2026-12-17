<template>
  <section class="home-section" aria-labelledby="home-next-event" :aria-busy="loading || undefined">
    <SectionHeader id="home-next-event" :eyebrow="t('home.nextEvent.eyebrow')" :title="t('home.nextEvent.title')" />
    <article v-if="loading" class="event is-skeleton ink-grain" aria-hidden="true">
      <div class="event-poster"><span class="sk-block"></span></div>
      <div class="event-body">
        <p class="event-date"><span class="sk">{{ ph(shape.date) }}</span></p>
        <h3 class="event-title"><span class="sk">{{ ph(shape.title) }}</span></h3>
        <p class="event-subtitle"><span class="sk">{{ ph(shape.subtitle) }}</span></p>
        <ul class="event-meta">
          <li v-for="(length, index) in shape.meta" :key="index"><span class="sk">{{ ph(length) }}</span></li>
        </ul>
        <div class="countdown">
          <p class="countdown-label"><span class="sk">{{ t("home.nextEvent.startsIn") }}</span></p>
          <div class="countdown-cells">
            <span class="countdown-days"><b>0</b>{{ t("home.nextEvent.days") }}</span>
            <span><b>00</b>{{ t("home.nextEvent.hours") }}</span>
            <span><b>00</b>{{ t("home.nextEvent.minutes") }}</span>
          </div>
        </div>
        <div class="public-actions">
          <span class="sk-btn has-arrow">{{ t("home.nextEvent.book") }}</span>
          <span class="sk-btn">{{ t("home.nextEvent.details") }}</span>
        </div>
      </div>
    </article>
    <article v-else class="event ink-grain" data-reveal>
      <div class="event-poster">
        <img
          v-if="poster.src"
          :src="poster.src"
          :srcset="poster.srcset || undefined"
          sizes="(min-width: 768px) 420px, calc(100vw - 40px)"
          :width="poster.width || 1200"
          :height="poster.height || 1600"
          :alt="poster.alt"
          loading="lazy"
          decoding="async"
        />
        <span v-else class="event-poster-empty" aria-hidden="true">{{ event.title }}</span>
      </div>
      <div class="event-body">
        <p class="event-date">
          <time :datetime="event.starts_at">{{ dayLabel }} · {{ timeLabel }}</time>
        </p>
        <h3 class="event-title">{{ event.title }}</h3>
        <p v-if="event.subtitle" class="event-subtitle">{{ event.subtitle }}</p>
        <ul v-if="venue || price" class="event-meta">
          <li v-if="venue">{{ venue }}</li>
          <li v-if="price">{{ price }}</li>
        </ul>
        <div v-if="countdown" class="countdown" role="timer" :aria-label="t('home.nextEvent.countdown', countdown)">
          <p class="countdown-label" aria-hidden="true">{{ t("home.nextEvent.startsIn") }}</p>
          <div class="countdown-cells" aria-hidden="true">
            <span class="countdown-days"><b>{{ countdown.days }}</b>{{ t("home.nextEvent.days") }}</span>
            <span><b>{{ pad(countdown.hours) }}</b>{{ t("home.nextEvent.hours") }}</span>
            <span><b>{{ pad(countdown.minutes) }}</b>{{ t("home.nextEvent.minutes") }}</span>
          </div>
        </div>
        <p v-else-if="live" class="event-live"><span aria-hidden="true"></span>{{ t("home.nextEvent.live") }}</p>
        <div class="public-actions">
          <Button v-if="booking" :to="booking.to" :href="booking.href" :external="Boolean(booking.href)" arrow>{{ t("home.nextEvent.book") }}</Button>
          <Button variant="paper" :to="`/evenements/${event.slug}`">{{ t("home.nextEvent.details") }}</Button>
        </div>
      </div>
    </article>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import { formatFcfa, mediaSrc } from "../../lib/content.js";
import { formatDay, formatTimeOf } from "../../lib/hours.js";
import { homeSkeleton, ph } from "../../lib/skeleton.js";

const props = defineProps({
  event: { type: Object, default: null },
  venueName: { type: String, default: "" },
  now: { type: Number, required: true },
  loading: { type: Boolean, default: false },
});

const { t, locale } = useI18n();
const WEEK = 7 * 24 * 60 * 60 * 1000;
const shape = homeSkeleton.event;

const poster = computed(() => mediaSrc(props.event?.poster || props.event?.cover_image));
const dayLabel = computed(() => formatDay(props.event?.starts_at, locale.value));
const timeLabel = computed(() => formatTimeOf(props.event?.starts_at));
const venue = computed(() => props.event?.venue_label || props.venueName);
const price = computed(() => {
  const value = props.event?.prix_entree_fcfa;
  if (value == null) return "";
  if (Number(value) === 0) return t("home.nextEvent.free");
  return t("home.nextEvent.entry", { price: formatFcfa(value) });
});
const startsIn = computed(() => Date.parse(props.event?.starts_at) - props.now);
const live = computed(() => startsIn.value <= 0);
const countdown = computed(() => {
  const left = startsIn.value;
  if (!(left > 0) || left >= WEEK) return null;
  const minutesLeft = Math.ceil(left / 60000);
  return {
    days: Math.floor(minutesLeft / 1440),
    hours: Math.floor((minutesLeft % 1440) / 60),
    minutes: minutesLeft % 60,
  };
});
const booking = computed(() => {
  if (!props.event || props.event.booking_enabled === false) return null;
  if (props.event.booking_url) return { href: props.event.booking_url };
  return { to: { path: "/reserver", query: { evenement: props.event.slug } } };
});

function pad(value) {
  return String(value).padStart(2, "0");
}
</script>

<style scoped>
.event {
  display: grid;
  overflow: hidden;
  border-radius: var(--radius-card);
  background:
    radial-gradient(110% 70% at 100% 100%, color-mix(in srgb, var(--accent-deep) 55%, transparent), transparent 55%),
    var(--ink-section);
  color: var(--ink-section-text);
  border: 1px solid var(--ink-section-edge);
}

.event.is-skeleton {
  --sk-color: color-mix(in srgb, var(--ink-section-text) 12%, transparent);
}

.event.is-skeleton .countdown-cells b {
  color: transparent;
}

.event-poster {
  position: relative;
  z-index: 1;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: color-mix(in srgb, var(--ink-section-text) 8%, var(--ink-section));
}

.event-poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.event-poster-empty {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  padding: 24px;
  font-family: var(--font-serif);
  font-size: 2rem;
  font-style: italic;
  text-align: center;
}

.event-body {
  position: relative;
  z-index: 1;
  display: grid;
  align-content: center;
  gap: 14px;
  padding: 24px 22px 28px;
}

.event-date {
  margin: 0;
  color: color-mix(in srgb, var(--ink-section-text) 80%, transparent);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.event-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 1.5rem + 2.4vw, 3.5rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 0.98;
}

.event-subtitle {
  margin: 0;
  color: color-mix(in srgb, var(--ink-section-text) 82%, transparent);
  font-family: var(--font-serif);
  font-size: 1.3rem;
  font-style: italic;
}

.event-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.event-meta li {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid color-mix(in srgb, var(--ink-section-text) 24%, transparent);
  border-radius: var(--radius-pill);
  font-size: 0.95rem;
}

.countdown {
  display: grid;
  gap: 8px;
}

.countdown-label {
  margin: 0;
  color: color-mix(in srgb, var(--ink-section-text) 72%, transparent);
  font-size: 0.95rem;
}

.countdown-cells {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* Cases de largeur fixe : chiffres tabulaires + largeur en ch, le décompte ne fait rien bouger. */
.countdown-cells span {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  min-width: 76px;
  padding: 10px 14px;
  border-radius: 16px;
  background: color-mix(in srgb, var(--ink-section-text) 9%, transparent);
  color: color-mix(in srgb, var(--ink-section-text) 78%, transparent);
  font-family: var(--font-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.countdown-cells b {
  display: inline-block;
  min-width: 2ch;
  color: var(--ink-section-text);
  font-family: var(--font-display);
  font-size: 1.9rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  letter-spacing: -0.03em;
  text-align: end;
}

.countdown-cells .countdown-days b {
  min-width: 1ch;
}

.event-live {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-weight: 600;
}

.event-live span {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--accent) 25%, transparent);
}

.event .public-actions {
  margin-top: 6px;
}

@media (min-width: 768px) {
  .event {
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
  }

  .event-poster {
    aspect-ratio: 3 / 4;
  }

  .event-body {
    padding: 40px clamp(28px, 4vw, 56px);
  }
}
</style>
