<template>
  <PageHeader title="Événements" :action="showForm ? '' : 'Ajouter'" @action="startCreate" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <form v-else-if="showForm && draft" class="admin-form" @submit.prevent="save">
    <FormSection title="Événement">
      <FormField label="Titre"><input v-model="draft.title" required /></FormField>
      <FormField label="Sous-titre"><input v-model="draft.subtitle" /></FormField>
      <FormField label="Début"><input v-model="draft.starts_at" type="datetime-local" required /></FormField>
      <FormField label="Fin"><input v-model="draft.ends_at" type="datetime-local" /></FormField>
      <FormField label="Lieu"><input v-model="draft.venue_label" /></FormField>
      <FormField label="Description"><textarea v-model="draft.description" rows="4"></textarea></FormField>
      <FormField label="Prix d'entrée (FCFA, 0 = libre)"><input v-model.number="draft.prix_entree_fcfa" type="number" min="0" /></FormField>
      <label class="check"><input v-model="draft.booking_enabled" type="checkbox" /> Réservation possible</label>
      <FormField label="Lien de réservation externe"><input v-model="draft.booking_url" type="url" /></FormField>
      <FormField label="Vidéo YouTube ou Vimeo"><input v-model="videoUrl" type="url" /></FormField>
      <label class="check"><input v-model="draft.is_published" type="checkbox" /> Publié</label>
    </FormSection>
    <FormSection title="Médias">
      <ImageUploader label="Affiche" :src="preview(draft.poster)" :busy="uploadKey === 'poster'" @select="(file) => onImage(file, 'poster')" @reject="error = $event" />
      <FormField label="Alt affiche"><input v-model="posterAlt" /></FormField>
      <ImageUploader label="Couverture" :src="preview(draft.cover_image)" :busy="uploadKey === 'cover'" @select="(file) => onImage(file, 'cover')" @reject="error = $event" />
      <FormField label="Alt couverture"><input v-model="coverAlt" /></FormField>
    </FormSection>
    <FormSection v-if="draft.id" title="Galerie après l'événement">
      <FormField label="Texte alternatif de la prochaine photo">
        <input v-model="mediaAlt" />
      </FormField>
      <ImageUploader label="Ajouter une photo" :busy="uploadKey === 'gallery'" @select="addMedia" @reject="error = $event" />
      <article v-for="media in media" :key="media.id" class="item-row">
        <img v-if="preview(media.image)" :src="preview(media.image)" alt="" />
        <div class="item-copy"><strong>{{ media.caption || media.image?.alt }}</strong></div>
        <button type="button" class="admin-btn ghost" @click="removeMedia(media)">Retirer</button>
      </article>
    </FormSection>
    <SaveBar :saving="saving" @cancel="showForm = false" />
  </form>
  <div v-else class="item-list">
    <article v-for="item in items" :key="item.id" class="item-row">
      <img v-if="preview(item.poster || item.cover_image)" :src="preview(item.poster || item.cover_image)" alt="" />
      <span v-else class="item-fallback"></span>
      <div class="item-copy">
        <strong>{{ item.title }}</strong>
        <p>{{ item.starts_at }}</p>
      </div>
      <div class="item-actions">
        <StatusBadge :published="item.is_published" />
        <button type="button" class="admin-btn ghost" @click="edit(item)">Modifier</button>
        <button type="button" class="admin-btn ghost" @click="removeTarget = item">Supprimer</button>
      </div>
    </article>
  </div>
  <ConfirmDialog :open="Boolean(removeTarget)" :name="removeTarget?.title || ''" @confirm="remove" @cancel="removeTarget = null" />
</template>

<script setup>
import { onMounted, ref } from "vue";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import FormField from "../../components/admin/FormField.vue";
import SaveBar from "../../components/admin/SaveBar.vue";
import StatusBadge from "../../components/admin/StatusBadge.vue";
import ConfirmDialog from "../../components/admin/ConfirmDialog.vue";
import ImageUploader from "../../components/admin/ImageUploader.vue";
import { pushToast } from "../../components/admin/toastState";
import { deleteRow, insertRow, listRows, slugify, updateRow } from "../../lib/adminApi";
import { uploadImagePair } from "../../lib/mediaUpload";
import { mediaSrc } from "../../lib/content";
import { supabase } from "../../lib/supabase";

const loading = ref(true);
const saving = ref(false);
const error = ref("");
const items = ref([]);
const media = ref([]);
const showForm = ref(false);
const draft = ref(null);
const posterAlt = ref("");
const coverAlt = ref("");
const videoUrl = ref("");
const mediaAlt = ref("");
const uploadKey = ref("");
const removeTarget = ref(null);

function preview(image) {
  return mediaSrc(image).srcSm || mediaSrc(image).src;
}
function toLocal(value) {
  return value ? String(value).slice(0, 16) : "";
}

async function reload() {
  loading.value = true;
  try {
    items.value = await listRows("events", { order: "starts_at.desc" });
  } catch {
    error.value = "Impossible de charger les événements.";
  } finally {
    loading.value = false;
  }
}

