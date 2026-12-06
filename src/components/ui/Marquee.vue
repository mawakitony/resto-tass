<template>
  <div ref="root" class="ui-marquee" tabindex="0" :aria-label="label || undefined">
    <div class="ui-marquee-track">
      <span v-for="(item, index) in items" :key="`a-${index}`" class="tile">
        <img v-if="item.icon" :src="item.icon" width="32" height="32" alt="" loading="lazy" decoding="async" />
        <span>{{ item.label }}</span>
      </span>
      <span v-for="(item, index) in items" :key="`b-${index}`" class="tile" aria-hidden="true">
        <img v-if="item.icon" :src="item.icon" width="32" height="32" alt="" loading="lazy" decoding="async" />
        <span>{{ item.label }}</span>
      </span>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { enqueueMotion } from "../../motion/queue";

defineProps({
  items: { type: Array, required: true },
  label: { type: String, default: "" },
});

const root = ref(null);
let stop = () => {};

onMounted(() => {
  enqueueMotion(
    () =>
      import("../../motion/marquee.js").then((mod) => {
        if (root.value) stop = mod.attachMarquee(root.value);
      }),
    { priority: 60 }
  );
});

onUnmounted(() => stop());
</script>

<style scoped>
.ui-marquee {
  position: relative;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  border-block: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink);
  mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}

.ui-marquee.is-driven .ui-marquee-track {
  animation: none;
}

.ui-marquee:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.ui-marquee-track {
  display: flex;
  width: max-content;
  animation: ui-marquee 36s linear infinite;
  will-change: transform;
}

.tile {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  margin: 12px 28px;
  font-family: var(--font-display);
  font-size: clamp(1.25rem, 1rem + 1vw, 1.75rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  white-space: nowrap;
}

.tile img {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--logo-tile);
}

@keyframes ui-marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}

.ui-marquee:hover .ui-marquee-track,
.ui-marquee:focus-within .ui-marquee-track {
  animation-play-state: paused;
}

@media (prefers-reduced-motion: reduce) {
  .ui-marquee-track {
    animation: none;
    flex-wrap: wrap;
    width: auto;
  }

  .tile[aria-hidden="true"] {
    display: none;
  }
}
</style>
