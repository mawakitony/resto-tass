<template>
  <div v-if="mounted" ref="root" class="home-slot" :style="lockHeight ? { minHeight: `${lockHeight}px` } : undefined">
    <slot v-if="state !== 'empty'" :loading="state === 'loading'" />
    <div v-else class="home-slot-spacer" aria-hidden="true"></div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from "vue";

/**
 * Emplacement d'une section de l'accueil.
 * - state 'loading' : squelette aux dimensions finales ; 'ready' : contenu ; 'empty' : rien à montrer.
 * - Décision avant le premier rendu : une section déjà vide au montage n'est jamais insérée.
 * - En quittant le squelette, la hauteur mesurée devient un min-height : la section
 *   ne rétrécit pas (vide → espace réservé de même hauteur).
 */
const props = defineProps({
  state: { type: String, required: true },
});

const mounted = props.state !== "empty";
const root = ref(null);
const lockHeight = ref(0);
let lockedWidth = 0;

function onResize() {
  if (props.state !== "ready" || !root.value || root.value.offsetWidth === lockedWidth) return;
  lockHeight.value = 0;
  window.removeEventListener("resize", onResize);
}

watch(
  () => props.state,
  (next, previous) => {
    if (previous !== "loading" || next === "loading" || !root.value) return;
    const box = root.value.getBoundingClientRect();
    lockHeight.value = box.height;
    lockedWidth = root.value.offsetWidth;
    window.addEventListener("resize", onResize, { passive: true });
  },
  { flush: "pre" }
);

onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
});
</script>

<style scoped>
.home-slot {
  min-width: 0;
}
</style>
