<template>
  <div class="savebar">
    <button type="button" class="admin-btn ghost" @click="$emit('cancel')">Annuler</button>
    <button type="submit" class="admin-btn" :disabled="saving">{{ saving ? "Enregistrement…" : "Enregistrer" }}</button>
  </div>
</template>

<script setup>
defineProps({
  saving: { type: Boolean, default: false },
});

defineEmits(["cancel"]);
</script>
