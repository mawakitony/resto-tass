<template>
  <div class="menu-empty" :class="`is-${kind}`">
    <h2 class="menu-empty-title">{{ title }}</h2>
    <p class="menu-empty-text">{{ text }}</p>
    <p v-if="dev && kind === 'none'" class="menu-empty-text dev-placeholder">{{ t("menu.empty.noneDev") }}</p>
    <div v-if="kind === 'filtered' || waHref" class="public-actions">
      <Button v-if="kind === 'filtered'" variant="ghost" @click="emit('reset')">{{ t("menu.empty.reset") }}</Button>
      <Button v-else :href="waHref" external arrow>{{ t("menu.empty.whatsapp") }}</Button>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import { whatsappUrl } from "../../lib/whatsapp.js";

const props = defineProps({
  kind: { type: String, default: "none" },
  pole: { type: String, default: "" },
  whatsapp: { type: String, default: "" },
});
const emit = defineEmits(["reset"]);
const { t } = useI18n();
const dev = import.meta.env.DEV;

const title = computed(() => {
  if (props.kind === "filtered") return t("menu.empty.filteredTitle");
  if (props.kind === "pole") return t("menu.empty.poleTitle");
  return t("menu.empty.noneTitle");
});

const text = computed(() => {
  if (props.kind === "filtered") return t("menu.empty.filteredText");
  if (props.kind === "pole") return t("menu.empty.poleText", { pole: props.pole });
  return t("menu.empty.noneText");
});

const waHref = computed(() => (props.kind === "filtered" ? "" : whatsappUrl(props.whatsapp)));
</script>

<style scoped>
.menu-empty {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: clamp(28px, 5vw, 48px) clamp(22px, 4vw, 40px);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-card);
}

.menu-empty-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 1.25rem + 1vw, 2rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.menu-empty-text {
  max-width: 52ch;
  margin: 0;
  color: var(--ink-soft);
  font-size: var(--text-body);
  line-height: 1.5;
}

.menu-empty .public-actions {
  margin-top: 8px;
}
</style>
