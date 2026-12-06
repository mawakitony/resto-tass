<template>
  <nav v-if="shown" class="mobile-tabbar" :aria-label="t('site.mobileNav')">
    <RouterLink to="/carte" class="tab" :aria-current="onMenu ? 'page' : undefined">
      <span class="icon-wrap" :class="{ active: onMenu }" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M6 3.5h9.5L19 7v13.5H6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
          <path d="M9 10h7M9 13.5h7M9 17h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </span>
      <span>{{ t("site.tabMenu") }}</span>
    </RouterLink>

    <RouterLink to="/reserver" class="tab is-book" :aria-current="onBook ? 'page' : undefined">
      <span class="icon-wrap" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6" />
          <path d="M8 3.5v4M16 3.5v4M4 10h16M9.5 14.5l2 2 3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <span>{{ t("site.tabBook") }}</span>
    </RouterLink>

    <a
      v-if="whatsappHref"
      class="tab"
      :href="whatsappHref"
      target="_blank"
      rel="noopener noreferrer"
    >
      <span class="icon-wrap is-whatsapp" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path :d="WHATSAPP_PATH" fill="currentColor" /></svg>
      </span>
      <span>{{ t("site.tabWhatsapp") }}</span>
    </a>
    <RouterLink v-else to="/contact" class="tab">
      <span class="icon-wrap is-whatsapp" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path :d="WHATSAPP_PATH" fill="currentColor" /></svg>
      </span>
      <span>{{ t("site.tabWhatsapp") }}</span>
    </RouterLink>
  </nav>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { mobileMenuOpen } from "../composables/mobileChrome";

const WHATSAPP_PATH =
  "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.865 9.865 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z";

const props = defineProps({
  whatsapp: { type: String, default: "" },
});

const { t } = useI18n();
const route = useRoute();
const keyboard = ref(false);
const onMenu = computed(() => route.path.startsWith("/carte"));
const onBook = computed(() => route.path.startsWith("/reserver"));
const whatsappHref = computed(() => {
  const digits = props.whatsapp.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
});
const shown = computed(() => !mobileMenuOpen.value && !keyboard.value);

function fieldFocused(target) {
  const tag = target?.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function onFocusIn(event) {
  keyboard.value = fieldFocused(event.target);
}

function onFocusOut() {
  requestAnimationFrame(() => {
    keyboard.value = fieldFocused(document.activeElement);
  });
}

onMounted(() => {
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
});

onUnmounted(() => {
  document.removeEventListener("focusin", onFocusIn);
  document.removeEventListener("focusout", onFocusOut);
});
</script>

<style scoped>
.mobile-tabbar {
  display: none;
}

@media (max-width: 767px) {
  .mobile-tabbar {
    position: fixed;
    z-index: 40;
    right: 0;
    bottom: 0;
    left: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: center;
    width: 100%;
    height: calc(72px + env(safe-area-inset-bottom, 0px));
    padding: 10px 8px calc(10px + env(safe-area-inset-bottom, 0px));
    border: 0;
    border-top: 1px solid color-mix(in srgb, var(--ink-section-text) 10%, transparent);
    border-radius: 28px 28px 0 0;
    background: color-mix(in srgb, var(--ink-section) 94%, transparent);
    color: var(--ink-section-text);
    backdrop-filter: blur(18px) saturate(1.15);
    -webkit-backdrop-filter: blur(18px) saturate(1.15);
    box-shadow: 0 -10px 32px color-mix(in srgb, var(--ink-section) 35%, transparent);
    animation: tabbar-in 250ms var(--ease);
  }
}

.tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 52px;
  color: color-mix(in srgb, var(--ink-section-text) 78%, transparent);
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
}

.icon-wrap {
  display: grid;
  place-items: center;
  width: 44px;
  height: 28px;
  border-radius: var(--radius-pill);
  color: inherit;
}

.icon-wrap svg {
  width: 22px;
  height: 22px;
}

.icon-wrap.active {
  background: color-mix(in srgb, var(--ink-section-text) 14%, transparent);
  color: var(--ink-section-text);
}

.tab.is-book {
  color: var(--ink-section-text);
}

.tab.is-book .icon-wrap {
  width: 64px;
  height: 36px;
  background: var(--accent);
  color: var(--accent-contrast);
  box-shadow: 0 6px 16px color-mix(in srgb, var(--accent) 40%, transparent);
}

.icon-wrap.is-whatsapp {
  color: var(--whatsapp);
}

.tab[aria-current="page"] {
  color: var(--ink-section-text);
}

.tab:focus-visible {
  outline: 2px solid var(--ink-section-text);
  outline-offset: 2px;
  border-radius: 12px;
}

@keyframes tabbar-in {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-tabbar {
    animation: none;
  }
}
</style>
