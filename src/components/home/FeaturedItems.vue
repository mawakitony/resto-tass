<template>
  <section class="home-section" aria-labelledby="home-featured" :aria-busy="loading || undefined">
    <div class="section-head">
      <SectionHeader id="home-featured" :eyebrow="t('home.featured.eyebrow')" :title="t('home.featured.title')" />
      <Button class="section-head-cta" variant="ghost" to="/carte" arrow>{{ t("home.featured.seeMenu") }}</Button>
    </div>
    <ul v-if="loading" class="dishes" aria-hidden="true">
      <li v-for="(dish, index) in skeleton" :key="index" class="dish">
        <div class="dish-media"><span class="sk-block"></span></div>
        <div class="dish-body">
          <p class="dish-pole"><span class="sk">{{ ph(dish.pole) }}</span></p>
          <h3 class="dish-name"><span class="sk">{{ ph(dish.name) }}</span></h3>
          <p class="dish-desc"><span class="sk">{{ ph(dish.description) }}</span></p>
        </div>
        <p class="dish-price"><span class="sk">{{ ph(dish.price) }}</span></p>
      </li>
    </ul>
    <ul v-else class="dishes" data-reveal-stagger>
      <li v-for="dish in dishes" :key="dish.key" class="dish" :class="{ 'is-out': dish.out }">
        <div class="dish-media">
          <img
            v-if="dish.image.src"
            :src="dish.image.src"
            :srcset="dish.image.srcset || undefined"
            sizes="(min-width: 768px) 280px, 96px"
            :width="dish.image.width || 1600"
            :height="dish.image.height || 1000"
            :alt="dish.image.alt"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div class="dish-body">
          <p v-if="dish.pole" class="dish-pole">{{ dish.pole }}</p>
          <h3 class="dish-name">{{ dish.name }}</h3>
          <p v-if="dish.description" class="dish-desc">{{ dish.description }}</p>
          <p v-if="dish.out" class="dish-out">{{ t("home.featured.unavailable") }}</p>
        </div>
        <p class="dish-price">{{ dish.price }}</p>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import { formatFcfa, mediaSrc } from "../../lib/content.js";
import { homeSkeleton, ph } from "../../lib/skeleton.js";

const props = defineProps({
  items: { type: Array, default: () => [] },
  categories: { type: Array, default: () => [] },
  poles: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
});

const { t } = useI18n();
const skeleton = homeSkeleton.featured;

const dishes = computed(() => {
  const poleById = new Map(props.poles.map((pole) => [pole.id, pole.name]));
  const poleByCategory = new Map(props.categories.map((category) => [category.id, poleById.get(category.pole_id) || ""]));
  return props.items.map((item) => ({
    key: item.id || item.slug,
    name: item.name,
    description: item.description,
    pole: poleByCategory.get(item.category_id) || "",
    image: mediaSrc(item.image),
    price: formatFcfa(item.prix_fcfa),
    out: item.is_available === false,
  }));
});
</script>

<style scoped>
.dishes {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.dish {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  grid-template-areas:
    "media body"
    "media price";
  align-items: start;
  gap: 4px 16px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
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
}

.dish-body {
  display: grid;
  grid-area: body;
  gap: 4px;
  min-width: 0;
}

.dish-pole {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.dish-name {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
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
.dish.is-out .dish-price {
  opacity: 0.55;
}

@media (min-width: 768px) {
  .dishes {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 16px;
  }

  .dish {
    grid-template-columns: 1fr;
    grid-template-rows: auto 1fr auto;
    grid-template-areas:
      "media"
      "body"
      "price";
    gap: 14px;
    padding: 12px 12px 18px;
    border-radius: var(--radius-card);
  }

  .dish-media {
    aspect-ratio: 4 / 3;
    border-radius: 16px;
  }

  .dish-body,
  .dish-price {
    padding-inline: 6px;
  }
}
</style>
