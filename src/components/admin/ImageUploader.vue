<template>
  <div
    class="uploader"
    :class="{ 'is-over': over }"
    @dragover.prevent="over = true"
    @dragleave="over = false"
    @drop.prevent="onDrop"
  >
    <span>{{ label }}</span>
    <img v-if="src" :src="src" alt="" />
    <p v-if="hint" class="field-meta">{{ hint }}</p>
    <p v-if="warning" class="warn">{{ warning }}</p>
    <progress v-if="busy" :value="progress" max="100">{{ progress }} %</progress>
    <button type="button" class="admin-btn ghost" @click="input?.click()">Choisir un fichier</button>
    <input ref="input" type="file" :accept="accept" hidden @change="onChange" />
  </div>
</template>

<script setup>
import { ref } from "vue";
import { MAX_UPLOAD_BYTES } from "../../lib/mediaRules";

defineProps({
  label: { type: String, default: "Image" },
  src: { type: String, default: "" },
  accept: { type: String, default: "image/jpeg,image/png,image/webp,image/avif" },
  busy: { type: Boolean, default: false },
  progress: { type: Number, default: 0 },
  hint: { type: String, default: "" },
  warning: { type: String, default: "" },
});

const emit = defineEmits(["select", "reject"]);
const input = ref(null);
const over = ref(false);

function take(file) {
  if (!file) return;
  if (file.size > MAX_UPLOAD_BYTES && !file.type.startsWith("image/")) {
    emit("reject", "Ce fichier dépasse 10 Mo : il ne peut pas être envoyé.");
    return;
  }
  emit("select", file);
}

function onDrop(event) {
  over.value = false;
  take(event.dataTransfer?.files?.[0]);
}

function onChange(event) {
  take(event.target.files?.[0]);
  event.target.value = "";
}
</script>
