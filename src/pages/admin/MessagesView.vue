<template>
  <PageHeader title="Messages" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <div v-else>
    <div class="item-tools">
      <input v-model="query" type="search" placeholder="Nom, e-mail ou sujet" aria-label="Rechercher un message" />
      <select v-model="status" aria-label="Filtrer par statut">
        <option value="all">Tous les statuts</option>
        <option value="nouveau">Nouveau</option>
        <option value="traite">Traité</option>
      </select>
    </div>
    <p v-if="!filtered.length">Aucun message ne correspond.</p>
    <div v-else class="item-list">
      <article v-for="item in filtered" :key="item.id" class="item-row">
        <span class="item-fallback"></span>
        <div class="item-copy">
          <strong>{{ item.name }}</strong>
          <p>{{ item.subject || "Sans sujet" }} · {{ formatWhen(item.created_at) }}</p>
        </div>
        <div class="item-actions">
          <StatusBadge inbox :published="item.status === 'traite'" />
          <button type="button" class="admin-btn ghost" @click="open(item.id)">Ouvrir</button>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import StatusBadge from "../../components/admin/StatusBadge.vue";
import { listRows } from "../../lib/adminApi";

const router = useRouter();
const loading = ref(true);
const error = ref("");
const items = ref([]);
const query = ref("");
const status = ref("all");

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return items.value.filter((item) => {
    if (status.value !== "all" && item.status !== status.value) return false;
    if (!q) return true;
    return `${item.name} ${item.email || ""} ${item.phone || ""} ${item.subject}`.toLowerCase().includes(q);
  });
});

function formatWhen(value) {
  return value ? new Date(value).toLocaleString("fr-FR", { timeZone: "Africa/Lome" }) : "";
}

function open(id) {
  router.push(`/admin/messages/${id}`);
}

onMounted(async () => {
  try {
    items.value = await listRows("contact_messages", { order: "created_at.desc" });
  } catch {
    error.value = "Impossible de charger les messages.";
  } finally {
    loading.value = false;
  }
});
</script>
