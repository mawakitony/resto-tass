<template>
  <dialog ref="dialog" class="confirm" aria-labelledby="confirm-title" @close="onClose">
    <h2 id="confirm-title">Supprimer « {{ name }} » ?</h2>
    <p>{{ detail }}</p>
    <div class="confirm-actions">
      <button ref="cancel" type="button" class="admin-btn ghost" @click="dialog?.close()">Annuler</button>
      <button type="button" class="admin-btn danger" @click="confirm">Supprimer</button>
    </div>
  </dialog>
</template>

<script setup>
import { nextTick, ref, watch } from "vue";

const props = defineProps({
  open: { type: Boolean, default: false },
  name: { type: String, default: "cet élément" },
  detail: { type: String, default: "Cette action retire aussi les fichiers associés." },
});

const emit = defineEmits(["confirm", "cancel"]);
const dialog = ref(null);
const cancel = ref(null);
let confirmed = false;

watch(
  () => props.open,
  (value) => {
    if (value) {
      dialog.value?.showModal();
      nextTick(() => cancel.value?.focus());
    } else if (dialog.value?.open) {
      dialog.value.close();
    }
  },
);

function confirm() {
  confirmed = true;
  emit("confirm");
}

function onClose() {
  if (confirmed) {
    confirmed = false;
    return;
  }
  emit("cancel");
}
</script>
