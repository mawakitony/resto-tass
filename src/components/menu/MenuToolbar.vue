<template>
  <div class="menu-toolbar">
    <div class="menu-search" role="search">
      <label class="sr-only" for="menu-search-input">{{ t("menu.search.label") }}</label>
      <svg class="menu-search-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6" />
        <path d="M16 16l4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      </svg>
      <input
        id="menu-search-input"
        ref="input"
        type="search"
        :value="query"
        :placeholder="t('menu.search.placeholder')"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="search"
        @input="emit('update:query', $event.target.value)"
        @keydown.esc="clear"
      />
      <button v-if="query" type="button" class="menu-search-clear" :aria-label="t('menu.search.clear')" @click="clear">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </button>
    </div>

    <div v-if="availableTags.length" class="menu-tags" role="group" :aria-label="t('menu.tags.label')">
      <button
        v-for="tag in availableTags"
        :key="tag.value"
        type="button"
        class="menu-tag"
        :aria-pressed="tags.includes(tag.value) ? 'true' : 'false'"
        @click="toggle(tag.value)"
      >
        <svg v-if="tags.includes(tag.value)" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        {{ tag.label }}
      </button>
    </div>

    <div class="menu-status">
      <p class="menu-count" aria-live="polite">
        <template v-if="filtered">{{ t("menu.count", count) }}<template v-if="searching"> · {{ t("menu.search.scope") }}</template></template>
      </p>
      <button v-if="filtered" type="button" class="menu-reset" @click="emit('reset')">{{ t("menu.tags.reset") }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  query: { type: String, default: "" },
  tags: { type: Array, default: () => [] },
  availableTags: { type: Array, default: () => [] },
  count: { type: Number, default: 0 },
  filtered: { type: Boolean, default: false },
  searching: { type: Boolean, default: false },
});
const emit = defineEmits(["update:query", "update:tags", "reset"]);
const { t } = useI18n();
const input = ref(null);

function clear() {
  emit("update:query", "");
  input.value?.focus();
}

function toggle(value) {
  const next = props.tags.includes(value) ? props.tags.filter((tag) => tag !== value) : [...props.tags, value];
  emit("update:tags", next);
}
</script>

<style scoped>
.menu-toolbar {
  display: grid;
  gap: 12px;
  min-width: 0;
}

.menu-search {
  position: relative;
  display: flex;
  align-items: center;
}

.menu-search-icon {
  position: absolute;
  left: 18px;
  color: var(--ink-soft);
  pointer-events: none;
}

.menu-search input {
  width: 100%;
  min-height: 52px;
  padding: 0 52px 0 48px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  font-size: max(16px, 1.0625rem);
  appearance: none;
  transition: border-color 0.3s var(--ease);
}

.menu-search input::-webkit-search-cancel-button,
.menu-search input::-webkit-search-decoration {
  appearance: none;
}

.menu-search input:focus-visible {
  border-color: var(--ink);
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.menu-search-clear {
  position: absolute;
  right: 4px;
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-soft);
  cursor: pointer;
}

.menu-search-clear:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -2px;
}

.menu-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.menu-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--ink);
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.3s var(--ease), border-color 0.3s var(--ease), color 0.3s var(--ease);
}

.menu-tag[aria-pressed="true"] {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-contrast);
}

.menu-tag:focus-visible,
.menu-reset:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.menu-status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 16px;
  min-height: 24px;
}

.menu-count {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.menu-reset {
  min-height: 44px;
  margin: -10px 0;
  padding: 0 4px;
  border: 0;
  background: transparent;
  color: var(--accent-text);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

@media (hover: hover) {
  .menu-tag[aria-pressed="false"]:hover {
    border-color: var(--line-strong);
  }

  .menu-search-clear:hover {
    color: var(--ink);
  }
}

@media (min-width: 768px) {
  .menu-toolbar {
    grid-template-columns: minmax(280px, 420px) minmax(0, 1fr);
    align-items: center;
    gap: 12px 20px;
  }

  .menu-status {
    grid-column: 1 / -1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .menu-search input,
  .menu-tag {
    transition: none;
  }
}
</style>
