<template>
  <header class="admin-page-head">
    <h1>{{ title }}</h1>
    <button v-if="action" type="button" class="admin-btn" @click="$emit('action')">{{ action }}</button>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  action: { type: String, default: "" },
});

defineEmits(["action"]);
</script>
