<template>
  <article class="dish" :class="{ 'is-out': item.out, 'has-media': item.image.src }">
    <div v-if="item.image.src" class="dish-media">
      <img
        :src="item.image.src"
        :srcset="item.image.srcset || undefined"
        sizes="(min-width: 768px) 112px, 88px"
        :width="item.image.width || 1600"
        :height="item.image.height || 1000"
        :alt="item.image.alt"
        :style="focus"
        loading="lazy"
        decoding="async"
      />
    </div>
    <div class="dish-body">
      <h3 class="dish-name">
        <button type="button" class="dish-open" aria-haspopup="dialog" @click="emit('open')">{{ item.name }}</button>
      </h3>
      <p v-if="item.description" class="dish-desc">{{ item.description }}</p>
      <ul v-if="item.tags.length" class="dish-tags">
        <li v-for="tag in item.tags" :key="tag.value" class="dish-tag" :class="`is-${tag.value}`">{{ tag.label }}</li>
      </ul>
      <p v-if="item.out" class="dish-out">{{ t("menu.unavailable") }}</p>
    </div>
    <p class="dish-price">{{ item.price }}</p>
  </article>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  item: { type: Object, required: true },
});
const emit = defineEmits(["open"]);
const { t } = useI18n();

const focus = computed(() => {
  const { focusX, focusY } = props.item.image;
  return focusX != null && focusY != null ? { objectPosition: `${focusX * 100}% ${focusY * 100}%` } : undefined;
});
</script>

<style scoped>
.dish {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    "body"
    "price";
  align-items: start;
  gap: 6px 16px;
  height: 100%;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  transition: border-color 0.3s var(--ease);
}

.dish.has-media {
  grid-template-columns: 88px minmax(0, 1fr);
  grid-template-areas:
    "media body"
    "media price";
  padding: 12px;
}

.dish-media {
  grid-area: media;
  overflow: hidden;
  aspect-ratio: 1;
  border-radius: 14px;
  background: var(--surface-2);
}

.dish-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.8s var(--ease);
}

.dish-body {
  display: grid;
  grid-area: body;
  gap: 4px;
  min-width: 0;
}

.dish-name {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.dish-open {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-align: start;
  cursor: pointer;
}

/* Toute la carte est cliquable, le bouton reste le seul élément interactif. */
.dish-open::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
}

.dish-open:focus-visible {
  outline: none;
}

.dish:focus-within {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}

.dish-desc {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: var(--ink-soft);
  font-size: 0.98rem;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.dish-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.dish-tag {
  padding: 3px 8px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  line-height: 1.3;
  text-transform: uppercase;
}

.dish-tag.is-nouveau,
.dish-tag.is-best-seller {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
  color: var(--accent-text);
}

.dish-out {
  margin: 2px 0 0;
  color: var(--danger);
  font-size: 0.9rem;
  font-weight: 600;
}

.dish-price {
  grid-area: price;
  align-self: end;
  margin: 4px 0 0;
  color: var(--accent-text);
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.dish.is-out .dish-media,
.dish.is-out .dish-name,
.dish.is-out .dish-desc,
.dish.is-out .dish-tags,
.dish.is-out .dish-price {
  opacity: 0.55;
}

.dish.is-out .dish-media img {
  filter: grayscale(1);
}

@media (hover: hover) {
  .dish:hover {
    border-color: var(--line-strong);
  }

  .dish:hover .dish-media img {
    transform: scale(1.05);
  }
}

@media (min-width: 768px) {
  .dish.has-media {
    grid-template-columns: 112px minmax(0, 1fr);
    gap: 6px 18px;
  }

  .dish-media {
    border-radius: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dish,
  .dish-media img {
    transition: none;
  }
}
</style>
