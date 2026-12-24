<template>
  <section class="hero home-hero">
    <div class="hero-copy">
      <SectionHeader as="h1" motion="hero" :eyebrow="t('home.eyebrow', { name: site.name, city: site.city })" :title="t('home.h1')" />
      <p class="public-lead hero-sub">{{ t("home.subtitle") }}</p>
      <div class="public-actions">
        <Button to="/reserver" arrow>{{ t("home.ctaBook") }}</Button>
        <Button to="/carte" variant="ghost">{{ t("home.ctaMenu") }}</Button>
      </div>
      <ul class="hero-chips" :aria-label="t('home.chipsLabel')">
        <template v-if="chipsReady">
          <li v-if="settings.neighborhood" class="chip">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.6" /><circle cx="12" cy="10" r="2.2" fill="currentColor" /></svg>
            {{ settings.neighborhood }}
          </li>
          <li v-if="statusLabel" class="chip is-status" :class="status.open ? 'is-open' : 'is-closed'">
            <span class="chip-dot" aria-hidden="true"></span>{{ statusLabel }}
          </li>
          <li v-for="pole in poles" :key="pole.id || pole.slug" class="chip">{{ pole.name }}</li>
        </template>
      </ul>
    </div>

    <div class="hero-media" :class="{ 'is-loading': !ready && !sceneOn, 'is-scene': sceneOn }">
      <div v-if="sceneOn" class="hero-scene-frame" role="img" :aria-label="t('home.sceneLabel', { city: site.city })">
      <HeroScene
        ref="sceneRoot"
        :poster="poster"
        :tiles="sceneTiles"
        :poles="scenePoles"
        :photos="scenePhotos"
        :dish-label="dishLabel"
        :status-label="statusLabel"
        :event-label="eventLabel"
        :book-title="bookTitle"
        :book-kicker="bookKicker"
        :book-meta="bookMeta"
        :book-label="t('home.sceneBook')"
        :received-label="t('home.sceneReceived')"
        :mark-src="markSrc"
        :compact="compact"
        :media-ready="mediaReady"
      />
      </div>
      <button
        v-if="sceneOn && motionAllowed"
        type="button"
        class="hero-video-toggle"
        :aria-label="scenePaused ? t('home.playScene') : t('home.pauseScene')"
        @click="toggleScene"
      >
        <svg v-if="scenePaused" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" /></svg>
      </button>
      <template v-else-if="videoActive">
        <video
          ref="video"
          class="hero-visual"
          :src="videoSrc"
          :poster="poster.src || undefined"
          muted
          loop
          playsinline
          preload="none"
          disablepictureinpicture
          aria-hidden="true"
          @play="paused = false"
          @pause="paused = true"
        ></video>
        <button type="button" class="hero-video-toggle" :aria-label="paused ? t('home.playVideo') : t('home.pauseVideo')" @click="toggleVideo">
          <svg v-if="paused" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" /></svg>
        </button>
      </template>
      <img
        v-else-if="poster.src"
        class="hero-visual"
        :src="poster.src"
        :srcset="poster.srcset || undefined"
        sizes="(min-width: 960px) 560px, calc(100vw - 40px)"
        :width="poster.width || 1600"
        :height="poster.height || 1200"
        :alt="poster.alt"
        :style="focusStyle"
        fetchpriority="high"
        decoding="async"
      />
      <div v-else-if="ready" class="hero-fallback ink-grain" aria-hidden="true">
        <span>{{ site.name }}</span>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import HeroScene from "./HeroScene.vue";
import { site } from "../../config/site.js";
import { assetUrl, formatFcfa, mediaSrc } from "../../lib/content.js";
import { formatOpenLabel, formatTimeOf } from "../../lib/hours.js";
import { enqueueMotion } from "../../motion/queue.js";

const props = defineProps({
  settings: { type: Object, required: true },
  poles: { type: Array, default: () => [] },
  status: { type: Object, default: null },
  ready: { type: Boolean, default: false },
  /* Pastilles affichées d'un bloc : une arrivée en deux temps ferait glisser les premières. */
  chipsReady: { type: Boolean, default: false },
  featured: { type: Object, default: null },
  nextEvent: { type: Object, default: null },
  gallery: { type: Array, default: () => [] },
  polesReady: { type: Boolean, default: false },
});

const { t } = useI18n();
const video = ref(null);
const sceneRoot = ref(null);
const allowVideo = ref(false);
const paused = ref(true);
const compact = ref(false);
const mediaReady = ref(false);
const motionAllowed = ref(false);
const scenePaused = ref(false);
let observer;
let sceneControl = null;

