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

    <div class="hero-frame">
    <div
      class="hero-media"
      :class="{ 'is-loading': !ready && !poster.src }"
      role="img"
      :aria-label="poster.alt || t('home.heroAlt')"
    >
      <img
        v-if="poster.src"
        class="hero-visual"
        :src="poster.src"
        :srcset="poster.srcset || undefined"
        sizes="(min-width: 960px) 560px, calc(100vw - 40px)"
        :width="poster.width || 1200"
        :height="poster.height || 1500"
        alt=""
        :style="focusStyle"
        fetchpriority="high"
        decoding="sync"
      />
      <video
        v-if="videoMounted"
        ref="video"
        class="hero-visual hero-video"
        :class="{ 'is-on': videoVisible }"
        :src="videoSrc"
        muted
        loop
        playsinline
        preload="none"
        disablepictureinpicture
        aria-hidden="true"
        @playing="videoVisible = true"
        @play="paused = false"
        @pause="paused = true"
      ></video>
      <div v-if="ready && !poster.src" class="hero-fallback ink-grain" aria-hidden="true">
        <span>{{ site.name }}</span>
      </div>
    </div>
      <button
        v-if="videoVisible"
        type="button"
        class="hero-video-toggle"
        :aria-label="paused ? t('home.playVideo') : t('home.pauseVideo')"
        @click="toggleVideo"
      >
        <svg v-if="paused" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" /></svg>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import { site } from "../../config/site.js";
import { bootstrap } from "../../lib/bootstrap.js";
import { assetUrl, mediaSrc } from "../../lib/content.js";
import { formatOpenLabel } from "../../lib/hours.js";

const props = defineProps({
  settings: { type: Object, required: true },
  poles: { type: Array, default: () => [] },
  status: { type: Object, default: null },
  ready: { type: Boolean, default: false },
  /* Pastilles affichées d'un bloc : une arrivée en deux temps ferait glisser les premières. */
  chipsReady: { type: Boolean, default: false },
});

const { t } = useI18n();
const video = ref(null);
const videoMounted = ref(false);
const videoVisible = ref(false);
const paused = ref(true);
let observer;
let onScreen = true;

const statusLabel = computed(() => formatOpenLabel(props.status, t));
const poster = computed(() => {
  const image = props.settings.hero_video?.poster || props.settings.hero_image || null;
  const media = mediaSrc(image);
  if (!image || typeof image !== "object") return media;
  const local = bootstrap.heroLcp || {};
  const src = local[image.path] || media.src;
  const small = image.sm_path ? local[image.sm_path] || media.srcSm : "";
  return {
    ...media,
    src,
    srcSm: small || src,
    srcset: small && src ? `${small} ${image.sm_width || 600}w, ${src} ${image.width || 1200}w` : media.srcset,
  };
});
const videoSrc = computed(() => {
  const path = props.settings.hero_video?.path;
  if (!path) return "";
  const mobile = window.matchMedia("(max-width: 767px)").matches;
  return assetUrl(mobile ? mobileVideoPath(path) : path);
});
const focusStyle = computed(() => {
  const { focusX, focusY } = poster.value;
  if (focusX == null || focusY == null) return undefined;
  return { objectPosition: `${focusX * 100}% ${focusY * 100}%` };
});

function mobileVideoPath(path) {
  return String(path).replace(/(\.[a-z0-9]+)$/i, "-540$1");
}

/** Vidéo après le LCP : mouvement autorisé, connexion rapide, sans saveData. Le mobile prend le fichier -540. */
function canPlayAmbient() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = navigator.connection;
  if (connection?.saveData) return false;
  if (/(^|-)(2g|3g)$/.test(connection?.effectiveType || "")) return false;
  return Boolean(props.settings.hero_video?.path);
}

