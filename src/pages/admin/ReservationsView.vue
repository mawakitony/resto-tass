<template>
  <PageHeader title="Réservations" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <div v-else>
    <div class="item-tools">
      <input v-model="query" type="search" placeholder="Nom ou téléphone" aria-label="Rechercher une demande" />
      <select v-model="status" aria-label="Filtrer par statut">
        <option value="all">Tous les statuts</option>
        <option value="nouveau">Nouveau</option>
        <option value="confirme">Confirmé</option>
        <option value="refuse">Refusé</option>
        <option value="termine">Terminé</option>
      </select>
      <input v-model="date" type="date" aria-label="Filtrer par date souhaitée" />
    </div>
    <p v-if="!filtered.length">Aucune demande ne correspond.</p>
    <div v-else class="item-list">
      <article v-for="item in filtered" :key="item.id" class="item-row">
        <span class="item-fallback"></span>
        <div class="item-copy">
          <strong>{{ item.name }}</strong>
          <p>{{ typeLabel(item.type) }} · {{ item.requested_date }} · {{ item.party_size }} pers.</p>
        </div>
        <div class="item-actions">
          <StatusBadge :label="statusLabel(item.status)" :tone="item.status === 'nouveau' ? 'off' : 'on'" />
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
const date = ref("");

const STATUS = { nouveau: "Nouveau", confirme: "Confirmé", refuse: "Refusé", termine: "Terminé" };
const TYPES = { table: "Table", "espace-de-fetes": "Espace de fêtes", evenement: "Événement" };

function statusLabel(value) {
  return STATUS[value] || value;
}
function typeLabel(value) {
  return TYPES[value] || value;
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return items.value.filter((item) => {
    if (status.value !== "all" && item.status !== status.value) return false;
    if (date.value && item.requested_date !== date.value) return false;
    if (!q) return true;
    return `${item.name} ${item.phone} ${item.email || ""}`.toLowerCase().includes(q);
  });
});

function open(id) {
  router.push(`/admin/reservations/${id}`);
}

onMounted(async () => {
  try {
    items.value = await listRows("reservation_requests", { order: "created_at.desc" });
  } catch {
    error.value = "Impossible de charger les réservations.";
  } finally {
    loading.value = false;
  }
});
</script>
