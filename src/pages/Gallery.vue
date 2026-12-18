<template>
  <div ref="root" class="public-page gallery-page">
    <header class="hero gallery-hero">
      <SectionHeader as="h1" motion="hero" :eyebrow="t('gallery.eyebrow', { name: site.name, city: site.city })" :title="t('gallery.title')" />
      <p class="public-lead">{{ t("gallery.lead") }}</p>
    </header>

    <div v-if="albums.length" class="gallery-filters" role="group" :aria-label="t('gallery.filtersLabel')">
      <button
        type="button"
        class="gallery-filter"
        :aria-pressed="album === 'all' ? 'true' : 'false'"
        @click="setAlbum('all')"
      >
        {{ t("gallery.all") }}
      </button>
      <button
        v-for="item in albums"
        :key="item"
        type="button"
        class="gallery-filter"
        :aria-pressed="album === item ? 'true' : 'false'"
        @click="setAlbum(item)"
      >
        {{ t(`gallery.albums.${item}`) }}
      </button>
    </div>

    <ul v-if="loading" class="masonry" aria-busy="true" aria-hidden="true">
      <li v-for="(ratio, index) in skeletonRatios" :key="index" class="tile">
        <span class="tile-btn tile-sk" :style="{ aspectRatio: ratio }"><span class="sk-block"></span></span>
      </li>
    </ul>

    <div v-else-if="!filtered.length" class="gallery-empty">
      <h2 class="gallery-empty-title">{{ t("gallery.emptyTitle") }}</h2>
      <p class="gallery-empty-text">{{ t("gallery.emptyText") }}</p>
      <p v-if="dev" class="gallery-empty-text dev-placeholder">{{ t("gallery.emptyDev") }}</p>
      <div v-if="waHref" class="public-actions">
        <Button :href="waHref" external arrow>{{ t("pages.whatsapp") }}</Button>
      </div>
    </div>

    <template v-else>
      <ul class="masonry" @pointerenter.once="preload" @focusin.once="preload">
        <li v-for="(tile, index) in visibleTiles" :key="tile.key" class="tile">
          <button type="button" class="tile-btn" data-cursor="open" :aria-label="tile.label" @click="open(index)">
            <img
              :src="tile.thumb"
              :srcset="tile.srcset || undefined"
              sizes="(min-width: 1100px) 280px, (min-width: 768px) 33vw, 50vw"
              :width="tile.width"
              :height="tile.height"
              :alt="tile.alt"
              :loading="index === 0 ? 'eager' : 'lazy'"
              :fetchpriority="index === 0 ? 'high' : undefined"
              decoding="async"
            />
            <span v-if="tile.type === 'video'" class="tile-play" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>
            </span>
          </button>
        </li>
      </ul>
      <p v-if="remaining > 0" class="gallery-more">
        <Button type="button" variant="ghost" @click="showMore">{{ t("gallery.more", { n: remaining }) }}</Button>
      </p>
      <div v-if="remaining > 0" ref="sentinel" class="gallery-sentinel" aria-hidden="true"></div>
    </template>

    <Lightbox v-if="lightboxReady" :items="slides" :index="current" :open="isOpen" @close="isOpen = false" @move="move" />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import Button from "../components/ui/Button.vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import { useReveal } from "../composables/useReveal";
import { site } from "../config/site.js";
import { assetUrl, mediaSrc } from "../lib/content.js";
import { videoEmbedUrl } from "../lib/events.js";
import { homeSkeleton } from "../lib/skeleton.js";
import { whatsappUrl } from "../lib/whatsapp.js";
import { snapshotCount } from "../lib/bootstrap.js";
import { isKnown, isSettled, useGalleryStore, useSettingsStore } from "../stores";

const ALBUMS = ["ambiance", "plats", "patisserie", "soirees", "espace-de-fetes"];
const PAGE = 8;

const { t } = useI18n();
const root = ref(null);
const sentinel = ref(null);
const album = ref("all");
const visibleCount = ref(PAGE);
const lightboxReady = ref(false);
const isOpen = ref(false);
const current = ref(0);
const dev = import.meta.env.DEV;
useReveal(root);

const galleryStore = useGalleryStore();
const settingsStore = useSettingsStore();
const predictedEmpty = snapshotCount("gallery") === 0;

onMounted(() => {
  galleryStore.load();
  settingsStore.load();
});

