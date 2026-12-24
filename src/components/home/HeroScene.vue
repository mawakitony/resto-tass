<template>
  <div class="scene" aria-hidden="true">
    <div class="scene-glow" aria-hidden="true"></div>

    <div class="scene-orbit" data-orbit aria-hidden="true">
      <div
        v-for="tile in tiles"
        :key="tile.kind"
        class="scene-tile"
        :class="`is-${tile.kind}`"
        data-tile
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path v-if="tile.kind === 'bar'" d="M8 6h16l-2 10a6 6 0 0 1-12 0L8 6zm8 12v6m-4 2h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          <path v-else-if="tile.kind === 'restaurant'" d="M7 16a9 9 0 0 0 18 0H7zm9-9v5m-4-4v4m8-4v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          <path v-else-if="tile.kind === 'patisserie'" d="M8 18h16v6H8v-6zm2-4h12l-1 4H11l-1-4zm6-6c2 2 2 4 0 6-2-2-2-4 0-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
          <path v-else-if="tile.kind === 'fast-food'" d="M6 14c0-4 4.5-7 10-7s10 3 10 7H6zm0 3h20v2a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4v-2z" fill="none" stroke="currentColor" stroke-width="1.8" />
          <path v-else d="M11 8c0 4-2 5-2 8a4 4 0 0 0 8 0c0-3-2-4-2-8m6 1c0 3.5-1.6 4.4-1.6 7a3.2 3.2 0 0 0 6.4 0c0-2.6-1.6-3.5-1.6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </div>
    </div>

    <div class="scene-portrait" data-portrait>
      <img
        class="scene-photo"
        :src="poster.srcSm || poster.src"
        :srcset="poster.srcset || undefined"
        sizes="(min-width: 960px) 280px, 56vw"
        :width="poster.smWidth || poster.width || 600"
        :height="poster.height || 600"
        alt=""
        fetchpriority="high"
        decoding="async"
      />
    </div>

    <p v-if="dishLabel" class="scene-card scene-card-dish" data-card>{{ dishLabel }}</p>
    <p v-if="statusLabel" class="scene-card scene-card-status" data-card>{{ statusLabel }}</p>
    <p v-if="eventLabel" class="scene-card scene-card-event" data-card>{{ eventLabel }}</p>

    <svg class="scene-ring" viewBox="0 0 120 120" data-ring aria-hidden="true">
      <circle
        v-for="(arc, index) in arcs"
        :key="arc"
        class="scene-arc"
        data-arc
        cx="60"
        cy="60"
        r="46"
        fill="none"
        :stroke="arc"
        stroke-width="8"
        stroke-linecap="round"
        :stroke-dasharray="arcDash"
        :stroke-dashoffset="arcDash"
        :transform="`rotate(${index * 72 - 90} 60 60)`"
      />
    </svg>
    <img class="scene-mark" data-mark :src="markSrc" width="72" height="72" alt="" decoding="async" />

    <svg class="scene-ribbon" viewBox="0 0 320 180" data-ribbon aria-hidden="true">
      <path data-ribbon-path d="M-10 110 C 50 40, 90 150, 150 90 S 250 30, 330 100" fill="none" stroke="url(#hero-ribbon)" stroke-width="18" stroke-linecap="round" stroke-dasharray="420" stroke-dashoffset="420" />
      <defs>
        <linearGradient id="hero-ribbon" x1="0" x2="1">
          <stop offset="0" stop-color="var(--accent)" />
          <stop offset="0.5" stop-color="var(--logo-orange)" />
          <stop offset="1" stop-color="var(--logo-red)" />
        </linearGradient>
      </defs>
    </svg>
    <div class="scene-poles" data-poles>
      <figure v-for="pole in poles" :key="pole.key" class="scene-pole" data-pole>
        <img v-if="mediaReady && pole.cover" :src="pole.cover" width="72" height="72" alt="" loading="lazy" decoding="async" />
        <figcaption>{{ pole.name }}</figcaption>
      </figure>
    </div>

    <div v-if="bookTitle" class="scene-book" data-book>
      <p class="scene-book-kicker">{{ bookKicker }}</p>
      <p class="scene-book-title">{{ bookTitle }}</p>
      <p v-if="bookMeta" class="scene-book-meta">{{ bookMeta }}</p>
      <span class="scene-book-cta" data-book-cta>{{ bookLabel }}</span>
      <span class="scene-book-done" data-book-done>{{ receivedLabel }}</span>
      <span class="scene-cursor" data-cursor aria-hidden="true"></span>
      <span v-for="n in 10" :key="n" class="scene-confetti" data-confetti :class="`tone-${n % 3}`"></span>
    </div>

    <div class="scene-bubbles" data-bubbles>
      <img
        v-for="photo in mediaReady ? photos : []"
        :key="photo.key"
        class="scene-bubble"
        data-bubble
        :src="photo.src"
        width="88"
        height="88"
        alt=""
        loading="lazy"
        decoding="async"
      />
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  poster: { type: Object, required: true },
  tiles: { type: Array, default: () => [] },
  poles: { type: Array, default: () => [] },
  photos: { type: Array, default: () => [] },
  dishLabel: { type: String, default: "" },
  statusLabel: { type: String, default: "" },
  eventLabel: { type: String, default: "" },
  bookTitle: { type: String, default: "" },
  bookKicker: { type: String, default: "" },
  bookMeta: { type: String, default: "" },
  bookLabel: { type: String, default: "" },
  receivedLabel: { type: String, default: "" },
  markSrc: { type: String, default: "/mark-bar-resto.webp" },
  compact: { type: Boolean, default: false },
  mediaReady: { type: Boolean, default: false },
});

