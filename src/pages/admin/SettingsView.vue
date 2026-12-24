<template>
  <PageHeader title="Établissement" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <form v-else-if="draft" class="admin-form" @submit.prevent="save">
    <FormSection title="Identité">
      <FormField label="Nom"><input v-model="draft.name" required /></FormField>
      <FormField label="Slogan"><input v-model="draft.tagline" /></FormField>
      <FormField label="Description courte"><textarea v-model="draft.short_description" rows="3"></textarea></FormField>
      <FormField label="Gamme de prix"><input v-model="draft.price_range" placeholder="$$" /></FormField>
    </FormSection>
    <FormSection title="Contact">
      <FormField label="Téléphone"><input v-model="draft.phone" /></FormField>
      <FormField label="WhatsApp" hint="Format international, ex. +228…"><input v-model="draft.whatsapp" /></FormField>
      <FormField label="E-mail"><input v-model="draft.email" type="email" /></FormField>
      <FormField label="Adresse"><input v-model="draft.address" /></FormField>
      <FormField label="Quartier"><input v-model="draft.neighborhood" /></FormField>
      <FormField label="Lien Google Maps"><input v-model="draft.maps_url" type="url" /></FormField>
      <FormField label="Lien des avis Google" hint="Facultatif. Uniquement une adresse https, quand la fiche Google existe.">
        <input v-model="draft.google_reviews_url" type="url" placeholder="https://" />
      </FormField>
    </FormSection>
    <FormSection title="Annonce">
      <FormField label="Texte du bandeau"><input v-model="draft.announcement_text" /></FormField>
      <FormField label="Début"><input v-model="draft.announcement_starts_at" type="datetime-local" /></FormField>
      <FormField label="Fin"><input v-model="draft.announcement_ends_at" type="datetime-local" /></FormField>
    </FormSection>
    <FormSection title="Réseaux">
      <div v-for="(link, index) in draft.social_links" :key="index" class="hours-range">
        <input v-model="link.label" placeholder="Libellé" />
        <input v-model="link.url" placeholder="https://" />
        <button type="button" class="admin-btn ghost" @click="draft.social_links.splice(index, 1)">Retirer</button>
      </div>
      <button type="button" class="admin-btn ghost" @click="draft.social_links.push({ label: '', url: '' })">Ajouter un réseau</button>
    </FormSection>
    <SaveBar :saving="saving" @cancel="load" />
  </form>
</template>

<script setup>
import { onMounted, ref } from "vue";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import FormField from "../../components/admin/FormField.vue";
import SaveBar from "../../components/admin/SaveBar.vue";
import { pushToast } from "../../components/admin/toastState";
import { listRows, updateRow } from "../../lib/adminApi";

const loading = ref(true);
const saving = ref(false);
const error = ref("");
const draft = ref(null);
const rowId = ref("");

function toLocal(value) {
  if (!value) return "";
  return String(value).slice(0, 16);
}
function fromLocal(value) {
  return value ? new Date(value).toISOString() : null;
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const rows = await listRows("settings");
    const row = rows[0];
    if (!row) throw new Error("missing");
    rowId.value = row.id;
    draft.value = {
      ...row,
      social_links: Array.isArray(row.social_links) ? row.social_links.map((item) => ({ ...item })) : [],
      announcement_starts_at: toLocal(row.announcement_starts_at),
      announcement_ends_at: toLocal(row.announcement_ends_at),
    };
  } catch {
    error.value = "Impossible de charger l'établissement.";
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  error.value = "";
  const googleUrl = String(draft.value.google_reviews_url || "").trim();
  if (googleUrl && !googleUrl.startsWith("https://")) {
    error.value = "Le lien des avis Google doit commencer par https://.";
    saving.value = false;
    return;
  }
  try {
    await updateRow("settings", rowId.value, {
      name: draft.value.name,
      tagline: draft.value.tagline,
      short_description: draft.value.short_description,
      price_range: draft.value.price_range,
      phone: draft.value.phone,
      whatsapp: draft.value.whatsapp,
      email: draft.value.email,
      address: draft.value.address,
      neighborhood: draft.value.neighborhood,
      maps_url: draft.value.maps_url,
      google_reviews_url: String(draft.value.google_reviews_url || "").trim(),
      announcement_text: draft.value.announcement_text,
      announcement_starts_at: fromLocal(draft.value.announcement_starts_at),
      announcement_ends_at: fromLocal(draft.value.announcement_ends_at),
      social_links: draft.value.social_links.filter((item) => item.url),
    });
    pushToast("Établissement enregistré.");
  } catch {
    error.value = "L'enregistrement a échoué. Vérifiez le numéro WhatsApp (+…).";
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>