const loadLightbox = () => import("../components/Lightbox.vue");
const Lightbox = defineAsyncComponent(loadLightbox);

const loading = computed(() => !predictedEmpty && !isKnown(galleryStore));
const waHref = computed(() => whatsappUrl(settingsStore.row?.whatsapp));
const skeletonRatios = homeSkeleton.gallery;

function usable(item) {
  if (item.type === "video") {
    const poster = item.video?.poster;
    const hasPoster = typeof poster === "string" ? Boolean(poster) : Boolean(poster?.path);
    return Boolean(item.video?.path || item.video?.url) && hasPoster;
  }
  return Boolean(item.image?.path);
}

const items = computed(() => galleryStore.items.filter(usable));
const albums = computed(() => ALBUMS.filter((name) => items.value.some((item) => item.album === name)));
const filtered = computed(() => (album.value === "all" ? items.value : items.value.filter((item) => item.album === album.value)));

const tiles = computed(() =>
  filtered.value.map((item) => {
    const picture = mediaSrc(item.type === "video" ? item.video?.poster : item.image);
    const caption = item.caption || picture.alt;
    return {
      key: item.id || item.slug,
      type: item.type,
      thumb: assetUrl(
        item.type === "video" ? item.video?.poster?.sm_path || item.video?.poster?.path : item.image?.sm_path || item.image?.path
      ),
      srcset: picture.srcset,
      width: picture.width || 1600,
      height: picture.height || 1200,
      alt: picture.alt || caption || "",
      label: caption
        ? t(item.type === "video" ? "gallery.openVideo" : "gallery.open", { caption })
        : t(item.type === "video" ? "gallery.openVideoFallback" : "gallery.openFallback"),
    };
  })
);

const visibleTiles = computed(() => tiles.value.slice(0, visibleCount.value));
const remaining = computed(() => Math.max(0, tiles.value.length - visibleCount.value));

const slides = computed(() =>
  filtered.value.map((item) => {
    if (item.type === "video") {
      const poster = mediaSrc(item.video?.poster);
      if (item.video?.path) {
        return { type: "video", src: assetUrl(item.video.path), poster: poster.src, alt: poster.alt, caption: item.caption };
      }
      const embed = item.video?.url ? videoEmbedUrl(item.video.url) : "";
      return { type: "embed", src: embed, poster: poster.src, alt: poster.alt, caption: item.caption };
    }
    const picture = mediaSrc(item.image);
    return {
      type: "image",
      src: picture.src,
      alt: picture.alt || item.caption || "",
      caption: item.caption,
      width: picture.width,
      height: picture.height,
    };
  })
);

function setAlbum(next) {
  album.value = next;
  visibleCount.value = PAGE;
  current.value = 0;
  isOpen.value = false;
}

function showMore() {
  visibleCount.value = Math.min(tiles.value.length, visibleCount.value + PAGE);
}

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
  if (!count) return;
  current.value = (current.value + direction + count) % count;
}

let observer;
watch(
  [sentinel, remaining],
  () => {
    observer?.disconnect();
    if (!sentinel.value || remaining.value <= 0 || typeof IntersectionObserver === "undefined") return;
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) showMore();
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(sentinel.value);
  },
  { flush: "post" }
);

onBeforeUnmount(() => observer?.disconnect());

useHead({
  title: computed(() => t("gallery.metaTitle", { name: site.name, city: site.city })),
  meta: [{ name: "description", content: computed(() => t("gallery.metaDescription", { city: site.city })) }],
});
</script>

<style scoped>
.gallery-page {
  gap: clamp(32px, 6vw, 56px);
  padding: clamp(24px, 6vw, 72px) 0 40px;
}

.gallery-hero {
  display: grid;
  gap: 16px;
}

.gallery-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.gallery-filter {
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
}

.gallery-filter[aria-pressed="true"] {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 12%, var(--paper));
  color: var(--ink);
  font-weight: 600;
}

.gallery-filter:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}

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

.gallery-more {
  margin: 8px 0 0;
}

.gallery-sentinel {
  height: 1px;
}

.gallery-empty {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: clamp(28px, 5vw, 48px) clamp(22px, 4vw, 40px);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-card);
}

.gallery-empty-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 1.25rem + 1vw, 2rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.gallery-empty-text {
  max-width: 52ch;
  margin: 0;
  color: var(--ink-soft);
  font-size: var(--text-body);
  line-height: 1.5;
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
</style>
