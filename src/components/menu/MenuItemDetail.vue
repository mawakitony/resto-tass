<template>
  <dialog
    ref="dialog"
    class="dish-detail"
    :aria-labelledby="current ? 'dish-detail-title' : undefined"
    data-lenis-prevent
    @cancel.prevent="close"
    @close="onNativeClose"
    @click="onBackdrop"
    @keydown="onKey"
  >
    <div v-if="current" class="detail-inner">
      <button ref="closeBtn" type="button" class="detail-close" :aria-label="t('site.close')" @click="close">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </button>
      <div v-if="current.image.src" class="detail-media" :class="{ 'is-out': current.out }">
        <img
          :src="current.image.src"
          :srcset="current.image.srcset || undefined"
          sizes="(min-width: 640px) 560px, 100vw"
          :width="current.image.width || 1600"
          :height="current.image.height || 1000"
          :alt="current.image.alt"
          decoding="async"
        />
      </div>
      <div class="detail-body" :class="{ 'no-media': !current.image.src }">
        <p class="detail-meta">{{ [current.pole, current.category].filter(Boolean).join(" · ") }}</p>
        <h2 id="dish-detail-title" class="detail-title">{{ current.name }}</h2>
        <ul v-if="current.tags.length" class="detail-tags">
          <li v-for="tag in current.tags" :key="tag.value" class="detail-tag" :class="`is-${tag.value}`">{{ tag.label }}</li>
        </ul>
        <p v-if="current.description" class="detail-desc">{{ current.description }}</p>
        <p class="detail-price" :class="{ 'is-out': current.out }">{{ current.price }}</p>
        <div v-if="current.out" class="detail-out">
          <p class="detail-out-label">{{ t("menu.unavailable") }}</p>
          <p class="detail-note">{{ t("menu.detail.unavailableNote") }}</p>
        </div>
        <div v-else-if="orderHref" class="detail-actions">
          <Button :href="orderHref" external arrow>{{ t("menu.detail.order") }}</Button>
          <p class="detail-note">{{ t("menu.detail.orderNote") }}</p>
        </div>
      </div>
    </div>
  </dialog>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import { getLenis } from "../../composables/useSmoothScroll";
import { whatsappUrl } from "../../lib/whatsapp.js";

const props = defineProps({
  item: { type: Object, default: null },
  whatsapp: { type: String, default: "" },
});
const emit = defineEmits(["close"]);
const { t } = useI18n();
const dialog = ref(null);
const closeBtn = ref(null);
/* Garde le contenu affiché pendant la fermeture. */
const current = ref(null);
let opener = null;
let lockedBody = false;

const orderHref = computed(() => {
  if (!current.value || !props.whatsapp) return "";
  const message = current.value.hasPrice
    ? t("menu.whatsappMessage", { name: current.value.name, price: current.value.price })
    : t("menu.whatsappMessageNoPrice", { name: current.value.name });
  return whatsappUrl(props.whatsapp, message);
});

function lockScroll(on) {
  const lenis = getLenis();
  if (on) lenis?.stop();
  else lenis?.start();
  /* Mobile (pas de Lenis) : le fond ne défile pas sous la fiche. */
  if (on && window.matchMedia("(pointer: coarse)").matches) {
    document.body.style.overflow = "hidden";
    lockedBody = true;
  } else if (!on && lockedBody) {
    document.body.style.overflow = "";
    lockedBody = false;
  }
}

function close() {
  dialog.value?.close();
}

function onNativeClose() {
  lockScroll(false);
  emit("close");
  opener?.focus?.({ preventScroll: true });
  opener = null;
}

function onBackdrop(event) {
  if (event.target === dialog.value) close();
}

function onKey(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    close();
    return;
  }
  if (event.key !== "Tab") return;
  const nodes = [...dialog.value.querySelectorAll("a[href], button:not([disabled])")];
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

watch(
  () => props.item,
  async (item) => {
    if (item) current.value = item;
    await nextTick();
    if (!dialog.value) return;
    if (item && !dialog.value.open) {
      opener = document.activeElement;
      dialog.value.showModal();
      dialog.value.scrollTop = 0;
      lockScroll(true);
      closeBtn.value?.focus();
    } else if (!item && dialog.value.open) {
      dialog.value.close();
    }
  }
);

onBeforeUnmount(() => {
  if (dialog.value?.open) lockScroll(false);
});
</script>

<style scoped>
.dish-detail {
  width: 100%;
  max-width: 100%;
  max-height: calc(100dvh - 40px);
  margin: auto 0 0;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 0;
  border-radius: var(--radius-card) var(--radius-card) 0 0;
  background: var(--paper);
  color: var(--ink);
  box-shadow: var(--shadow);
}

.dish-detail[open] {
  animation: detail-in 0.35s var(--ease);
}

.dish-detail::backdrop {
  background: var(--overlay);
}

.detail-inner {
  position: relative;
}

.detail-close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: color-mix(in srgb, var(--paper) 88%, transparent);
  color: var(--ink);
  cursor: pointer;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.detail-close:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}

/* Hauteur plafonnée : le prix et le bouton WhatsApp restent visibles sans défiler. */
.detail-media {
  aspect-ratio: 3 / 2;
  max-height: 40dvh;
  overflow: hidden;
  background: var(--surface-2);
}

.detail-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-media.is-out img {
  opacity: 0.6;
  filter: grayscale(1);
}

.detail-body {
  display: grid;
  gap: 12px;
  padding: 22px 22px calc(24px + env(safe-area-inset-bottom, 0px));
}

.detail-body.no-media {
  padding-top: 28px;
  padding-right: 72px;
}

.detail-meta {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.detail-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 1.4rem + 1.6vw, 2.5rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.05;
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.detail-tag {
  padding: 4px 10px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.detail-tag.is-nouveau,
.detail-tag.is-best-seller {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
  color: var(--accent-text);
}

.detail-desc {
  margin: 0;
  color: var(--ink-soft);
  font-size: var(--text-body);
  line-height: 1.5;
  white-space: pre-line;
}

.detail-price {
  margin: 4px 0 0;
  color: var(--accent-text);
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.detail-price.is-out {
  opacity: 0.55;
}

.detail-out {
  display: grid;
  gap: 4px;
}

.detail-out-label {
  margin: 0;
  color: var(--danger);
  font-weight: 600;
}

.detail-actions {
  display: grid;
  justify-items: start;
  gap: 10px;
  margin-top: 4px;
}

.detail-note {
  margin: 0;
  color: var(--ink-soft);
  font-size: 0.95rem;
  line-height: 1.4;
}

@keyframes detail-in {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
}

@media (min-width: 640px) {
  .dish-detail {
    width: min(560px, calc(100% - 48px));
    max-height: calc(100dvh - 64px);
    margin: auto;
    border-radius: var(--radius-card);
  }

  .detail-body {
    padding: 28px 32px 32px;
  }
}

@media (max-width: 639px) {
  .detail-actions :deep(.ui-btn) {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dish-detail[open] {
    animation: none;
  }
}
</style>
