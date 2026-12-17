<template>
  <section class="home-section" aria-labelledby="home-gallery" :aria-busy="loading || undefined">
    <div class="section-head">
      <SectionHeader id="home-gallery" :eyebrow="t('home.gallery.eyebrow')" :title="t('home.gallery.title')" />
      <Button class="section-head-cta" variant="ghost" to="/galerie" arrow>{{ t("home.gallery.all") }}</Button>
    </div>
    <ul v-if="loading" class="masonry" aria-hidden="true">
      <li v-for="(ratio, index) in homeSkeleton.gallery" :key="index" class="tile">
        <span class="tile-btn tile-sk" :style="{ aspectRatio: ratio }"><span class="sk-block"></span></span>
      </li>
    </ul>
    <ul v-else class="masonry" @pointerenter.once="preload" @focusin.once="preload">
      <li v-for="(tile, index) in tiles" :key="tile.key" class="tile">
        <button type="button" class="tile-btn" data-cursor="open" :aria-label="tile.label" @click="open(index)">
          <img
            :src="tile.thumb"
            :srcset="tile.srcset || undefined"
            sizes="(min-width: 1100px) 280px, (min-width: 768px) 33vw, 50vw"
            :width="tile.width"
            :height="tile.height"
            alt=""
            loading="lazy"
            decoding="async"
          />
          <span v-if="tile.type === 'video'" class="tile-play" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>
          </span>
        </button>
      </li>
    </ul>
    <Lightbox v-if="lightboxReady" :items="slides" :index="current" :open="isOpen" @close="isOpen = false" @move="move" />
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import { assetUrl, mediaSrc } from "../../lib/content.js";
import { homeSkeleton } from "../../lib/skeleton.js";

const props = defineProps({
  items: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
});

const loadLightbox = () => import("../Lightbox.vue");
const Lightbox = defineAsyncComponent(loadLightbox);

const { t } = useI18n();
const lightboxReady = ref(false);
const isOpen = ref(false);
const current = ref(0);

const tiles = computed(() =>
  props.items.map((item) => {
    const picture = mediaSrc(item.type === "video" ? item.video?.poster : item.image);
    const caption = item.caption || picture.alt;
    return {
      key: item.id || item.slug,
      type: item.type,
      thumb: assetUrl(item.type === "video" ? item.video?.poster?.sm_path || item.video?.poster?.path : item.image?.sm_path || item.image?.path),
      srcset: picture.srcset,
      width: picture.width || 1600,
      height: picture.height || 1200,
      label: caption ? t("home.gallery.open", { caption }) : t("home.gallery.openFallback"),
    };
  })
);

const slides = computed(() =>
  props.items.map((item) => {
    if (item.type === "video") {
      const poster = mediaSrc(item.video?.poster);
      return { type: "video", src: assetUrl(item.video?.path), poster: poster.src, alt: poster.alt, caption: item.caption };
    }
    const picture = mediaSrc(item.image);
    return { type: "image", src: picture.src, alt: picture.alt, caption: item.caption, width: picture.width, height: picture.height };
  })
);

function preload() {
  loadLightbox();
}

function open(index) {
  current.value = index;
  lightboxReady.value = true;
  isOpen.value = true;
}

function move(direction) {
  const count = slides.value.length;
  current.value = (current.value + direction + count) % count;
}
</script>

<style scoped>
.masonry {
  margin: 0;
  padding: 0;
  list-style: none;
  columns: 2;
  column-gap: 12px;
}

.tile {
  margin-bottom: 12px;
  break-inside: avoid;
}

.tile-btn {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 18px;
  background: var(--surface-2);
  cursor: zoom-in;
}

.tile-btn img {
  display: block;
  width: 100%;
  height: auto;
  transition: transform 0.8s var(--ease);
}

.tile-sk {
  cursor: default;
}

.tile-btn:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}

.tile-play {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ink-section) 70%, transparent);
  color: var(--ink-section-text);
  transform: translate(-50%, -50%);
}

.tile-play svg {
  width: 24px;
  height: 24px;
}

@media (hover: hover) {
  .tile-btn:hover img {
    transform: scale(1.04);
  }
}

@media (max-width: 767px) {
  .tile:nth-child(n + 7) {
    display: none;
  }
}

@media (min-width: 768px) {
  .masonry {
    columns: 3;
    column-gap: 16px;
  }

  .tile {
    margin-bottom: 16px;
  }
}

@media (min-width: 1100px) {
  .masonry {
    columns: 4;
  }
}

@media (prefers-reduced-motion: reduce) {
  .tile-btn img {
    transition: none;
  }
}
</style>
