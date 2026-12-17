<template>
  <section v-if="loading" class="home-section" aria-busy="true">
    <article class="promo" aria-hidden="true">
      <div class="promo-media"><span class="sk-block" :style="{ aspectRatio: shape.imageRatio }"></span></div>
      <div class="promo-body">
        <Eyebrow>{{ t("home.promo.eyebrow") }}</Eyebrow>
        <h2 class="promo-title"><span class="sk">{{ ph(shape.title) }}</span></h2>
        <p class="public-copy"><span class="sk">{{ ph(shape.body) }}</span></p>
        <p class="promo-until"><span class="sk">{{ ph(shape.until) }}</span></p>
        <div class="public-actions"><span class="sk-btn has-arrow">{{ t("home.promo.cta") }}</span></div>
      </div>
    </article>
  </section>
  <section v-else class="home-section" aria-labelledby="home-promo">
    <article class="promo" data-reveal>
      <div v-if="image.src" class="promo-media">
        <img
          :src="image.src"
          :srcset="image.srcset || undefined"
          sizes="(min-width: 768px) 480px, calc(100vw - 40px)"
          :width="image.width || 1600"
          :height="image.height || 1000"
          :alt="image.alt"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div class="promo-body">
        <Eyebrow>{{ t("home.promo.eyebrow") }}</Eyebrow>
        <h2 id="home-promo" class="promo-title">{{ promo.title }}</h2>
        <p v-if="promo.body" class="public-copy">{{ promo.body }}</p>
        <p class="promo-until">{{ t("home.promo.until", { date: until }) }}</p>
        <div v-if="link" class="public-actions">
          <Button :to="link.to" :href="link.href" :external="Boolean(link.href)" arrow>{{ t("home.promo.cta") }}</Button>
        </div>
      </div>
    </article>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import Eyebrow from "../ui/Eyebrow.vue";
import { mediaSrc } from "../../lib/content.js";
import { formatDay } from "../../lib/hours.js";
import { homeSkeleton, ph } from "../../lib/skeleton.js";

const props = defineProps({
  promo: { type: Object, default: null },
  loading: { type: Boolean, default: false },
});

const { t, locale } = useI18n();
const shape = homeSkeleton.promo;
const image = computed(() => mediaSrc(props.promo?.image));
const until = computed(() => formatDay(props.promo?.ends_at, locale.value, { weekday: null }));
const link = computed(() => {
  const url = props.promo?.link_url;
  if (!url) return null;
  return url.startsWith("/") ? { to: url } : { href: url };
});
</script>

<style scoped>
.promo {
  display: grid;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--line));
  border-radius: var(--radius-card);
  background: color-mix(in srgb, var(--accent) 8%, var(--paper));
}

.promo-media {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--surface-2);
}

.promo-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.promo-body {
  display: grid;
  align-content: center;
  gap: 14px;
  padding: 24px 22px 28px;
}

.promo-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 1.5rem + 2.4vw, 3.25rem);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 1;
}

.promo-until {
  margin: 0;
  color: var(--accent-text);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

@media (min-width: 768px) {
  .promo {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .promo-media {
    aspect-ratio: auto;
    min-height: 360px;
  }

  .promo-body {
    padding: 40px clamp(28px, 4vw, 56px);
  }
}
</style>
