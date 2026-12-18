<template>
  <PageHeader title="Message" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <div v-else-if="row" class="admin-panel">
    <p class="field-meta">Reçu le {{ received }}</p>
    <h2>{{ row.name }}</h2>
    <dl class="admin-dl">
      <div v-if="row.phone"><dt>Téléphone</dt><dd>{{ row.phone }}</dd></div>
      <div v-if="row.email"><dt>E-mail</dt><dd>{{ row.email }}</dd></div>
      <div v-if="row.subject"><dt>Sujet</dt><dd>{{ row.subject }}</dd></div>
      <div><dt>Message</dt><dd>{{ row.message }}</dd></div>
    </dl>
    <label class="field">
      <span>Statut</span>
      <select :value="row.status" @change="setStatus($event.target.value)">
        <option value="nouveau">Nouveau</option>
        <option value="traite">Traité</option>
      </select>
    </label>
    <div class="shortcut-row">
      <a v-if="waHref" class="admin-btn" :href="waHref" target="_blank" rel="noopener noreferrer">Répondre sur WhatsApp</a>
      <a v-if="telHref" class="admin-btn ghost" :href="telHref">Appeler</a>
      <a v-if="row.email" class="admin-btn ghost" :href="`mailto:${row.email}`">Écrire un e-mail</a>
      <button type="button" class="admin-btn danger" @click="confirmOpen = true">Supprimer</button>
      <button type="button" class="admin-btn ghost" @click="$router.push('/admin/messages')">Retour</button>
    </div>
  </div>
  <ConfirmDialog
    :open="confirmOpen"
    :name="row?.name || 'ce message'"
    detail="Ce message sera définitivement supprimé."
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

const received = computed(() =>
  row.value?.created_at ? new Date(row.value.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" }) : ""
);
const waHref = computed(() => {
  if (!row.value?.phone) return "";
  return whatsappUrl(row.value.phone, `Bonjour ${row.value.name}, `);
});
const telHref = computed(() => telUrl(row.value?.phone));

async function load() {
  loading.value = true;
  error.value = "";
  try {
    row.value = await getRow("contact_messages", route.params.id);
    if (!row.value) error.value = "Ce message est introuvable.";
  } catch {
    error.value = "Impossible de charger ce message.";
  } finally {
    loading.value = false;
  }
}

async function setStatus(status) {
  try {
    row.value = await updateRow("contact_messages", row.value.id, { status });
    pushToast("Statut mis à jour.");
  } catch {
    error.value = "Le statut n'a pas pu être modifié.";
  }
}

async function remove() {
  confirmOpen.value = false;
  try {
    await deleteRow("contact_messages", row.value.id);
    pushToast("Message supprimé.");
    router.push("/admin/messages");
  } catch {
    error.value = "La suppression a échoué.";
  }
}

onMounted(load);
watch(() => route.params.id, load);
</script>
