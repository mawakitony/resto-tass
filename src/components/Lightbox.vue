<template>
  <dialog
    ref="dialog"
    class="light"
    :aria-label="current?.caption || current?.alt || t('lightbox.label')"
    @cancel.prevent="close"
    @close="onNativeClose"
    @keydown="onKey"
  >
    <button ref="closeBtn" type="button" class="icon is-close" @click="close">{{ t("site.close") }}</button>
    <figure v-if="current && open" class="light-figure">
      <video
        v-if="current.type === 'video'"
        :key="current.src"
        :src="current.src"
        :poster="current.poster || undefined"
        controls
        playsinline
        preload="none"
      ></video>
      <iframe
        v-else-if="current.type === 'embed'"
        :key="current.src"
        class="light-embed"
        :src="current.src"
        :title="current.caption || current.alt || t('lightbox.label')"
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>
      <img v-else :src="current.src" :alt="current.alt || ''" :width="current.width || undefined" :height="current.height || undefined" />
      <figcaption v-if="current.caption">{{ current.caption }}</figcaption>
    </figure>
    <div v-if="items.length > 1" class="light-nav">
      <button type="button" class="icon" :aria-label="t('lightbox.prev')" @click="move(-1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>
      <p aria-live="polite">{{ t("lightbox.status", { current: index + 1, total: items.length }) }}</p>
      <button type="button" class="icon" :aria-label="t('lightbox.next')" @click="move(1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>
    </div>
  </dialog>
</template>

<script setup>
import { computed, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  items: { type: Array, default: () => [] },
  index: { type: Number, default: 0 },
  open: { type: Boolean, default: false },
});
const emit = defineEmits(["close", "move"]);
const { t } = useI18n();
const dialog = ref(null);
const closeBtn = ref(null);
let opener = null;
const current = computed(() => props.items[props.index] || null);

function close() {
  dialog.value?.close();
}

function onNativeClose() {
  emit("close");
  opener?.focus?.();
  opener = null;
}

function move(direction) {
  emit("move", direction);
}

function onKey(event) {
  if (event.key === "ArrowRight" && props.items.length > 1) {
    event.preventDefault();
    move(1);
  } else if (event.key === "ArrowLeft" && props.items.length > 1) {
    event.preventDefault();
    move(-1);
  } else if (event.key === "Tab") {
    const nodes = [...dialog.value.querySelectorAll("button, video[controls], iframe")];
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
}

watch(
  () => props.open,
  async (value) => {
    await nextTick();
    if (!dialog.value) return;
    if (value && !dialog.value.open) {
      opener = document.activeElement;
      dialog.value.showModal();
      closeBtn.value?.focus();
    } else if (!value && dialog.value.open) {
      dialog.value.close();
    }
  },
  { immediate: true }
);
</script>

<style scoped>
.light {
  width: min(960px, calc(100% - 32px));
  max-width: none;
  max-height: calc(100dvh - 32px);
  padding: 64px 16px 16px;
  border: 0;
  border-radius: 24px;
  background: var(--ink-section);
  color: var(--ink-section-text);
  text-align: center;
}

.light::backdrop {
  background: var(--overlay);
}

.light-figure {
  display: grid;
  gap: 10px;
  margin: 0;
}

.light img,
.light video {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: calc(100dvh - 180px);
  margin-inline: auto;
  object-fit: contain;
}

.light-embed {
  display: block;
  width: min(100%, calc((100dvh - 180px) * 16 / 9));
  aspect-ratio: 16 / 9;
  margin-inline: auto;
  border: 0;
  border-radius: 12px;
  background: #000;
}

.light figcaption {
  color: color-mix(in srgb, var(--ink-section-text) 78%, transparent);
  font-size: 0.95rem;
}

.light-nav {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.light-nav p {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
}

.icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid color-mix(in srgb, var(--ink-section-text) 40%, transparent);
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--ink-section-text);
  cursor: pointer;
}

.icon.is-close {
  position: absolute;
  top: 12px;
  right: 12px;
}

.icon:focus-visible {
  outline: 2px solid var(--ink-section-text);
  outline-offset: 3px;
}

.icon svg {
  width: 22px;
  height: 22px;
}
</style>
