<template>
  <span class="status" :class="published ? 'is-on' : 'is-off'">
    {{ inbox ? (published ? "Traité" : "Nouveau") : published ? "Publié" : "Brouillon" }}
  </span>
</template>

<script setup>
defineProps({
  published: { type: Boolean, default: false },
  inbox: { type: Boolean, default: false },
});
</script>