function afterLcp(callback) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    callback();
  };
  const idle = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 2500 });
    else window.setTimeout(run, 200);
  };
  /* Le premier candidat LCP est souvent le titre. La vidéo attend que le poster soit le LCP, puis l'inactivité. */
  let waits = 0;
  const afterPoster = () => {
    const img = document.querySelector("img.hero-visual");
    if (!img) {
      if (waits < 40) {
        waits += 1;
        window.setTimeout(afterPoster, 50);
      } else idle();
      return;
    }
    const waitForPosterLcp = () => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        idle();
      };
      const posterIsLcp = () => {
        const entries = performance.getEntriesByType("largest-contentful-paint");
        const last = entries[entries.length - 1];
        return Boolean(last && (last.element === img || last.url === img.currentSrc || last.url === img.src));
      };
      if (posterIsLcp()) {
        finish();
        return;
      }
      try {
        const observerLcp = new PerformanceObserver(() => {
          if (!posterIsLcp()) return;
          observerLcp.disconnect();
          finish();
        });
        observerLcp.observe({ type: "largest-contentful-paint", buffered: true });
        window.setTimeout(() => {
          observerLcp.disconnect();
          finish();
        }, 2000);
      } catch {
        finish();
      }
    };
    const ready = () => {
      if (typeof img.decode === "function") img.decode().then(waitForPosterLcp, waitForPosterLcp);
      else waitForPosterLcp();
    };
    if (img.complete && img.naturalWidth) ready();
    else {
      img.addEventListener("load", ready, { once: true });
      img.addEventListener("error", idle, { once: true });
    }
  };
  if (document.readyState === "complete") afterPoster();
  else window.addEventListener("load", afterPoster, { once: true });
}

function bindVideo(element) {
  observer?.disconnect();
  observer = new IntersectionObserver(([entry]) => {
    onScreen = Boolean(entry?.isIntersecting);
    if (!entry || element.dataset.userPaused === "1") return;
    if (entry.isIntersecting && !document.hidden) element.play().catch(() => {});
    else element.pause();
  });
  observer.observe(element);
}

function onVisibility() {
  const element = video.value;
  if (!element || element.dataset.userPaused === "1") return;
  if (document.hidden || !onScreen) element.pause();
  else element.play().catch(() => {});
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

watch(videoMounted, async (mounted) => {
  if (!mounted) return;
  await nextTick();
  if (!video.value) return;
  bindVideo(video.value);
  video.value.play().catch(() => {
    paused.value = true;
  });
});

watch(
  () => props.settings.hero_video?.path,
  (path) => {
    if (!path || videoMounted.value || !canPlayAmbient()) return;
    afterLcp(() => {
      if (!videoMounted.value && canPlayAmbient()) videoMounted.value = true;
    });
  },
  { immediate: true }
);

onMounted(() => {
  document.addEventListener("visibilitychange", onVisibility);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  document.removeEventListener("visibilitychange", onVisibility);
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

.hero-frame {
  position: relative;
  min-width: 0;
}

.hero-media {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  background: transparent;
  animation: hero-up 0.7s var(--ease) 0.2s both;
  -webkit-mask-image: radial-gradient(
    ellipse 50% 50% at 50% 50%,
    #000 34%,
    rgba(0, 0, 0, 0.86) 50%,
    rgba(0, 0, 0, 0.48) 66%,
    rgba(0, 0, 0, 0.16) 82%,
    transparent 100%
  );
  -webkit-mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-image: radial-gradient(
    ellipse 50% 50% at 50% 50%,
    #000 34%,
    rgba(0, 0, 0, 0.86) 50%,
    rgba(0, 0, 0, 0.48) 66%,
    rgba(0, 0, 0, 0.16) 82%,
    transparent 100%
  );
  mask-repeat: no-repeat;
  mask-size: 100% 100%;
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

.hero-video {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.45s var(--ease);
}

.hero-video.is-on {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .hero-video {
    transition: none;
  }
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
  right: 20%;
  bottom: 16%;
  z-index: 2;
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

@media (max-width: 959px) {
  .hero-frame {
    order: -1;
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

  .hero-frame,
  .hero-media {
    min-height: 560px;
  }

  .hero-media {
    aspect-ratio: auto;
    height: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-media.is-loading {
    animation: none;
  }
}
</style>
