<template>
  <section class="home-section" aria-labelledby="event-media">
    <SectionHeader id="event-media" :eyebrow="t('events.detail.mediaEyebrow')" :title="t('events.detail.mediaTitle')" />
    <div @pointerenter.once="preload" @focusin.once="preload">
      <button
        v-if="featured"
        type="button"
        class="ev-video"
        data-cursor="open"
        :aria-label="t('events.detail.playVideo', { title })"
        @click="open(0)"
      >
        <img
          v-if="featured.thumb"
          :src="featured.thumb"
          :srcset="featured.srcset || undefined"
          sizes="(min-width: 1180px) 1180px, calc(100vw - 40px)"
          :width="featured.width"
          :height="featured.height"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span class="ev-play" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>
        </span>
        <span class="ev-video-label" aria-hidden="true">{{ t("events.detail.video") }}</span>
      </button>
      <ul v-if="tiles.length" class="masonry">
        <li v-for="tile in tiles" :key="tile.key" class="tile">
          <button type="button" class="tile-btn" data-cursor="open" :aria-label="tile.label" @click="open(tile.index)">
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
            <span v-if="tile.video" class="ev-play is-small" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>
            </span>
          </button>
        </li>
      </ul>
    </div>
    <Lightbox v-if="lightboxReady" :items="slides" :index="current" :open="isOpen" @close="isOpen = false" @move="move" />
  </section>
</template>

<script setup>
import { computed, defineAsyncComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import SectionHeader from "../ui/SectionHeader.vue";
import { assetUrl, mediaSrc } from "../../lib/content.js";
import { videoEmbedUrl } from "../../lib/events.js";

const props = defineProps({
  title: { type: String, default: "" },
  /** event.video : { url } (YouTube / Vimeo) ou { path }, toujours avec un poster. */
  video: { type: Object, default: null },
  /** Lignes event_media de l'événement, dans l'ordre d'affichage. */
  media: { type: Array, default: () => [] },
});

const loadLightbox = () => import("../Lightbox.vue");
const Lightbox = defineAsyncComponent(loadLightbox);

const { t } = useI18n();
const lightboxReady = ref(false);
const isOpen = ref(false);
const current = ref(0);

function videoSlide(video, caption) {
  const poster = mediaSrc(video?.poster);
  if (video?.path) return { type: "video", src: assetUrl(video.path), poster: poster.src, alt: poster.alt, caption };
  const embed = video?.url ? videoEmbedUrl(video.url) : "";
  return embed ? { type: "embed", src: embed, poster: poster.src, alt: poster.alt, caption } : null;
}

function imageSlide(image, caption) {
  if (!image?.path) return null;
  const picture = mediaSrc(image);
  return { type: "image", src: picture.src, alt: picture.alt, caption, width: picture.width, height: picture.height };
}

function thumbOf(image) {
  const picture = mediaSrc(image);
  return {
    thumb: assetUrl(image?.sm_path || image?.path),
    srcset: picture.srcset,
    width: picture.width || 1600,
    height: picture.height || 1200,
    alt: picture.alt,
  };
}

/** Une entrée par élément lisible : la vidéo de l'événement d'abord, puis ses médias. */
const entries = computed(() => {
  const list = [];
  const main = props.video ? videoSlide(props.video, props.title) : null;
  if (main) list.push({ key: "event-video", featured: true, video: true, slide: main, ...thumbOf(props.video.poster) });
  props.media.forEach((item) => {
    const isVideo = item.type === "video";
    const slide = isVideo ? videoSlide(item.video, item.caption) : imageSlide(item.image, item.caption);
    if (!slide) return;
    const thumb = thumbOf(isVideo ? item.video?.poster : item.image);
    if (!thumb.thumb) return;
    list.push({ key: item.id || item.slug, featured: false, video: isVideo, slide, caption: item.caption, ...thumb });
  });
  return list.map((entry, index) => ({ ...entry, index }));
});

const featured = computed(() => entries.value.find((entry) => entry.featured) || null);

const tiles = computed(() =>
  entries.value
    .filter((entry) => !entry.featured)
    .map((entry) => {
      const caption = entry.caption || entry.alt;
      let label = t("events.detail.openFallback");
      if (entry.video) label = caption ? t("events.detail.playVideo", { title: caption }) : t("events.detail.openVideo");
      else if (caption) label = t("events.detail.open", { caption });
      return { ...entry, label };
    })
);

const slides = computed(() => entries.value.map((entry) => entry.slide));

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
.ev-video {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  margin-bottom: 12px;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--radius-card);
  background: var(--ink-section);
  cursor: pointer;
}

.ev-video img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.8s var(--ease);
}

.ev-video-label {
  position: absolute;
  left: 16px;
  bottom: 14px;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--ink-section) 72%, transparent);
  color: var(--ink-section-text);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.ev-play {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--accent-contrast);
  transform: translate(-50%, -50%);
  box-shadow: 0 10px 24px color-mix(in srgb, var(--accent) 35%, transparent);
}

.ev-play svg {
  width: 28px;
  height: 28px;
}

.ev-play.is-small {
  width: 52px;
  height: 52px;
  background: color-mix(in srgb, var(--ink-section) 70%, transparent);
  color: var(--ink-section-text);
  box-shadow: none;
}

.ev-play.is-small svg {
  width: 22px;
  height: 22px;
}

.ev-video:focus-visible,
.tile-btn:focus-visible {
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
  transition: transform 0.8s var(--ease);
}

@media (hover: hover) {
  .tile-btn:hover img,
  .ev-video:hover img {
    transform: scale(1.04);
  }
}

@media (min-width: 768px) {
  .ev-video {
    margin-bottom: 16px;
  }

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
  .tile-btn img,
  .ev-video img {
    transition: none;
  }
}
</style>
