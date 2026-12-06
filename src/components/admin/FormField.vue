<template>
  <label class="field">
    <span>{{ label }}</span>
    <slot />
    <small v-if="hint" class="field-meta">{{ hint }}</small>
    <small v-if="error" class="field-error">{{ error }}</small>
    <small v-if="max" class="field-meta">{{ count }} / {{ max }}</small>
  </label>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  hint: { type: String, default: "" },
  error: { type: String, default: "" },
  count: { type: Number, default: 0 },
  max: { type: Number, default: 0 },
});
</script>
