<template>
  <nav ref="nav" class="cat-nav" :aria-label="t('menu.categoriesLabel')">
    <ul ref="track" class="cat-nav-track">
      <li v-for="category in categories" :key="category.id">
        <a
          class="cat-nav-link"
          :class="{ 'is-active': category.id === active }"
          :href="`#${category.id}`"
          :aria-current="category.id === active ? 'true' : undefined"
          :data-cat="category.id"
          @click="onClick($event, category.id)"
        >
          {{ category.name }}
        </a>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { getLenis } from "../../composables/useSmoothScroll";

const props = defineProps({
  categories: { type: Array, default: () => [] },
});
const { t } = useI18n();
const nav = ref(null);
const track = ref(null);
const active = ref(props.categories[0]?.id || "");
let frame = 0;
let lockUntil = 0;
let lockTimer = 0;

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Bas de la barre collante : sous l'en-tête du site + hauteur de la nav. */
function stickyLine() {
  if (!nav.value) return 140;
  const top = Number.parseFloat(getComputedStyle(nav.value).top) || 0;
  return top + nav.value.offsetHeight;
}

function spy() {
  frame = 0;
  if (performance.now() < lockUntil || !props.categories.length) return;
  const line = stickyLine() + 24;
  let current = props.categories[0].id;
  for (const category of props.categories) {
    const el = document.getElementById(category.id);
    if (!el) continue;
    if (el.getBoundingClientRect().top - line <= 0) current = category.id;
    else break;
  }
  active.value = current;
}

function onScroll() {
  if (!frame) frame = requestAnimationFrame(spy);
}

function revealChip(id) {
  const list = track.value;
  const chip = list?.querySelector(`[data-cat="${CSS.escape(id)}"]`);
  if (!chip || list.scrollWidth <= list.clientWidth) return;
  const left = chip.offsetLeft - list.offsetLeft;
  if (left < list.scrollLeft || left + chip.offsetWidth > list.scrollLeft + list.clientWidth) {
    list.scrollTo({ left: Math.max(0, left - 20), behavior: reducedMotion() ? "auto" : "smooth" });
  }
}

function scrollToCategory(id) {
  const section = document.getElementById(id);
  if (!section) return;
  const top = Math.max(0, section.getBoundingClientRect().top + window.scrollY - stickyLine() - 16);
  active.value = id;
  window.clearTimeout(lockTimer);
  lockUntil = performance.now() + 1400;
  const release = () => {
    lockUntil = 0;
    spy();
  };
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(top, { duration: 0.9, onComplete: release });
  } else {
    window.scrollTo({ top, behavior: reducedMotion() ? "auto" : "smooth" });
    lockTimer = window.setTimeout(release, reducedMotion() ? 50 : 900);
  }
  section.querySelector("h2")?.focus({ preventScroll: true });
}

function onClick(event, id) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  scrollToCategory(id);
}

watch(active, (id) => nextTick(() => revealChip(id)));

watch(
  () => props.categories.map((category) => category.id).join("|"),
  () => nextTick(spy)
);

onMounted(() => {
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  spy();
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("resize", onScroll);
  window.clearTimeout(lockTimer);
  if (frame) cancelAnimationFrame(frame);
});

defineExpose({ scrollToCategory });
</script>

<style scoped>
.cat-nav {
  --cat-nav-bleed: 20px;
  position: sticky;
  top: var(--menu-sticky-top, 76px);
  z-index: 20;
  margin: 0 calc(-1 * var(--cat-nav-bleed)) 8px;
  padding: 10px var(--cat-nav-bleed);
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--paper) 92%, transparent);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}

.cat-nav-track {
  display: flex;
  gap: 6px;
  margin: 0;
  padding: 0;
  overflow-x: auto;
  list-style: none;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
}

.cat-nav-track::-webkit-scrollbar {
  display: none;
}

.cat-nav-track li {
  flex: none;
}

.cat-nav-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  border-radius: var(--radius-pill);
  color: var(--ink-soft);
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 0.3s var(--ease), color 0.3s var(--ease);
}

.cat-nav-link.is-active {
  background: color-mix(in srgb, var(--accent) 12%, var(--paper));
  color: var(--accent-text);
}

.cat-nav-link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

@media (hover: hover) {
  .cat-nav-link:not(.is-active):hover {
    color: var(--ink);
  }
}

@media (min-width: 768px) {
  .cat-nav {
    --cat-nav-bleed: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cat-nav-link {
    transition: none;
  }
}
</style>
