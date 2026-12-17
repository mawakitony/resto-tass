<template>
  <div v-if="mounted" ref="root" class="home-slot" :data-slot="name || undefined" :style="state !== 'empty' && lockHeight ? { minHeight: `${lockHeight}px` } : undefined">
    <slot v-if="state !== 'empty'" :loading="state === 'loading'" />
    <div v-else class="home-slot-spacer" aria-hidden="true" :style="{ height: `${lockHeight}px` }"></div>
  </div>
</template>

<script setup>
import { getCurrentInstance, onBeforeUnmount, ref, watch } from "vue";

/**
 * Emplacement d'une section de l'accueil.
 * - state 'loading' : squelette aux dimensions finales ; 'ready' : contenu ; 'empty' : rien à montrer.
 * - Vide au montage (instantané de build ou données déjà chargées) : jamais inséré.
 * - Devenu vide entièrement sous l'écran : retiré aussitôt, sans place réservée (rien de visible ne bouge).
 * - Devenu vide à l'écran : hauteur tenue tant qu'il est visible, retiré dès qu'il repasse
 *   sous l'écran (vérifié une image plus tard). L'instantané de build évite ce cas au premier écran.
 * - Prévu vide mais finalement rempli : inséré seulement si sa place est sous l'écran,
 *   sinon au prochain affichage de la page.
 * - Squelette → contenu plus court : même règle, la hauteur n'est tenue que si la section est visible.
 */
const props = defineProps({
  state: { type: String, required: true },
  name: { type: String, default: "" },
});

const instance = getCurrentInstance();
const mounted = ref(props.state !== "empty");
const root = ref(null);
const lockHeight = ref(0);
let lockedWidth = 0;
let observer = null;
let frame = 0;

function belowViewport(top) {
  return top >= window.innerHeight;
}

/** Haut de l'emplacement non inséré : bas de la section précédente (borne basse, sans le gap). */
function insertionTop() {
  const anchor = instance?.proxy?.$el;
  if (!anchor) return null;
  const previous = anchor.previousElementSibling;
  if (previous) return previous.getBoundingClientRect().bottom;
  return anchor.parentElement?.getBoundingClientRect().top ?? null;
}

function stopHolding() {
  observer?.disconnect();
  observer = null;
  cancelAnimationFrame(frame);
  frame = 0;
  window.removeEventListener("resize", onResize);
}

function release() {
  stopHolding();
  lockHeight.value = 0;
  if (props.state === "empty") mounted.value = false;
}

function releaseIfBelow() {
  frame = 0;
  if (root.value && belowViewport(root.value.getBoundingClientRect().top)) release();
}

function scheduleCheck() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(releaseIfBelow);
}

function onResize() {
  if (props.state === "empty") scheduleCheck();
  else if (root.value && root.value.offsetWidth !== lockedWidth) release();
}

function holdUntilBelow() {
  stopHolding();
  lockedWidth = root.value.offsetWidth;
  window.addEventListener("resize", onResize, { passive: true });
  if (typeof IntersectionObserver === "undefined") return;
  observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) scheduleCheck();
  });
  observer.observe(root.value);
}

watch(
  () => props.state,
  (next) => {
    if (!mounted.value) {
      const top = next === "empty" ? null : insertionTop();
      if (top != null && belowViewport(top)) mounted.value = true;
      return;
    }
    if (!root.value) return;
    if (next === "loading") {
      stopHolding();
      lockHeight.value = 0;
      return;
    }
    const box = root.value.getBoundingClientRect();
    if (belowViewport(box.top)) {
      stopHolding();
      lockHeight.value = 0;
      if (next === "empty") mounted.value = false;
      return;
    }
    lockHeight.value = box.height;
    holdUntilBelow();
  },
  { flush: "pre" }
);

onBeforeUnmount(stopHolding);
</script>

<style scoped>
.home-slot {
  min-width: 0;
}
</style>
