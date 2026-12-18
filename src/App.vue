<template>
  <div class="page" :class="isPublic ? 'is-public' : 'is-admin'">
    <a class="skip-link" href="#contenu">{{ t("a11y.skip") }}</a>
    <p
      v-if="isPublic && demoSlot"
      class="demo-banner"
      :class="{ 'is-empty': !showDemoBanner }"
      role="status"
      :aria-hidden="showDemoBanner ? undefined : 'true'"
    >
      <span v-if="showDemoBanner" class="demo-banner-text">{{ t("site.demoBanner") }}</span>
    </p>
    <PublicHeader v-if="isPublic" />
    <main id="contenu" :class="isPublic ? 'public-main' : 'admin-root'">
      <RouterView v-slot="{ Component, route: current }">
        <Transition name="page-fade" mode="out-in" @before-enter="syncChrome">
          <component :is="Component" :key="current.path" />
        </Transition>
      </RouterView>
    </main>
    <PublicFooter v-if="isPublic" />
    <MobileTabBar v-if="isPublic" :whatsapp="settingsStore.row?.whatsapp || ''" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { RouterView, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import PublicHeader from "./components/PublicHeader.vue";
import PublicFooter from "./components/PublicFooter.vue";
import MobileTabBar from "./components/MobileTabBar.vue";
import { useSmoothScroll } from "./composables/useSmoothScroll";
import { bootstrap } from "./lib/bootstrap";
import { loadPublicContent, useDemoFlagStore, useSettingsStore } from "./stores";

const { t } = useI18n();
const route = useRoute();
const settingsStore = useSettingsStore();
const isPublic = computed(() => !route.path.startsWith("/admin") && route.name !== "login" && route.name !== "reset");
const demoFlag = useDemoFlagStore();

/**
 * Place du bandeau démo décidée avant le premier rendu : valeur chargée, sinon instantané
 * de build (absent ou faux → aucune place). Elle ne change plus jusqu'au prochain changement de page.
 */
const demoSlot = ref(demoFlag.status === "ready" ? demoFlag.active : bootstrap.demo);
const showDemoBanner = computed(() => demoSlot.value && demoFlag.active);

function syncChrome() {
  if (demoFlag.status === "ready") demoSlot.value = demoFlag.active;
}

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

.page {
  --demo-banner-h: 44px;
}

/* Hauteur fixe : le texte (1 ou 2 lignes) ne change jamais la place réservée. */
.demo-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  height: var(--demo-banner-h);
  margin: 0;
  padding: 0 16px;
  overflow: hidden;
  background: color-mix(in srgb, var(--accent) 12%, var(--paper));
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.3;
  letter-spacing: 0.04em;
  text-align: center;
  border-bottom: 1px solid var(--line);
  box-sizing: border-box;
}

.demo-banner-text {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.demo-banner.is-empty {
  border-bottom-color: transparent;
  background: transparent;
  pointer-events: none;
}

@media (max-width: 520px) {
  .demo-banner {
    font-size: 11px;
    letter-spacing: 0.02em;
  }
}

/* Petits écrans : une ligne compacte, l'en-tête et la pastille d'ouverture restent au premier écran. */
@media (max-width: 360px) {
  .page {
    --demo-banner-h: 36px;
  }

  .demo-banner {
    padding: 0 12px;
    font-size: 10.5px;
    letter-spacing: 0.01em;
  }

  .demo-banner-text {
    display: block;
    min-width: 0;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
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