async function loadMedia(eventId) {
  const { data, error: mediaError } = await supabase.from("event_media").select("*").eq("event_id", eventId).order("position");
  if (mediaError) throw mediaError;
  media.value = data || [];
}

function startCreate() {
  draft.value = {
    title: "",
    subtitle: "",
    starts_at: "",
    ends_at: "",
    venue_label: "",
    description: "",
    prix_entree_fcfa: null,
    booking_enabled: true,
    booking_url: "",
    poster: null,
    cover_image: null,
    video: null,
    is_published: true,
  };
  posterAlt.value = "";
  coverAlt.value = "";
  videoUrl.value = "";
  mediaAlt.value = "";
  media.value = [];
  showForm.value = true;
}

async function edit(item) {
  draft.value = { ...item, starts_at: toLocal(item.starts_at), ends_at: toLocal(item.ends_at), booking_url: item.booking_url || "" };
  posterAlt.value = item.poster?.alt || "";
  coverAlt.value = item.cover_image?.alt || "";
  videoUrl.value = item.video?.url || "";
  mediaAlt.value = "";
  showForm.value = true;
  try {
    await loadMedia(item.id);
  } catch {
    error.value = "La galerie de l'événement n'a pas pu être chargée.";
  }
}

async function onImage(file, kind) {
  const alt = kind === "poster" ? posterAlt.value.trim() : coverAlt.value.trim();
  if (!alt) {
    error.value = "Le texte alternatif est obligatoire.";
    return;
  }
  uploadKey.value = kind;
  try {
    const uploaded = await uploadImagePair(file);
    if (kind === "poster") draft.value.poster = { ...uploaded, alt };
    else draft.value.cover_image = { ...uploaded, alt };
  } catch {
    error.value = "L'envoi de l'image a échoué.";
  } finally {
    uploadKey.value = "";
  }
}

async function addMedia(file) {
  const alt = mediaAlt.value.trim();
  if (!alt || !draft.value?.id) {
    error.value = "Indiquez un texte alternatif avant d'ajouter la photo.";
    return;
  }
  uploadKey.value = "gallery";
  try {
    const uploaded = await uploadImagePair(file);
    await insertRow("event_media", {
      event_id: draft.value.id,
      type: "image",
      image: { ...uploaded, alt },
      caption: alt,
      slug: slugify(`${draft.value.title}-${media.value.length + 1}`),
      position: media.value.length + 1,
      is_published: true,
    });
    await loadMedia(draft.value.id);
    mediaAlt.value = "";
  } catch {
    error.value = "L'ajout à la galerie a échoué.";
  } finally {
    uploadKey.value = "";
  }
}

async function removeMedia(item) {
  try {
    await deleteRow("event_media", item.id);
    await loadMedia(draft.value.id);
  } catch {
    error.value = "Le retrait a échoué.";
  }
}

async function save() {
  saving.value = true;
  error.value = "";
  try {
    if (draft.value.poster) draft.value.poster = { ...draft.value.poster, alt: posterAlt.value.trim() };
    if (draft.value.cover_image) draft.value.cover_image = { ...draft.value.cover_image, alt: coverAlt.value.trim() };
    if (draft.value.poster && !draft.value.poster.alt) throw new Error("alt");
    if (draft.value.cover_image && !draft.value.cover_image.alt) throw new Error("alt");
    if (videoUrl.value && !(draft.value.poster || draft.value.cover_image)) throw new Error("poster");
    const row = {
      title: draft.value.title,
      subtitle: draft.value.subtitle,
      starts_at: new Date(draft.value.starts_at).toISOString(),
      ends_at: draft.value.ends_at ? new Date(draft.value.ends_at).toISOString() : null,
      venue_label: draft.value.venue_label,
      description: draft.value.description,
      prix_entree_fcfa: draft.value.prix_entree_fcfa === "" ? null : draft.value.prix_entree_fcfa,
      booking_enabled: draft.value.booking_enabled,
      booking_url: draft.value.booking_url || null,
      poster: draft.value.poster,
      cover_image: draft.value.cover_image,
      video: videoUrl.value
        ? { url: videoUrl.value, poster: draft.value.poster || draft.value.cover_image }
        : null,
      is_published: draft.value.is_published,
      slug: draft.value.slug || slugify(draft.value.title),
    };
    if (draft.value.id) await updateRow("events", draft.value.id, row);
    else await insertRow("events", { ...row, position: items.value.length + 1 });
    pushToast("Événement enregistré.");
    showForm.value = false;
    await reload();
  } catch {
    error.value = "L'enregistrement a échoué. Une vidéo demande une affiche ou une couverture, et un lien YouTube ou Vimeo.";
  } finally {
    saving.value = false;
  }
}

async function remove() {
  const item = removeTarget.value;
  removeTarget.value = null;
  try {
    await deleteRow("events", item.id);
    pushToast("Événement supprimé.");
    await reload();
  } catch {
    error.value = "La suppression a échoué.";
  }
}

onMounted(reload);
</script>
