<template>
  <AdminLayout
    v-model:open="menuOpen"
    :current="section"
    :new-reservations="newReservations"
    :new-messages="newMessages"
    :pending-reviews="pendingReviews"
    @navigate="go"
    @logout="logout"
  >
    <RouterView />
  </AdminLayout>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { RouterView, useRoute, useRouter } from "vue-router";
import { useHead } from "@unhead/vue";
import AdminLayout from "../../components/admin/AdminLayout.vue";
import { useAuthStore } from "../../stores/auth";
import { countWhere } from "../../lib/adminApi";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const menuOpen = ref(false);
const newReservations = ref(0);
const newMessages = ref(0);
const pendingReviews = ref(0);

useHead({
  title: "Administration",
  meta: [{ name: "robots", content: "noindex, nofollow" }],
});

const PATHS = {
  dashboard: "/admin",
  reservations: "/admin/reservations",
  contact_messages: "/admin/messages",
  settings: "/admin/etablissement",
  hours: "/admin/horaires",
  poles: "/admin/poles",
  menu: "/admin/carte",
  events: "/admin/evenements",
  promotions: "/admin/promotions",
  gallery: "/admin/galerie",
  packages: "/admin/formules",
  testimonials: "/admin/avis",
};

const section = computed(() => {
  const path = route.path;
  if (path.startsWith("/admin/reservations")) return "reservations";
  if (path.startsWith("/admin/messages")) return "contact_messages";
  if (path.startsWith("/admin/etablissement")) return "settings";
  if (path.startsWith("/admin/horaires")) return "hours";
  if (path.startsWith("/admin/poles")) return "poles";
  if (path.startsWith("/admin/carte")) return "menu";
  if (path.startsWith("/admin/evenements")) return "events";
  if (path.startsWith("/admin/promotions")) return "promotions";
  if (path.startsWith("/admin/galerie")) return "gallery";
  if (path.startsWith("/admin/formules")) return "packages";
  if (path.startsWith("/admin/avis")) return "testimonials";
  return "dashboard";
});

async function refreshBadge() {
  try {
    const [reservations, messages, reviews] = await Promise.all([
      countWhere("reservation_requests", { status: "nouveau" }),
      countWhere("contact_messages", { status: "nouveau" }),
      countWhere("review_submissions", { status: "en_attente" }),
    ]);
    newReservations.value = reservations;
    newMessages.value = messages;
    pendingReviews.value = reviews;
  } catch {
    newReservations.value = 0;
    newMessages.value = 0;
    pendingReviews.value = 0;
  }
}

function go(id) {
  router.push(PATHS[id] || "/admin");
}

async function logout() {
  await auth.signOut();
  router.push({ name: "login" });
}

onMounted(refreshBadge);
watch(() => route.fullPath, refreshBadge);
</script>
