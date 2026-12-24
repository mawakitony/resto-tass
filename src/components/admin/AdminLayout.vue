<template>
  <div class="admin-app">
    <div class="admin-shell">
      <button v-if="!open" class="admin-menu" type="button" @click="$emit('update:open', true)">Menu</button>
      <button v-if="open" class="admin-scrim" type="button" aria-label="Fermer le menu" @click="$emit('update:open', false)"></button>
      <Sidebar
        :open="open"
        :current="current"
        :new-reservations="newReservations"
        :new-messages="newMessages"
        :pending-reviews="pendingReviews"
        :show-visitors="showVisitors"
        @navigate="onNavigate"
        @logout="$emit('logout')"
      />
      <div class="admin-main">
        <slot />
      </div>
    </div>
    <Toast />
  </div>
</template>

<script setup>
import "./admin.css";
import Sidebar from "./Sidebar.vue";
import Toast from "./Toast.vue";

defineProps({
  current: { type: String, default: "dashboard" },
  open: { type: Boolean, default: false },
  newReservations: { type: Number, default: 0 },
  newMessages: { type: Number, default: 0 },
  pendingReviews: { type: Number, default: 0 },
  showVisitors: { type: Boolean, default: false },
});

const emit = defineEmits(["update:open", "navigate", "logout"]);

function onNavigate(id) {
  emit("navigate", id);
  emit("update:open", false);
}
</script>
