<template>
  <button
    type="button"
    class="theme-toggle"
    :aria-label="dark ? t('theme.toLight') : t('theme.toDark')"
    :aria-pressed="dark"
    @click="onClick"
  >
    <svg v-if="dark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 4.5V3m0 18v-1.5M4.5 12H3m18 0h-1.5M6.4 6.4 5.3 5.3m12.4 12.4 1.1 1.1M6.4 17.6l-1.1 1.1m12.4-12.4 1.1-1.1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    </svg>
    <svg v-else viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.2 14.2A8.2 8.2 0 0 1 9.8 3.8 8.5 8.5 0 1 0 20.2 14.2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </button>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { useI18n } from "vue-i18n";

const { t } = useI18n();
const dark = ref(false);
let observer;

function sync() {
  dark.value = document.documentElement.getAttribute("data-theme") === "dark";
}

async function onClick(event) {
  const { toggleTheme } = await import("../lib/themeToggle.js");
  await toggleTheme(event);
  sync();
}

onMounted(() => {
  sync();
  observer = new MutationObserver(sync);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
});

onUnmounted(() => observer?.disconnect());
</script>

<style scoped>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.theme-toggle svg {
  width: 20px;
  height: 20px;
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 3px;
}
</style>
