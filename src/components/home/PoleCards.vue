<template>
  <section class="home-section" aria-labelledby="home-poles" :aria-busy="loading || undefined">
    <SectionHeader id="home-poles" :eyebrow="t('home.poles.eyebrow')" :title="t('home.poles.title')" />
    <ul v-if="loading" class="poles" :class="{ 'is-five': skeleton.length === 5 }" aria-hidden="true">
      <li v-for="(card, index) in skeleton" :key="index" class="pole">
        <Card>
          <template #media><span class="sk-block"></span></template>
          <p class="pole-hours"><span class="sk">{{ ph(homeSkeleton.poleHours) }}</span></p>
          <h3 class="pole-name"><span class="sk">{{ ph(card.name) }}</span></h3>
          <p class="pole-tagline"><span class="sk">{{ ph(card.tagline) }}</span></p>
          <span class="pole-cta"><span class="sk">{{ t("home.poles.seeMenu") }}</span><svg viewBox="0 0 16 16" width="16" height="16"></svg></span>
        </Card>
      </li>
    </ul>
    <ul v-else class="poles" :class="{ 'is-five': cards.length === 5 }" data-reveal-stagger>
      <li v-for="card in cards" :key="card.key" class="pole">
        <Card>
          <template #media>
            <img
              v-if="card.cover.src"
              :src="card.cover.src"
              :srcset="card.cover.srcset || undefined"
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, calc(100vw - 40px)"
              :width="card.cover.width || 1600"
              :height="card.cover.height || 1000"
              :alt="card.cover.alt"
              :style="card.focus"
              loading="lazy"
              decoding="async"
            />
            <span v-else class="pole-empty" aria-hidden="true">{{ card.name }}</span>
          </template>
          <p v-if="card.today" class="pole-hours" :class="{ 'is-closed': card.closed }">{{ card.today }}</p>
          <h3 class="pole-name">
            <RouterLink class="pole-link" :to="card.to">{{ card.name }}</RouterLink>
          </h3>
          <p v-if="card.tagline" class="pole-tagline">{{ card.tagline }}</p>
          <span class="pole-cta" aria-hidden="true">
            {{ card.cta }}
            <svg viewBox="0 0 16 16" width="16" height="16"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </span>
        </Card>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import Card from "../ui/Card.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import { mediaSrc } from "../../lib/content.js";
import { formatRanges, hasHours, parseHours, todayRanges } from "../../lib/hours.js";
import { homeSkeleton, ph } from "../../lib/skeleton.js";

const props = defineProps({
  poles: { type: Array, default: () => [] },
  hours: { type: Object, default: null },
  now: { type: Number, required: true },
  loading: { type: Boolean, default: false },
});

const { t } = useI18n();
const skeleton = homeSkeleton.poles;
const MENU_KINDS = ["bar", "restaurant", "patisserie", "fast-food"];

function linkFor(pole) {
  if (pole.kind === "espace-de-fetes") return "/espace-de-fetes";
  return `/carte#${MENU_KINDS.includes(pole.kind) ? pole.kind : pole.slug}`;
}

function todayFor(pole) {
  const own = pole.opening_hours ? parseHours(pole.opening_hours) : null;
  const hours = hasHours(own) ? own : props.hours;
  if (!hasHours(hours)) return { text: "", closed: false };
  const ranges = todayRanges(hours, props.now);
  if (!ranges.length) return { text: t("hours.closedToday"), closed: true };
  return { text: t("hours.todayRanges", { ranges: formatRanges(ranges, t) }), closed: false };
}

const cards = computed(() =>
  props.poles.map((pole) => {
    const cover = mediaSrc(pole.cover_image);
    const today = todayFor(pole);
    return {
      key: pole.id || pole.slug,
      name: pole.name,
      tagline: pole.tagline,
      cover,
      focus: cover.focusX != null && cover.focusY != null ? { objectPosition: `${cover.focusX * 100}% ${cover.focusY * 100}%` } : { objectPosition: "50% 50%" },
      today: today.text,
      closed: today.closed,
      to: linkFor(pole),
      cta: pole.kind === "espace-de-fetes" ? t("home.poles.seeVenue") : t("home.poles.seeMenu"),
    };
  })
);
</script>

<style scoped>
.poles {
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pole {
  min-width: 0;
}

.pole :deep(.ui-card) {
  position: relative;
  height: 100%;
  transition: border-color 0.3s var(--ease);
}

.pole :deep(.ui-card-media img) {
  transition: transform 0.8s var(--ease);
}

.pole :deep(.ui-card-body) {
  gap: 8px;
  padding: 20px 22px 22px;
}

.pole-empty {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  color: var(--ink-soft);
  font-family: var(--font-serif);
  font-size: 1.75rem;
  font-style: italic;
}

.pole-hours {
  margin: 0;
  color: var(--accent-text);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.pole-hours.is-closed {
  color: var(--ink-soft);
}

.pole-name {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 1.3rem + 0.8vw, 1.9rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.05;
}

.pole-link {
  color: inherit;
}

.pole-link::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
}

.pole-link:focus-visible {
  outline: none;
}

.pole:focus-within :deep(.ui-card) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}

.pole-tagline {
  margin: 0;
  color: var(--ink-soft);
  font-size: 1.05rem;
  line-height: 1.45;
}

.pole-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  color: var(--ink);
  font-weight: 600;
}

.pole-cta svg {
  transition: transform 0.5s var(--ease);
}

@media (hover: hover) {
  .pole:hover :deep(.ui-card) {
    border-color: var(--line-strong);
  }

  .pole:hover :deep(.ui-card-media img) {
    transform: scale(1.04);
  }

  .pole:hover .pole-cta svg {
    transform: translateX(4px);
  }
}

@media (min-width: 640px) and (max-width: 1023px) {
  .poles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .pole:last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }

  .pole:last-child:nth-child(odd) :deep(.ui-card-media) {
    aspect-ratio: 21 / 9;
  }
}

@media (min-width: 1024px) {
  .poles {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .poles.is-five {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .poles.is-five .pole {
    grid-column: span 2;
  }

  .poles.is-five .pole:nth-child(-n + 2) {
    grid-column: span 3;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pole :deep(.ui-card-media img),
  .pole-cta svg {
    transition: none;
  }
}
</style>
