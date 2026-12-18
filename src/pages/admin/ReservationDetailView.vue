<template>
  <PageHeader title="Demande" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <div v-else-if="row" class="admin-panel">
    <p class="field-meta">{{ typeLabel(row.type) }} · reçue le {{ received }}</p>
    <h2>{{ row.name }}</h2>
    <dl class="admin-dl">
      <div><dt>Téléphone</dt><dd>{{ row.phone }}</dd></div>
      <div v-if="row.email"><dt>E-mail</dt><dd>{{ row.email }}</dd></div>
      <div><dt>Date souhaitée</dt><dd>{{ row.requested_date }}{{ row.requested_time ? ` · ${String(row.requested_time).slice(0, 5)}` : "" }}</dd></div>
      <div><dt>Personnes</dt><dd>{{ row.party_size }}</dd></div>
      <div v-if="row.event_type"><dt>Type d'événement</dt><dd>{{ row.event_type }}</dd></div>
      <div v-if="row.budget"><dt>Budget</dt><dd>{{ row.budget }}</dd></div>
      <div v-if="row.message"><dt>Message</dt><dd>{{ row.message }}</dd></div>
    </dl>
    <label class="field">
      <span>Statut</span>
      <select :value="row.status" @change="setStatus($event.target.value)">
        <option value="nouveau">Nouveau</option>
        <option value="confirme">Confirmé</option>
        <option value="refuse">Refusé</option>
        <option value="termine">Terminé</option>
      </select>
    </label>
    <div class="shortcut-row">
      <a v-if="waHref" class="admin-btn" :href="waHref" target="_blank" rel="noopener noreferrer">Confirmer sur WhatsApp</a>
      <a v-if="telHref" class="admin-btn ghost" :href="telHref">Appeler</a>
      <button type="button" class="admin-btn danger" @click="confirmOpen = true">Supprimer</button>
      <button type="button" class="admin-btn ghost" @click="$router.push('/admin/reservations')">Retour</button>
    </div>
  </div>
  <ConfirmDialog
    :open="confirmOpen"
    :name="row?.name || 'cette demande'"
    detail="Cette demande sera définitivement supprimée."
    @confirm="remove"
    @cancel="confirmOpen = false"
  />
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import ConfirmDialog from "../../components/admin/ConfirmDialog.vue";
import { pushToast } from "../../components/admin/toastState";
import { deleteRow, getRow, updateRow } from "../../lib/adminApi";
import { telUrl, whatsappUrl } from "../../lib/whatsapp";

const route = useRoute();
const router = useRouter();
const loading = ref(true);
const error = ref("");
const row = ref(null);
const confirmOpen = ref(false);

const TYPES = { table: "Table", "espace-de-fetes": "Espace de fêtes", evenement: "Événement" };
function typeLabel(value) {
  return TYPES[value] || value;
}

const received = computed(() =>
  row.value?.created_at ? new Date(row.value.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" }) : ""
);
const waHref = computed(() => {
  if (!row.value?.phone) return "";
  const text = `Bonjour ${row.value.name}, nous confirmons votre demande pour le ${row.value.requested_date} (${row.value.party_size} pers.).`;
  return whatsappUrl(row.value.phone, text);
});
const telHref = computed(() => telUrl(row.value?.phone));

async function load() {
  loading.value = true;
  error.value = "";
  try {
    row.value = await getRow("reservation_requests", route.params.id);
    if (!row.value) error.value = "Cette demande est introuvable.";
  } catch {
    error.value = "Impossible de charger cette demande.";
  } finally {
    loading.value = false;
  }
}

async function setStatus(status) {
  try {
    row.value = await updateRow("reservation_requests", row.value.id, { status });
    pushToast("Statut mis à jour.");
  } catch {
    error.value = "Le statut n'a pas pu être modifié.";
  }
}

async function remove() {
  confirmOpen.value = false;
  try {
    await deleteRow("reservation_requests", row.value.id);
    pushToast("Demande supprimée.");
    router.push("/admin/reservations");
  } catch {
    error.value = "La suppression a échoué.";
  }
}

onMounted(load);
watch(() => route.params.id, load);
</script>