const arcs = ["var(--accent)", "var(--logo-orange)", "var(--logo-red)", "var(--accent-deep)", "var(--logo-orange)"];
const arcDash = 48;
const compact = computed(() => props.compact);
</script>

<style scoped>
.scene {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--paper);
  color: var(--ink);
}

.scene-glow {
  position: absolute;
  inset: 18%;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--accent) 22%, transparent), transparent 68%);
  pointer-events: none;
}

.scene-orbit,
.scene-portrait,
.scene-ring,
.scene-mark,
.scene-ribbon,
.scene-poles,
.scene-book,
.scene-bubbles,
.scene-card {
  position: absolute;
}

.scene-orbit {
  inset: 0;
}

.scene-tile {
  position: absolute;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface);
  color: var(--accent-text);
}

.scene-tile svg {
  width: 26px;
  height: 26px;
}

.scene-tile.is-bar { left: 44%; top: 4%; }
.scene-tile.is-restaurant { left: 82%; top: 30%; }
.scene-tile.is-patisserie { left: 74%; top: 62%; }
.scene-tile.is-fast-food { left: 18%; top: 70%; }
.scene-tile.is-espace-de-fetes { left: 6%; top: 38%; }

.scene-portrait {
  left: 50%;
  top: 50%;
  width: min(58%, 280px);
  aspect-ratio: 1;
  border-radius: 50%;
  overflow: hidden;
  background: var(--surface-2);
  transform: translate(-50%, -50%);
}

.scene-photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.scene-card {
  z-index: 2;
  max-width: 46%;
  margin: 0;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--surface);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 1.3;
}

.scene-card-dish { left: 4%; bottom: 6%; }
.scene-card-status { left: 4%; top: 6%; }
.scene-card-event { right: 68px; bottom: 6%; max-width: 40%; }

.scene-ring,
.scene-mark,
.scene-ribbon,
.scene-poles,
.scene-book,
.scene-bubbles {
  opacity: 0;
}

.scene-ring {
  left: 50%;
  top: 50%;
  width: min(72%, 320px);
  height: auto;
  transform: translate(-50%, -50%);
}

