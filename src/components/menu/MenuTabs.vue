<template>
  <div class="menu-tabs" role="tablist" :aria-label="t('menu.polesLabel')" @keydown="onKey">
    <button
      v-for="(tab, index) in tabs"
      :id="`menu-tab-${tab.key}`"
      :key="tab.key"
      :ref="(el) => (buttons[index] = el)"
      type="button"
      role="tab"
      class="menu-tab"
      :class="{ 'is-active': tab.key === active, 'is-dimmed': dimmed }"
      :aria-selected="tab.key === active ? 'true' : 'false'"
      :aria-controls="panelId"
      :tabindex="tab.key === active ? 0 : -1"
      @click="emit('select', tab.key)"
    >
      <span>{{ tab.name }}</span>
      <span class="menu-tab-count" aria-hidden="true">{{ tab.count }}</span>
    </button>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUpdate, watch } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  tabs: { type: Array, default: () => [] },
  active: { type: String, default: "" },
  dimmed: { type: Boolean, default: false },
  panelId: { type: String, required: true },
});
const emit = defineEmits(["select"]);
const { t } = useI18n();
let buttons = [];

onBeforeUpdate(() => {
  buttons = [];
});

function onKey(event) {
  const current = props.tabs.findIndex((tab) => tab.key === props.active);
  const last = props.tabs.length - 1;
  let next = null;
  if (event.key === "ArrowRight") next = current >= last ? 0 : current + 1;
  else if (event.key === "ArrowLeft") next = current <= 0 ? last : current - 1;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = last;
  if (next == null) return;
  event.preventDefault();
  emit("select", props.tabs[next].key);
  nextTick(() => buttons[next]?.focus());
}

/* Onglet actif hors champ (barre défilante sur mobile) : le ramener en vue. */
watch(
  () => props.active,
  async () => {
    await nextTick();
    const index = props.tabs.findIndex((tab) => tab.key === props.active);
    const button = buttons[index];
    const track = button?.parentElement;
    if (!button || !track || track.scrollWidth <= track.clientWidth) return;
    const left = button.offsetLeft - track.offsetLeft;
    if (left < track.scrollLeft || left + button.offsetWidth > track.scrollLeft + track.clientWidth) {
      track.scrollTo({ left: Math.max(0, left - 20), behavior: "smooth" });
    }
  },
  { immediate: true }
);
</script>

<style scoped>
.menu-tabs {
  display: flex;
  gap: 8px;
  margin-inline: -20px;
  padding: 2px 20px 6px;
  overflow-x: auto;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
}

.menu-tabs::-webkit-scrollbar {
  display: none;
}

.menu-tab {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 20px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 1.0625rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  cursor: pointer;
  transition: background-color 0.3s var(--ease), border-color 0.3s var(--ease), color 0.3s var(--ease), opacity 0.3s var(--ease);
}

.menu-tab-count {
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.04em;
}

.menu-tab.is-active {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--paper);
}

.menu-tab.is-active .menu-tab-count {
  color: color-mix(in srgb, var(--paper) 72%, transparent);
}

/* Recherche en cours sur toute la carte : l'onglet reste cliquable mais n'est plus le filtre. */
.menu-tab.is-dimmed.is-active {
  border-color: var(--line-strong);
  background: transparent;
  color: var(--ink);
}

.menu-tab.is-dimmed.is-active .menu-tab-count {
  color: var(--ink-soft);
}

.menu-tab:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

@media (hover: hover) {
  .menu-tab:not(.is-active):hover {
    border-color: var(--ink);
  }
}

@media (min-width: 768px) {
  .menu-tabs {
    flex-wrap: wrap;
    margin-inline: 0;
    padding-inline: 0;
    overflow: visible;
  }
}

@media (prefers-reduced-motion: reduce) {
  .menu-tab {
    transition: none;
  }
}
</style>
