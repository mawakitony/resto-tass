<template>
  <PageHeader title="Avis à valider" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <div v-else-if="row" class="admin-panel">
    <p class="field-meta">Reçu le {{ received }}</p>
    <p>Note : {{ row.rating }} / 5 <span class="field-meta">(la note ne se modifie pas)</span></p>
    <FormField label="Prénom">
      <input v-model="firstName" maxlength="40" :disabled="row.status !== 'en_attente'" />
    </FormField>
    <FormField label="Avis">
      <textarea v-model="body" rows="5" maxlength="1000" :disabled="row.status !== 'en_attente'"></textarea>
    </FormField>
    <dl class="admin-dl">
      <div v-if="row.visit_context"><dt>Contexte</dt><dd>{{ contextLabel(row.visit_context) }}</dd></div>
      <div v-if="row.email"><dt>E-mail</dt><dd>{{ row.email }}</dd></div>
      <div v-if="row.phone"><dt>Téléphone</dt><dd>{{ row.phone }}</dd></div>
      <div><dt>Statut</dt><dd>{{ statusLabel(row.status) }}</dd></div>
    </dl>
    <p class="field-meta">Les coordonnées restent ici. Elles ne sont jamais publiées.</p>
    <div class="shortcut-row">
      <button v-if="row.status === 'en_attente'" type="button" class="admin-btn" :disabled="busy" @click="saveCorrection">Enregistrer la correction</button>
      <button v-if="row.status === 'en_attente'" type="button" class="admin-btn" :disabled="busy" @click="publish">Publier</button>
      <button v-if="row.status === 'en_attente'" type="button" class="admin-btn ghost" :disabled="busy" @click="refuse">Refuser</button>
      <button type="button" class="admin-btn danger" @click="confirmOpen = true">Supprimer</button>
      <button type="button" class="admin-btn ghost" @click="$router.push('/admin/avis')">Retour</button>
    </div>
  </div>
  <ConfirmDialog
    :open="confirmOpen"
    :name="row?.first_name || 'cet avis'"
    detail="Cet avis sera définitivement supprimé."
    @confirm="remove"
    @cancel="confirmOpen = false"
  />
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormField from "../../components/admin/FormField.vue";
import ConfirmDialog from "../../components/admin/ConfirmDialog.vue";
import { pushToast } from "../../components/admin/toastState";
import { deleteRow, getRow, insertRow, updateRow } from "../../lib/adminApi";
import { publishWithRollback, testimonialFromSubmission } from "../../lib/reviewPublish";
import { contextLabel } from "../../lib/reviews";

const route = useRoute();
const router = useRouter();
const loading = ref(true);
const busy = ref(false);
const error = ref("");
const row = ref(null);
const firstName = ref("");
const body = ref("");
const confirmOpen = ref(false);

const received = computed(() =>
  row.value?.created_at ? new Date(row.value.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Lome" }) : ""
);

function statusLabel(status) {
  if (status === "publie") return "Publié";
  if (status === "refuse") return "Refusé";
  return "À valider";
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    row.value = await getRow("review_submissions", route.params.id);
    if (!row.value) error.value = "Cet avis est introuvable.";
    firstName.value = row.value?.first_name || "";
    body.value = row.value?.body || "";
  } catch {
    error.value = "Impossible de charger cet avis.";
  } finally {
    loading.value = false;
  }
}

async function saveCorrection() {
  error.value = "";
  const name = firstName.value.trim();
  const text = body.value.trim();
  if (name.length < 2 || name.length > 40) {
    error.value = "Le prénom doit contenir entre 2 et 40 caractères.";
    return;
  }
  if (text.length < 10 || text.length > 1000) {
    error.value = "L'avis doit contenir entre 10 et 1 000 caractères.";
    return;
  }
  busy.value = true;
  try {
    row.value = await updateRow("review_submissions", row.value.id, { first_name: name, body: text });
    pushToast("Correction enregistrée.");
  } catch {
    error.value = "La correction a échoué.";
  } finally {
    busy.value = false;
  }
}

async function publish() {
  await saveCorrection();
  if (error.value) return;
  busy.value = true;
  try {
    await publishWithRollback({
      insertTestimonial: () => insertRow("testimonials", testimonialFromSubmission(row.value)),
      markPublished: (testimonialId) =>
        updateRow("review_submissions", row.value.id, { status: "publie", testimonial_id: testimonialId }),
      deleteTestimonial: (testimonialId) => deleteRow("testimonials", testimonialId),
    });
    pushToast("Avis publié.");
    router.push("/admin/avis");
  } catch (caught) {
    error.value = caught?.message || "La publication a échoué. L'avis n'a pas été mis en ligne.";
  } finally {
    busy.value = false;
  }
}

async function refuse() {
  busy.value = true;
  error.value = "";
  try {
    await updateRow("review_submissions", row.value.id, { status: "refuse" });
    pushToast("Avis refusé.");
    router.push("/admin/avis");
  } catch {
    error.value = "Le refus a échoué.";
  } finally {
    busy.value = false;
  }
}

async function remove() {
  confirmOpen.value = false;
  try {
    await deleteRow("review_submissions", row.value.id);
    pushToast("Supprimé.");
    router.push("/admin/avis");
  } catch {
    error.value = "La suppression a échoué.";
  }
}

onMounted(load);
</script>
