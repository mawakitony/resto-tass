<template>
  <div class="skeleton" aria-hidden="true">
    <span v-for="index in rows" :key="index"></span>
  </div>
</template>

<script setup>
defineProps({
  rows: { type: Number, default: 4 },
});
</script>
