<template>
  <div class="empty-state">
    <p>{{ title }}</p>
    <button v-if="action" type="button" class="admin-btn" @click="$emit('action')">{{ action }}</button>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  action: { type: String, default: "" },
});

defineEmits(["action"]);
</script>