const statusLabel = computed(() => formatOpenLabel(props.status, t));
const poster = computed(() => mediaSrc(props.settings.hero_image || props.settings.hero_video?.poster || null));
const videoSrc = computed(() => (props.settings.hero_video?.path ? assetUrl(props.settings.hero_video.path) : ""));
const videoActive = computed(() => allowVideo.value && Boolean(videoSrc.value));
const sceneOn = computed(() => site.heroVisual === "animation" && Boolean(poster.value.src));
const markSrc = computed(() => {
  const logo = mediaSrc(props.settings.logo);
  return logo.srcSm || logo.src || "/mark-bar-resto.webp";
});

const TILE_KINDS = ["bar", "restaurant", "patisserie", "fast-food", "espace-de-fetes"];
const sceneTiles = computed(() => TILE_KINDS.map((kind) => ({ kind })));
const scenePoles = computed(() =>
  props.poles.slice(0, 5).map((pole) => {
    const cover = mediaSrc(pole.cover_image);
    return { key: pole.id || pole.slug, name: pole.name, cover: cover.srcSm || cover.src };
  })
);
const scenePhotos = computed(() =>
  props.gallery
    .filter((item) => (item.album === "soirees" || item.album === "espace-de-fetes") && item.type !== "video" && item.image)
    .slice(0, 5)
    .map((item) => {
      const image = mediaSrc(item.image);
      return { key: item.id || item.slug, src: image.srcSm || image.src };
    })
    .filter((item) => item.src)
);
const dishLabel = computed(() => {
  const item = props.featured;
  if (!item?.name || item.prix_fcfa == null || item.prix_fcfa === "") return "";
  return `${item.name} · ${formatFcfa(item.prix_fcfa)}`;
});
const eventLabel = computed(() => {
  const event = props.nextEvent;
  if (!event?.starts_at || !event.title) return "";
  const day = new Intl.DateTimeFormat(t("home.sceneLocale"), { timeZone: "Africa/Lome", weekday: "short" }).format(new Date(event.starts_at));
  return `${day} ${formatTimeOf(event.starts_at)} · ${event.title}`;
});
const bookTitle = computed(() => props.featured?.name || props.nextEvent?.title || "");
const bookKicker = computed(() => (props.featured?.name ? t("home.sceneDish") : t("home.sceneEvent")));
const bookMeta = computed(() => {
  if (props.featured?.prix_fcfa != null && props.featured?.prix_fcfa !== "") return formatFcfa(props.featured.prix_fcfa);
  return eventLabel.value;
});
const focusStyle = computed(() => {
  const { focusX, focusY } = poster.value;
  if (focusX == null || focusY == null) return undefined;
  return { objectPosition: `${focusX * 100}% ${focusY * 100}%` };
});

/** Vidéo d'ambiance : grand écran, bonne connexion, ni saveData, ni 2G/3G, ni mouvement réduit. */
function canPlayAmbient() {
  if (!window.matchMedia("(min-width: 1024px) and (hover: hover)").matches) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = navigator.connection;
  if (connection?.saveData) return false;
  if (/(^|-)(2g|3g)$/.test(connection?.effectiveType || "")) return false;
  return true;
}

function startWhenIdle(element) {
  const play = () => {
    if (video.value !== element) return;
    element.play().catch(() => {
      paused.value = true;
    });
  };
  const idle = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(play, { timeout: 3000 });
    else window.setTimeout(play, 1200);
  };
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
  observer?.disconnect();
  observer = new IntersectionObserver(([entry]) => {
    if (!entry || element.dataset.userPaused === "1") return;
    if (entry.isIntersecting) element.play().catch(() => {});
    else element.pause();
  });
  observer.observe(element);
}

function toggleVideo() {
  const element = video.value;
  if (!element) return;
  if (element.paused) {
    delete element.dataset.userPaused;
    element.play().catch(() => {});
  } else {
    element.dataset.userPaused = "1";
    element.pause();
  }
}

watch(videoActive, async (active) => {
  if (!active) return;
  await nextTick();
  if (video.value) startWhenIdle(video.value);
});

function slowConnection() {
  const connection = navigator.connection;
  if (connection?.saveData) return true;
  return /(^|-)(2g|3g)$/.test(connection?.effectiveType || "");
}

function rememberScenePause(pausedNow) {
  try {
    sessionStorage.setItem("hero-motion-paused", pausedNow ? "1" : "0");
  } catch {
    /* sessionStorage indisponible */
  }
}

function toggleScene() {
  if (!sceneControl) {
    scenePaused.value = !scenePaused.value;
    rememberScenePause(scenePaused.value);
    return;
  }
  if (scenePaused.value) sceneControl.play();
  else sceneControl.pause();
  scenePaused.value = sceneControl.paused();
}