.scene-mark {
  left: 50%;
  top: 50%;
  width: 72px;
  height: 72px;
  object-fit: contain;
  transform: translate(-50%, -50%);
}

.scene-ribbon {
  inset: 18% 0 auto;
  width: 100%;
  height: 46%;
}

.scene-poles {
  inset: auto 6% 12%;
  display: flex;
  justify-content: space-between;
  gap: 6px;
}

.scene-pole {
  display: grid;
  justify-items: center;
  gap: 6px;
  margin: 0;
  width: 18%;
  transform: scale(0);
}

.scene-pole img {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
  object-fit: cover;
  background: var(--surface-2);
}

.scene-pole figcaption {
  font-family: var(--font-mono);
  font-size: 10px;
  line-height: 1.2;
  text-align: center;
  color: var(--ink);
}

.scene-book {
  left: 8%;
  right: 8%;
  top: 16%;
  padding: 18px 16px 16px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
}

.scene-book-kicker,
.scene-book-meta,
.scene-book-title,
.scene-book-done {
  margin: 0;
}

.scene-book-kicker,
.scene-book-meta {
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 11px;
}

.scene-book-title {
  margin-top: 6px;
  font-size: 1.25rem;
  line-height: 1.2;
}

.scene-book-cta,
.scene-book-done {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  margin-top: 12px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  font-size: 0.9rem;
  font-weight: 600;
}

.scene-book-cta {
  background: var(--accent);
  color: var(--accent-contrast);
}

.scene-book-done {
  position: absolute;
  left: 16px;
  bottom: 16px;
  opacity: 0;
  background: var(--accent);
  color: var(--accent-contrast);
}

.scene-cursor {
  position: absolute;
  left: 42%;
  bottom: 22%;
  width: 22px;
  height: 22px;
  border-radius: 50% 50% 50% 0;
  background: var(--ink);
  transform: rotate(-20deg);
  opacity: 0;
}

.scene-confetti {
  position: absolute;
  left: 50%;
  top: 60%;
  width: 7px;
  height: 10px;
  border-radius: 2px;
  opacity: 0;
}

.tone-0 { background: var(--accent); }
.tone-1 { background: var(--logo-orange); }
.tone-2 { background: var(--logo-red); }

.scene-bubbles {
  inset: 0;
}

.scene-bubble {
  position: absolute;
  width: 22%;
  height: auto;
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  object-fit: cover;
  background: var(--surface-2);
  transform: scale(0);
}

.scene-bubble:nth-child(1) { left: 8%; top: 18%; }
.scene-bubble:nth-child(2) { right: 10%; top: 14%; }
.scene-bubble:nth-child(3) { left: 12%; bottom: 14%; }
.scene-bubble:nth-child(4) { right: 12%; bottom: 16%; }
.scene-bubble:nth-child(5) { left: 39%; top: 6%; }

@media (max-width: 767px) {
  .scene-tile.is-fast-food,
  .scene-tile.is-espace-de-fetes,
  .scene-card-event {
    display: none;
  }

  .scene-portrait {
    width: min(46%, 168px);
    top: 48%;
  }

  .scene-tile {
    width: 40px;
    height: 40px;
  }

  .scene-tile.is-bar { left: 40%; top: 16%; }
  .scene-tile.is-restaurant { left: 4%; top: 44%; }
  .scene-tile.is-patisserie { left: 82%; top: 44%; }
  .scene-card-status { top: 3%; left: auto; right: 3%; max-width: 58%; }
  .scene-card-dish { left: 3%; bottom: 5%; max-width: 58%; }

  .scene-card {
    font-size: 10px;
    padding: 6px 8px;
  }

  .scene-poles {
    inset: auto 8px 62px;
    gap: 2px;
  }

  .scene-pole {
    width: 19%;
  }

  .scene-pole figcaption {
    width: 100%;
    font-size: 8px;
  }
}
</style>
