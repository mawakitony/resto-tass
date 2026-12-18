<template>
  <span class="status" :class="on ? 'is-on' : 'is-off'">
    {{ text }}
  </span>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  published: { type: Boolean, default: false },
  inbox: { type: Boolean, default: false },
  label: { type: String, default: "" },
  tone: { type: String, default: "" },
});

const on = computed(() => (props.tone ? props.tone === "on" : props.published));
const text = computed(() => {
  if (props.label) return props.label;
  if (props.inbox) return props.published ? "Traité" : "Nouveau";
  return props.published ? "Publié" : "Brouillon";
});
</script>
