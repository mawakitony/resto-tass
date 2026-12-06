<template>
  <div class="toast-stack" aria-live="polite">
    <p v-for="item in toasts" :key="item.id" class="toast" role="status">{{ item.message }}</p>
  </div>
</template>

<script setup>
import { toasts } from "./toastState";
</script>
