<template>
  <header class="site-header" :class="{ 'is-scrolled': scrolled }">
    <div class="site-header-bar">
      <RouterLink to="/" class="site-logo" :aria-label="site.name">
        <picture class="site-mark is-light">
          <source type="image/webp" srcset="/mark-bar-resto.webp 1x, /mark-bar-resto@2x.webp 2x" />
          <img
            src="/mark-bar-resto.png"
            srcset="/mark-bar-resto.png 1x, /mark-bar-resto@2x.png 2x"
            width="40"
            height="40"
            :alt="site.name"
            decoding="async"
          />
        </picture>
        <picture class="site-mark is-dark">
          <source type="image/webp" srcset="/mark-bar-resto-dark.webp 1x, /mark-bar-resto-dark@2x.webp 2x" />
          <img
            src="/mark-bar-resto-dark.png"
            srcset="/mark-bar-resto-dark.png 1x, /mark-bar-resto-dark@2x.png 2x"
            width="40"
            height="40"
            alt=""
            decoding="async"
            aria-hidden="true"
          />
        </picture>
        <span class="site-logo-name">{{ site.name }}</span>
      </RouterLink>
      <nav class="site-nav" :aria-label="t('site.navLabel')">
        <NavAnchor to="/carte">{{ t("site.navMenu") }}</NavAnchor>
        <NavAnchor to="/evenements">{{ t("site.navEvents") }}</NavAnchor>
        <NavAnchor to="/espace-de-fetes">{{ t("site.navVenue") }}</NavAnchor>
        <NavAnchor to="/galerie">{{ t("site.navGallery") }}</NavAnchor>
        <NavAnchor to="/contact">{{ t("site.navContact") }}</NavAnchor>
      </nav>
      <div class="site-tools">
        <RouterLink
          to="/#infos"
          class="open-pill"
          :class="pillClass"
          :aria-label="openLabel || undefined"
          :title="openLabel || undefined"
        >
          <span class="open-dot" aria-hidden="true"></span>
          <span class="open-text" aria-hidden="true">
            <span v-for="sample in pillSamples" :key="sample.key" class="open-sizer" :class="{ 'is-bold': sample.bold }">{{ sample.main }}<span v-if="sample.detail" class="open-detail"> · {{ sample.detail }}</span></span>
            <span v-if="openParts" class="open-label">{{ openParts.main }}<span v-if="openParts.detail" class="open-detail"> · {{ openParts.detail }}</span></span>
          </span>
        </RouterLink>
        <ThemeToggle class="theme-desktop" />
        <Button to="/reserver" arrow>{{ t("site.book") }}</Button>
        <button
          class="site-menu"
          type="button"
          :aria-expanded="open"
          aria-controls="site-mobile-nav"
          @click="open = !open"
        >
          {{ open ? t("site.close") : t("site.menu") }}
        </button>
      </div>
    </div>
    <Transition name="site-menu">
      <nav v-if="open" id="site-mobile-nav" class="site-mobile" :aria-label="t('site.navLabel')">
        <div class="site-mobile-tools">
          <ThemeToggle />
        </div>
        <NavAnchor to="/carte" @navigate="closeMenu">{{ t("site.navMenu") }}</NavAnchor>
        <NavAnchor to="/evenements" @navigate="closeMenu">{{ t("site.navEvents") }}</NavAnchor>
        <NavAnchor to="/espace-de-fetes" @navigate="closeMenu">{{ t("site.navVenue") }}</NavAnchor>
        <NavAnchor to="/galerie" @navigate="closeMenu">{{ t("site.navGallery") }}</NavAnchor>
        <NavAnchor to="/contact" @navigate="closeMenu">{{ t("site.navContact") }}</NavAnchor>
        <Button to="/reserver" arrow @click="closeMenu">{{ t("site.book") }}</Button>
      </nav>
    </Transition>
  </header>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import Button from "./ui/Button.vue";
import NavAnchor from "./NavAnchor.vue";
import ThemeToggle from "./ThemeToggle.vue";
import { mobileMenuOpen } from "../composables/mobileChrome";
import { useNow } from "../composables/useNow";
import { site } from "../config/site.js";
import { DAY_KEYS, formatOpenLabel, openLabelParts, openStatus, parseHours } from "../lib/hours.js";
import { isSettled, useSettingsStore } from "../stores";

const { t } = useI18n();
const route = useRoute();
const open = ref(false);
const scrolled = ref(false);
const settingsStore = useSettingsStore();
const now = useNow();
const hours = computed(() => parseHours(settingsStore.row?.opening_hours));
const openStatusValue = computed(() => openStatus(hours.value, now.value));
const openParts = computed(() => openLabelParts(openStatusValue.value, t));
const openLabel = computed(() => formatOpenLabel(openStatusValue.value, t));
const pillClass = computed(() => {
  if (!isSettled(settingsStore) || !openParts.value) return "is-pending";
  return openStatusValue.value.open ? "is-open" : "is-closed";
});

