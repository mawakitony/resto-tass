<template>
  <div class="page" :class="isPublic ? 'is-public' : 'is-admin'">
    <a class="skip-link" href="#contenu">{{ t("a11y.skip") }}</a>
    <p
      v-if="isPublic && (showDemoBanner || demoFlag.status === 'loading' || demoFlag.status === 'idle')"
      class="demo-banner"
      :class="{ 'is-pending': !showDemoBanner }"
      role="status"
      :aria-hidden="showDemoBanner ? undefined : 'true'"
    >
      <template v-if="showDemoBanner">{{ t("site.demoBanner") }}</template>
    </p>
    <PublicHeader v-if="isPublic" />
    <main id="contenu" :class="isPublic ? 'public-main' : 'admin-root'">
      <RouterView v-slot="{ Component, route: current }">
        <Transition name="page-fade" mode="out-in">
          <component :is="Component" :key="current.path" />
        </Transition>
      </RouterView>
    </main>
    <PublicFooter v-if="isPublic" />
    <MobileTabBar v-if="isPublic" :whatsapp="settingsStore.row?.whatsapp || ''" />
  </div>
</template>

<script setup>
import { computed, onMounted, watch } from "vue";
import { RouterView, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import PublicHeader from "./components/PublicHeader.vue";
import PublicFooter from "./components/PublicFooter.vue";
import MobileTabBar from "./components/MobileTabBar.vue";
import { useSmoothScroll } from "./composables/useSmoothScroll";
import { loadPublicContent, useDemoFlagStore, useSettingsStore } from "./stores";

const { t } = useI18n();
const route = useRoute();
const settingsStore = useSettingsStore();
const isPublic = computed(() => !["admin", "login", "reset"].includes(route.name));
const demoFlag = useDemoFlagStore();
const showDemoBanner = computed(() => demoFlag.active);
useSmoothScroll(isPublic);

watch(
  isPublic,
  (pub) => {
    if (pub) loadPublicContent();
  },
  { immediate: true }
);

onMounted(() => {
  if (typeof document !== undefined) {
    /* no-op: lang set by i18n / head later */
  }
});
</script>

<style scoped>
.admin-root {
  padding: 0;
}

.demo-banner {
  margin: 0;
  min-height: 44px;
  padding: 10px 16px;
  background: color-mix(in srgb, var(--accent) 12%, var(--paper));
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.04em;
  text-align: center;
  border-bottom: 1px solid var(--line);
  box-sizing: border-box;
}

.demo-banner.is-pending {
  color: transparent;
  border-bottom-color: transparent;
  background: transparent;
  pointer-events: none;
  user-select: none;
}

.skip-link {
  position: fixed;
  left: 16px;
  top: 12px;
  z-index: 200;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--accent);
  color: var(--accent-contrast);
  font-weight: 600;
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: none;
}

.page-fade-enter-active {
  transition: opacity 250ms var(--ease), transform 250ms var(--ease);
}

.page-fade-leave-active {
  transition: opacity 180ms var(--ease), transform 180ms var(--ease);
}

.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
  .page-fade-enter-active,
  .page-fade-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
