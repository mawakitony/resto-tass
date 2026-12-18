<template>
  <aside class="admin-side" :class="{ 'is-open': open }">
    <p class="admin-brand">Administration</p>
    <div v-for="group in groups" :key="group.label" class="admin-group">
      <p>{{ group.label }}</p>
      <button
        v-for="item in group.items"
        :key="item.id"
        type="button"
        :aria-current="current === item.id ? 'page' : undefined"
        @click="$emit('navigate', item.id)"
      >
        {{ item.label }}
        <span v-if="badge(item.id)" class="admin-count">
          {{ badge(item.id) }}<span class="sr-only"> {{ item.id === "testimonials" ? "à valider" : "nouvelles" }}</span>
        </span>
      </button>
    </div>
    <div class="admin-side-foot">
      <ThemeToggle />
      <a :href="home" target="_blank" rel="noopener noreferrer">Voir le site</a>
      <button type="button" @click="$emit('logout')">Déconnexion</button>
    </div>
  </aside>
</template>

<script setup>
import { computed } from "vue";
import ThemeToggle from "../ThemeToggle.vue";

const props = defineProps({
  current: { type: String, default: "dashboard" },
  open: { type: Boolean, default: false },
  newReservations: { type: Number, default: 0 },
  newMessages: { type: Number, default: 0 },
  pendingReviews: { type: Number, default: 0 },
  showVisitors: { type: Boolean, default: false },
});

function badge(id) {
  if (id === "reservations") return props.newReservations;
  if (id === "contact_messages") return props.newMessages;
  if (id === "testimonials") return props.pendingReviews;
  return 0;
}

defineEmits(["navigate", "logout"]);

const groups = computed(() => [
  {
    label: "Général",
    items: [
      { id: "dashboard", label: "Tableau de bord" },
      { id: "reservations", label: "Réservations" },
      { id: "contact_messages", label: "Messages" },
      ...(props.showVisitors ? [{ id: "visitors", label: "Visiteurs" }] : []),
      { id: "settings", label: "Établissement" },
      { id: "hours", label: "Horaires" },
    ],
  },
  {
    label: "Contenu",
    items: [
      { id: "poles", label: "Pôles" },
      { id: "menu", label: "Carte" },
      { id: "events", label: "Événements" },
      { id: "promotions", label: "Promotions" },
      { id: "gallery", label: "Galerie" },
      { id: "packages", label: "Formules de l'espace de fêtes" },
      { id: "testimonials", label: "Avis" },
    ],
  },
]);

// Chemin absolu : un BASE_URL relatif se résoudrait sous /admin/...
const home = "/";
</script>
