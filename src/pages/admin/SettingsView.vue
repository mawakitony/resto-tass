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
    <FormSection title="Vidéo de l'accueil">
      <p class="field-meta">MP4 4:5, sans son. La version mobile doit être le même chemin avec le suffixe -540. Le poster s'affiche en premier.</p>
      <ImageUploader
        label="Poster"
        :src="posterPreview"
        :busy="busy === 'poster'"
        hint="Image affichée avant la vidéo, et seule image si le mouvement est réduit."
        @select="onPoster"
        @reject="error = $event"
      />
      <FormField label="Texte alternatif du poster">
        <input v-model="posterAlt" />
      </FormField>
      <ImageUploader
        label="Vidéo principale"
        accept="video/mp4"
        :busy="busy === 'video'"
        hint="Fichier MP4, 10 Mo maximum."
        @select="onVideo"
        @reject="error = $event"
      />
      <p v-if="draft.hero_video?.path" class="field-meta">Fichier actuel : {{ draft.hero_video.path }}</p>
      <ImageUploader
        label="Vidéo mobile"
        accept="video/mp4"
        :busy="busy === 'mobile'"
        hint="Même nom que la vidéo principale, avec -540 avant .mp4."
        @select="onMobile"
        @reject="error = $event"
      />
      <p v-if="warning" class="field-meta">{{ warning }}</p>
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
import { computed, onMounted, ref } from "vue";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import FormField from "../../components/admin/FormField.vue";
import SaveBar from "../../components/admin/SaveBar.vue";
import { pushToast } from "../../components/admin/toastState";
import ImageUploader from "../../components/admin/ImageUploader.vue";
import { listRows, updateRow } from "../../lib/adminApi";
import { assetUrl } from "../../lib/content";
import { uploadImagePair, uploadVideo } from "../../lib/mediaUpload";

const loading = ref(true);
const saving = ref(false);
const error = ref("");
const warning = ref("");
const busy = ref("");
const draft = ref(null);
const rowId = ref("");
const posterAlt = ref("");
const posterPreview = computed(() => assetUrl(draft.value?.hero_video?.poster?.sm_path || draft.value?.hero_video?.poster?.path || ""));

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
      hero_video: row.hero_video || null,
    };
    posterAlt.value = row.hero_video?.poster?.alt || "";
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
      hero_video: heroPayload(),
    });
    pushToast("Établissement enregistré.");
  } catch {
    error.value = "L'enregistrement a échoué. Vérifiez le numéro WhatsApp (+…).";
  } finally {
    saving.value = false;
  }
}

function heroPayload() {
  const video = draft.value.hero_video;
  if (!video?.path || !video?.poster?.path) return null;
  return {
    path: video.path,
    poster: { ...video.poster, alt: posterAlt.value.trim() || video.poster.alt },
  };
}

function mobileVideoPath(path) {
  return String(path).replace(/(\.[a-z0-9]+)$/i, "-540$1");
}

async function onPoster(file) {
  busy.value = "poster";
  error.value = "";
  try {
    const uploaded = await uploadImagePair(file, "hero");
    const alt = posterAlt.value.trim() || "Illustration de l'accueil.";
    posterAlt.value = alt;
    draft.value.hero_video = {
      ...(draft.value.hero_video || {}),
      poster: { ...uploaded, alt },
    };
  } catch {
    error.value = "Le poster n'a pas pu être envoyé.";
  } finally {
    busy.value = "";
  }
}

async function onVideo(file) {
  busy.value = "video";
  error.value = "";
  warning.value = "";
  try {
    const uploaded = await uploadVideo(file, "hero", "hero/hero-720.mp4");
    draft.value.hero_video = { ...(draft.value.hero_video || {}), path: uploaded.path };
    warning.value = uploaded.warning || "Envoyez aussi la vidéo mobile.";
  } catch (err) {
    error.value = err?.message || "La vidéo n'a pas pu être envoyée.";
  } finally {
    busy.value = "";
  }
}

async function onMobile(file) {
  const path = draft.value.hero_video?.path;
  if (!path) {
    error.value = "Envoyez d'abord la vidéo principale.";
    return;
  }
  busy.value = "mobile";
  error.value = "";
  try {
    await uploadVideo(file, "hero", mobileVideoPath(path));
    warning.value = "Vidéo mobile enregistrée.";
  } catch (err) {
    error.value = err?.message || "La vidéo mobile n'a pas pu être envoyée.";
  } finally {
    busy.value = "";
  }
}

onMounted(load);
</script>
