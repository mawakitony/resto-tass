<template>
  <aside class="announce" :aria-label="t('home.announcement.label')">
    <span class="announce-dot" aria-hidden="true"></span>
    <p class="announce-text" :title="fullText">
      <strong v-if="announcement.title">{{ announcement.title }}</strong>
      {{ " " }}
      <span v-if="announcement.text">{{ announcement.text }}</span>
    </p>
    <RouterLink v-if="internal" class="announce-link" :to="announcement.link">
      <span class="announce-link-text">{{ t("home.announcement.more") }}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </RouterLink>
    <a v-else-if="announcement.link" class="announce-link" :href="announcement.link" target="_blank" rel="noopener noreferrer">
      <span class="announce-link-text">{{ t("home.announcement.more") }}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </a>
    <button type="button" class="announce-close" :aria-label="t('home.announcement.dismiss')" @click="emit('dismiss')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
    </button>
  </aside>
</template>

<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";

const props = defineProps({
  announcement: { type: Object, required: true },
});

const emit = defineEmits(["dismiss"]);

const { t } = useI18n();
const internal = computed(() => typeof props.announcement.link === "string" && props.announcement.link.startsWith("/"));
const fullText = computed(() => [props.announcement.title, props.announcement.text].filter(Boolean).join(" — "));
</script>

<style scoped>
/* Hauteur imposée par l'emplacement réservé (--announce-h) : le texte est tronqué, jamais agrandi. */
.announce {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 100%;
  padding: 4px 4px 4px 18px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--line));
  border-radius: 20px;
  background: color-mix(in srgb, var(--accent) 9%, var(--paper));
  color: var(--ink);
  box-sizing: border-box;
}

.announce-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
}

.announce-text {
  display: -webkit-box;
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 0.95rem;
  line-height: 1.3;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: var(--announce-lines, 2);
  line-clamp: var(--announce-lines, 2);
}

.announce-text strong {
  font-weight: 600;
}

.announce-text span {
  color: var(--ink-soft);
}

.announce-link {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  min-width: 44px;
  min-height: 44px;
  padding: 0 6px;
  justify-content: center;
  color: var(--accent-text);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.announce-link svg {
  width: 16px;
  height: 16px;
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

@media (max-width: 639px) {
  .announce {
    gap: 8px;
    padding-left: 14px;
  }

  .announce-text {
    font-size: 0.875rem;
    line-height: 1.25;
  }

  .announce-link-text {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }
}
</style>
