<template>
  <aside v-if="!dismissed" class="announce" :aria-label="t('home.announcement.label')">
    <span class="announce-dot" aria-hidden="true"></span>
    <p class="announce-text">
      <strong v-if="announcement.title">{{ announcement.title }}</strong>
      <span v-if="announcement.text">{{ announcement.text }}</span>
    </p>
    <RouterLink v-if="internal" class="announce-link" :to="announcement.link">{{ t("home.announcement.more") }}</RouterLink>
    <a v-else-if="announcement.link" class="announce-link" :href="announcement.link" target="_blank" rel="noopener noreferrer">
      {{ t("home.announcement.more") }}
    </a>
    <button type="button" class="announce-close" :aria-label="t('home.announcement.dismiss')" @click="dismiss">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
    </button>
  </aside>
</template>

<script setup>
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";

const props = defineProps({
  announcement: { type: Object, required: true },
});

const { t } = useI18n();
const storageKey = `announce:${props.announcement.id}`;
const dismissed = ref(readDismissed());
const internal = computed(() => typeof props.announcement.link === "string" && props.announcement.link.startsWith("/"));

function readDismissed() {
  try {
    return sessionStorage.getItem(storageKey) === "1";
  } catch {
    return false;
  }
}

function dismiss() {
  dismissed.value = true;
  try {
    sessionStorage.setItem(storageKey, "1");
  } catch {
    /* navigation privée */
  }
}
</script>

<style scoped>
.announce {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 14px;
  min-height: 52px;
  padding: 8px 8px 8px 18px;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--line));
  border-radius: 20px;
  background: color-mix(in srgb, var(--accent) 9%, var(--paper));
  color: var(--ink);
}

.announce-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
}

.announce-text {
  display: flex;
  flex: 1 1 200px;
  flex-wrap: wrap;
  gap: 2px 8px;
  min-width: 0;
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.4;
}

.announce-text strong {
  font-weight: 600;
}

.announce-text span {
  color: var(--ink-soft);
}

.announce-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 6px;
  color: var(--accent-text);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.announce-close {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-left: auto;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-soft);
  cursor: pointer;
}

.announce-close svg {
  width: 18px;
  height: 18px;
}

.announce-close:focus-visible,
.announce-link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
</style>
