<template>
  <article class="ev-card" :class="{ 'is-compact': compact, 'is-past': card.status === 'past' }">
    <div class="ev-media">
      <img
        v-if="card.image.src"
        :src="card.image.src"
        :srcset="card.image.srcset || undefined"
        :sizes="compact ? '(min-width: 640px) 33vw, 104px' : '(min-width: 1024px) 360px, (min-width: 640px) 50vw, calc(100vw - 40px)'"
        :width="card.image.width || 1200"
        :height="card.image.height || 1600"
        :alt="card.image.alt"
        :style="focus"
        :loading="priority ? 'eager' : 'lazy'"
        :fetchpriority="priority ? 'high' : undefined"
        decoding="async"
      />
      <span v-else class="ev-media-empty" aria-hidden="true">{{ card.title }}</span>
      <span v-if="card.status === 'live'" class="ev-live">{{ t("events.status.live") }}</span>
    </div>
    <div class="ev-body">
      <p class="ev-date">
        <time :datetime="card.iso">{{ card.time ? `${card.date} · ${card.time}` : card.date }}</time>
      </p>
      <h3 class="ev-title">
        <RouterLink class="ev-link" :to="`/evenements/${card.slug}`">{{ card.title }}</RouterLink>
      </h3>
      <p v-if="card.subtitle" class="ev-subtitle">{{ card.subtitle }}</p>
      <ul v-if="card.venue || card.price" class="ev-meta">
        <li v-if="card.venue">{{ card.venue }}</li>
        <li v-if="card.price">{{ card.price }}</li>
      </ul>
    </div>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";

const props = defineProps({
  card: { type: Object, required: true },
  compact: { type: Boolean, default: false },
  /** Première carte visible : LCP — eager + fetchpriority high. */
  priority: { type: Boolean, default: false },
});
const { t } = useI18n();

const focus = computed(() => {
  const { focusX, focusY } = props.card.image;
  return focusX != null && focusY != null ? { objectPosition: `${focusX * 100}% ${focusY * 100}%` } : undefined;
});
</script>

<style scoped>
.ev-card {
  position: relative;
  display: grid;
  align-content: start;
  height: 100%;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  background: var(--surface);
  transition: border-color 0.3s var(--ease);
}

.ev-media {
  position: relative;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--surface-2);
}

.ev-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.8s var(--ease);
}

.ev-media-empty {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  padding: 20px;
  color: var(--ink-soft);
  font-family: var(--font-serif);
  font-size: 1.6rem;
  font-style: italic;
  text-align: center;
}

.ev-live {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  background: var(--accent);
  color: var(--accent-contrast);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.ev-body {
  display: grid;
  gap: 8px;
  padding: 18px 18px 20px;
}

.ev-date {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.ev-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 1.3rem + 0.9vw, 2rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.02;
}

.ev-link {
  color: inherit;
  text-decoration: none;
}

/* Toute la carte est cliquable, le lien reste le seul élément interactif. */
.ev-link::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
}

.ev-link:focus-visible {
  outline: none;
}

.ev-card:focus-within {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}

.ev-subtitle {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-serif);
  font-size: 1.1rem;
  font-style: italic;
  line-height: 1.3;
}

.ev-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.ev-meta li {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  color: var(--ink-soft);
  font-size: 0.92rem;
}

/* Mobile : vignette + texte en ligne, la liste des événements passés reste courte. */
@media (max-width: 639px) {
  .ev-card.is-compact {
    grid-template-columns: 104px minmax(0, 1fr);
    align-items: center;
    gap: 14px;
    padding: 10px;
    border-radius: 20px;
  }

  .is-compact .ev-media {
    aspect-ratio: 1;
    border-radius: 14px;
  }

  .is-compact .ev-media-empty {
    padding: 8px;
    font-size: 0.95rem;
  }

  .is-compact .ev-body {
    gap: 4px;
    padding: 0;
  }

  .is-compact .ev-title {
    font-size: 1.2rem;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }

  .is-compact .ev-subtitle,
  .is-compact .ev-meta {
    display: none;
  }
}

@media (min-width: 640px) {
  .ev-card.is-compact .ev-media {
    aspect-ratio: 4 / 3;
  }
}

@media (hover: hover) {
  .ev-card:hover {
    border-color: var(--line-strong);
  }

  .ev-card:hover .ev-media img {
    transform: scale(1.04);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ev-card,
  .ev-media img {
    transition: none;
  }
}
</style>
