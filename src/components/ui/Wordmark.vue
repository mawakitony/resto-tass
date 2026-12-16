<template>
  <span ref="root" class="wm" :class="{ 'is-reveal': reveal }" aria-hidden="true">
    <span v-for="(ch, index) in chars" :key="index" class="wm-c">
      <span class="wm-i">{{ ch === " " ? "\u00a0" : ch }}</span>
    </span>
  </span>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { coarsePointer, enqueueMotion } from "../../motion/queue";

const props = defineProps({
  text: { type: String, required: true },
  reveal: { type: Boolean, default: false },
  wave: { type: Boolean, default: false },
});

const root = ref(null);
const chars = computed(() => [...props.text]);
let stop = () => {};

onMounted(() => {
  const node = root.value;
  if (!node) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || coarsePointer()) {
    node.classList.remove("is-reveal");
    return;
  }
  enqueueMotion(() => import("../../motion/wordmark.js").then((mod) => {
    if (!root.value) return;
    stop = mod.attachWordmark(root.value, { reveal: props.reveal, wave: props.wave });
  }), { priority: 60 });
});

onUnmounted(() => stop());
</script>

<style scoped>
.wm-c {
  display: inline-block;
  overflow: hidden;
  vertical-align: bottom;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}

.wm-i {
  display: inline-block;
  transform-origin: 50% 100%;
  transition: color 0.3s;
}

.wm-i.is-hot {
  color: var(--accent-text);
}

@media (prefers-reduced-motion: no-preference) {
  .wm.is-reveal .wm-i {
    transform: translateY(120%);
  }
}
</style>