onMounted(() => {
  allowVideo.value = canPlayAmbient();
  compact.value = window.matchMedia("(max-width: 767px)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  motionAllowed.value = sceneOn.value && !reduced && !slowConnection();
  try {
    scenePaused.value = sessionStorage.getItem("hero-motion-paused") === "1";
  } catch {
    scenePaused.value = false;
  }
  if (!motionAllowed.value) return;
  enqueueMotion(async () => {
    const started = Date.now();
    while (!props.polesReady && Date.now() - started < 4000) {
      await new Promise((resolve) => window.setTimeout(resolve, 40));
    }
    mediaReady.value = true;
    await nextTick();
    const root = sceneRoot.value?.$el;
    if (!root) return;
    const { startHeroScene } = await import("../../motion/heroScene.js");
    sceneControl = await startHeroScene(root);
    if (scenePaused.value) sceneControl.pause();
  }, { priority: 15 });
});

onBeforeUnmount(() => {
  observer?.disconnect();
  sceneControl?.destroy();
});
</script>

<style scoped>
.home-hero {
  display: grid;
  gap: 32px;
  padding-top: clamp(16px, 4vw, 48px);
}

.hero-copy {
  display: grid;
  align-content: center;
  gap: 24px;
  min-width: 0;
}

.hero-copy :deep(.ui-section-title) {
  font-size: clamp(2.5rem, 1.9rem + 3.2vw, 4.75rem);
  line-height: 0.96;
}

.hero-sub {
  max-width: 40ch;
  font-size: clamp(1.0625rem, 0.98rem + 0.45vw, 1.3rem);
  text-wrap: pretty;
}

/* Place réservée pour les pastilles (quartier, statut, pôles) qui arrivent avec les données :
   3 rangées sur mobile, 2 au-delà. Sur grand écran la colonne est centrée verticalement,
   une hauteur variable ferait bouger le H1. */
.hero-chips {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 8px;
  min-height: 124px;
  margin: 0;
  padding: 0;
  list-style: none;
  animation: hero-up 0.6s var(--ease) 0.55s both;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--ink);
  font-size: 0.95rem;
  line-height: 1.2;
  white-space: nowrap;
}

.chip svg {
  width: 16px;
  height: 16px;
  color: var(--ink-soft);
}

.chip-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ink-soft);
}

.chip.is-open {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
  color: var(--accent-text);
  font-weight: 600;
}

.chip.is-open .chip-dot {
  background: var(--accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 18%, transparent);
}

.hero-media {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: var(--radius-card);
  background: var(--surface-2);
  animation: hero-up 0.7s var(--ease) 0.2s both;
}

.hero-media.is-scene {
  background: var(--paper);
}

.hero-scene-frame {
  position: absolute;
  inset: 0;
}

.hero-media.is-scene .hero-video-toggle {
  border-color: var(--line-strong);
  background: var(--surface);
  color: var(--ink);
}

.hero-media.is-scene .hero-video-toggle:focus-visible {
  outline-color: var(--focus-ring);
}

.hero-media.is-loading {
  background: linear-gradient(90deg, var(--surface-2) 0%, var(--surface) 50%, var(--surface-2) 100%);
  background-size: 200% 100%;
  animation: hero-shimmer 1.2s var(--ease) infinite;
}

.hero-visual {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hero-fallback {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(120% 80% at 100% 100%, color-mix(in srgb, var(--accent-deep) 70%, transparent), transparent 55%),
    var(--ink-section);
  color: var(--ink-section-text);
}

.hero-fallback span {
  position: relative;
  z-index: 1;
  font-family: var(--font-serif);
  font-size: clamp(2.5rem, 8vw, 4.5rem);
  font-style: italic;
  text-align: center;
}

.hero-video-toggle {
  position: absolute;
  right: 14px;
  bottom: 14px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 1px solid color-mix(in srgb, var(--ink-section-text) 40%, transparent);
  border-radius: 50%;
  background: color-mix(in srgb, var(--ink-section) 70%, transparent);
  color: var(--ink-section-text);
  cursor: pointer;
  backdrop-filter: blur(8px);
}

.hero-video-toggle svg {
  width: 18px;
  height: 18px;
}

.hero-video-toggle:focus-visible {
  outline: 2px solid var(--ink-section-text);
  outline-offset: 3px;
}

@keyframes hero-shimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -100% 0;
  }
}

@media (min-width: 640px) {
  .hero-chips {
    min-height: 80px;
  }
}

@media (min-width: 960px) {
  .home-hero {
    grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
    align-items: stretch;
    gap: 48px;
  }

  .hero-media {
    aspect-ratio: auto;
    min-height: 560px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-media.is-loading {
    animation: none;
  }
}
</style>