/**
 * Tous les libellés possibles, empilés invisibles dans la même cellule de grille :
 * la pastille prend d'emblée la largeur du plus long et ne bouge plus quand le texte change.
 */
const pillSamples = computed(() => {
  const time = "00\u00a0h\u00a000";
  const closed = t("hours.closed");
  return [
    { key: "open", main: t("hours.open"), detail: "", bold: true },
    { key: "today", main: closed, detail: t("hours.opensToday", { time }) },
    { key: "tomorrow", main: closed, detail: t("hours.opensTomorrow", { time }) },
    ...DAY_KEYS.map((day) => ({ key: day, main: closed, detail: t("hours.opensOn", { day: t(`hours.daysInline.${day}`), time }) })),
  ];
});

function closeMenu() {
  open.value = false;
}

function onScroll() {
  scrolled.value = window.scrollY > 8;
}

function onKey(event) {
  if (event.key === "Escape") closeMenu();
}

watch(() => route.fullPath, closeMenu);
watch(
  open,
  (value) => {
    mobileMenuOpen.value = value;
  },
  { immediate: true }
);

onMounted(() => {
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("keydown", onKey);
});

onUnmounted(() => {
  mobileMenuOpen.value = false;
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("keydown", onKey);
});
</script>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: transparent;
  transition: background-color 0.4s var(--ease), backdrop-filter 0.4s var(--ease);
}

.site-header.is-scrolled {
  background: color-mix(in srgb, var(--paper) 88%, transparent);
  backdrop-filter: blur(16px);
}

.site-header-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px;
  width: min(1180px, calc(100% - 32px));
  height: 76px;
  margin: 0 auto;
}

.site-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  justify-self: start;
  min-height: 44px;
  color: var(--ink);
  text-decoration: none;
}

.site-mark {
  display: grid;
  flex: none;
  width: 40px;
  height: 40px;
  place-items: center;
}

.site-mark img {
  width: 40px;
  height: 40px;
  object-fit: contain;
}

.site-mark.is-dark {
  display: none;
}

:global(html[data-theme="dark"]) .site-mark.is-light {
  display: none;
}

:global(html[data-theme="dark"]) .site-mark.is-dark {
  display: grid;
}

.site-logo-name {
  font-family: var(--font-display);
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1;
}

.site-nav {
  display: flex;
  gap: 4px;
  padding: 6px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--paper) 72%, transparent);
}

.site-nav :deep(a),
.site-mobile :deep(a) {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 16px;
  border-radius: var(--radius-pill);
  color: var(--ink);
}

.site-tools {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
}

.open-pill {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--paper) 72%, transparent);
  color: var(--ink-soft);
  font-size: 0.92rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Réservée mais invisible tant que les horaires ne sont pas connus (ou absents). */
.open-pill.is-pending {
  visibility: hidden;
}

.open-pill.is-open {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
  color: var(--accent-text);
}

.open-text {
  display: inline-grid;
}

.open-text > * {
  grid-area: 1 / 1;
}

.open-sizer {
  visibility: hidden;
  font-weight: 400;
}

.open-sizer.is-bold,
.open-pill.is-open .open-label {
  font-weight: 600;
}

.open-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ink-soft);
}

.open-pill.is-open .open-dot {
  background: var(--accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 18%, transparent);
}

.open-pill:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

.open-detail {
  display: none;
}

/* Le détail réserve la largeur du libellé le plus long : il ne tient qu'entre 640 et 1100 px
   (au-delà, la barre de 1180 px partage la place avec la navigation). */
@media (min-width: 640px) and (max-width: 1100px) {
  .open-detail {
    display: inline;
  }
}

.site-menu {
  display: none;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  cursor: pointer;
}

.site-mobile {
  display: none;
}

.site-mobile-tools {
  display: flex;
  justify-content: flex-end;
  padding: 4px 0 8px;
}

.site-menu-enter-active,
.site-menu-leave-active {
  transition: opacity 250ms var(--ease), transform 250ms var(--ease);
}

.site-menu-enter-from,
.site-menu-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (max-width: 1100px) {
  .site-header-bar {
    grid-template-columns: 1fr auto;
  }

  .site-nav,
  .site-tools :deep(.ui-btn),
  .theme-desktop {
    display: none;
  }

  .site-menu {
    display: inline-flex;
    align-items: center;
  }

  .site-mobile {
    display: grid;
    gap: 8px;
    padding: 8px 16px 20px;
  }
}

@media (max-width: 767px) {
  .site-header-bar {
    width: min(1180px, calc(100% - 40px));
  }
}
</style>
