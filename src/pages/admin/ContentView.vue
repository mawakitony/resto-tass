<template>
  <PageHeader :title="config.title" :action="showForm ? '' : 'Ajouter'" @action="startCreate" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <form v-else-if="showForm && draft" class="admin-form" @submit.prevent="save">
    <FormSection title="Fiche">
      <FormField v-for="field in config.fields" :key="field.key" :label="field.label" :hint="field.hint || ''">
        <textarea v-if="field.type === 'textarea'" v-model="draft[field.key]" rows="4" :required="field.required"></textarea>
        <select v-else-if="field.type === 'select'" v-model="draft[field.key]" :required="field.required">
          <option v-for="opt in field.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
        </select>
        <input v-else-if="field.type === 'checkbox'" v-model="draft[field.key]" type="checkbox" />
        <input v-else-if="field.type === 'number'" v-model.number="draft[field.key]" type="number" />
        <input v-else-if="field.type === 'datetime'" v-model="draft[field.key]" type="datetime-local" :required="field.required" />
        <input v-else v-model="draft[field.key]" :type="field.type || 'text'" :required="field.required" />
      </FormField>
      <FormField v-if="config.listField" :label="config.listField.label" :hint="config.listField.hint">
        <textarea v-model="listText" rows="4"></textarea>
      </FormField>
      <fieldset v-if="config.table === 'promotions'" class="admin-panel">
        <legend>Emplacements</legend>
        <label class="check"><input v-model="draft.placements" type="checkbox" value="bandeau" /> Bandeau</label>
        <label class="check"><input v-model="draft.placements" type="checkbox" value="accueil" /> Accueil</label>
        <label class="check"><input v-model="draft.placements" type="checkbox" value="carte" /> Carte</label>
      </fieldset>
      <label v-if="config.publish !== false" class="check">
        <input v-model="draft.is_published" type="checkbox" /> Publié
      </label>
    </FormSection>
    <FormSection v-if="config.imageKey || config.imagesKey" title="Médias">
      <ImageUploader
        v-if="config.imageKey"
        :label="config.imageLabel || 'Image'"
        :src="preview(draft[config.imageKey])"
        :busy="uploading"
        @select="onImage"
        @reject="error = $event"
      />
      <FormField v-if="config.imageKey" label="Texte alternatif (obligatoire si image)">
        <input v-model="altText" />
      </FormField>
      <template v-if="config.imagesKey">
        <FormField label="Texte alternatif de la prochaine image">
          <input v-model="galleryAlt" />
        </FormField>
        <ImageUploader label="Ajouter une image" :busy="uploading" @select="onGalleryImage" @reject="error = $event" />
        <article v-for="(image, index) in draft[config.imagesKey]" :key="image.path || index" class="item-row">
          <img v-if="preview(image)" :src="preview(image)" alt="" />
          <div class="item-copy"><strong>{{ image.alt || "Image" }}</strong></div>
          <button type="button" class="admin-btn ghost" @click="draft[config.imagesKey].splice(index, 1)">Retirer</button>
        </article>
      </template>
    </FormSection>
    <SaveBar :saving="saving" @cancel="closeForm" />
  </form>
  <div v-else>
    <div class="item-tools">
      <input v-model="query" type="search" placeholder="Rechercher" aria-label="Rechercher" />
    </div>
    <EmptyState v-if="!filtered.length" title="Aucun élément." action="Ajouter" @action="startCreate" />
    <div v-else class="item-list">
      <article v-for="item in filtered" :key="item.id" class="item-row">
        <img v-if="thumb(item)" :src="thumb(item)" alt="" />
        <span v-else class="item-fallback"></span>
        <div class="item-copy">
          <strong>{{ titleOf(item) }}</strong>
          <p>{{ item.slug }}</p>
        </div>
        <div class="item-actions">
          <StatusBadge :published="item.is_published" />
          <button type="button" class="admin-btn ghost" @click="edit(item)">Modifier</button>
          <button type="button" class="admin-btn ghost" @click="toggle(item)">{{ item.is_published ? "Dépublier" : "Publier" }}</button>
          <button type="button" class="admin-btn ghost" @click="askRemove(item)">Supprimer</button>
        </div>
      </article>
    </div>
  </div>
  <ConfirmDialog :open="Boolean(removeTarget)" :name="removeTarget ? titleOf(removeTarget) : ''" @confirm="remove" @cancel="removeTarget = null" />
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import FormField from "../../components/admin/FormField.vue";
import SaveBar from "../../components/admin/SaveBar.vue";
import EmptyState from "../../components/admin/EmptyState.vue";
import StatusBadge from "../../components/admin/StatusBadge.vue";
import ConfirmDialog from "../../components/admin/ConfirmDialog.vue";
import ImageUploader from "../../components/admin/ImageUploader.vue";
import { pushToast } from "../../components/admin/toastState";
import { deleteRow, insertRow, listRows, slugify, updateRow } from "../../lib/adminApi";
import { uploadImagePair } from "../../lib/mediaUpload";
import { mediaSrc } from "../../lib/content";

const CONFIGS = {
  poles: {
    table: "poles",
    title: "Pôles",
    titleKey: "name",
    imageKey: "cover_image",
    imageLabel: "Photo de couverture",
    fields: [
      { key: "name", label: "Nom", required: true },
      { key: "kind", label: "Type", type: "select", options: [
        { value: "bar", label: "Bar" }, { value: "restaurant", label: "Restaurant" }, { value: "patisserie", label: "Pâtisserie" },
        { value: "fast-food", label: "Fast-food" }, { value: "espace-de-fetes", label: "Espace de fêtes" }, { value: "autre", label: "Autre" },
      ] },
      { key: "tagline", label: "Accroche" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "whatsapp_message", label: "Message WhatsApp" },
      { key: "capacity", label: "Capacité", type: "number" },
    ],
  },
  promotions: {
    table: "promotions",
    title: "Promotions",
    titleKey: "title",
    imageKey: "image",
    fields: [
      { key: "title", label: "Titre", required: true },
      { key: "body", label: "Texte", type: "textarea" },
      { key: "link_url", label: "Lien" },
      { key: "starts_at", label: "Début", type: "datetime", required: true },
      { key: "ends_at", label: "Fin", type: "datetime", required: true },
    ],
  },
  gallery: {
    table: "gallery_items",
    title: "Galerie",
    titleKey: "caption",
    imageKey: "image",
    fields: [
      { key: "caption", label: "Légende", required: true },
      { key: "album", label: "Album", type: "select", options: [
        { value: "ambiance", label: "Ambiance" }, { value: "plats", label: "Plats" }, { value: "patisserie", label: "Pâtisserie" },
        { value: "soirees", label: "Soirées" }, { value: "espace-de-fetes", label: "Espace de fêtes" },
      ] },
    ],
  },
  packages: {
    table: "packages",
    title: "Formules",
    titleKey: "name",
    imagesKey: "images",
    listField: { label: "Inclus (une ligne par élément)", hint: "Une ligne = un élément inclus" },
    fields: [
      { key: "name", label: "Nom", required: true },
      { key: "description", label: "Description", type: "textarea" },
      { key: "capacity_min", label: "Capacité min.", type: "number" },
      { key: "capacity_max", label: "Capacité max.", type: "number" },
      { key: "prix_a_partir_de_fcfa", label: "Prix à partir de (FCFA)", type: "number" },
    ],
  },
  testimonials: {
    table: "testimonials",
    title: "Avis",
    titleKey: "author",
    fields: [
      { key: "author", label: "Auteur", required: true },
      { key: "body", label: "Avis", type: "textarea", required: true },
      { key: "rating", label: "Note (1 à 5)", type: "number" },
      { key: "source", label: "Source" },
    ],
  },
};

const route = useRoute();
const loading = ref(true);
const saving = ref(false);
const uploading = ref(false);
const error = ref("");
const items = ref([]);
const query = ref("");
const showForm = ref(false);
const draft = ref(null);
const altText = ref("");
const galleryAlt = ref("");
const listText = ref("");
const removeTarget = ref(null);

const config = computed(() => CONFIGS[route.meta.section] || CONFIGS.poles);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return items.value;
  return items.value.filter((item) => titleOf(item).toLowerCase().includes(q) || String(item.slug || "").includes(q));
});

function itemSafeType(row) {
  return row?.type === "video" ? "video" : "image";
}
function titleOf(item) {
  return item?.[config.value.titleKey] || item?.slug || "Sans titre";
}
function preview(image) {
  return mediaSrc(image).srcSm || mediaSrc(image).src;
}
function thumb(item) {
  if (item?.type === "video") return preview(item.video?.poster);
  if (config.value.imageKey) return preview(item[config.value.imageKey]);
  if (config.value.imagesKey) return preview(item[config.value.imagesKey]?.[0]);
  return "";
}
function toLocal(value) {
  return value ? String(value).slice(0, 16) : "";
}

async function reload() {
  loading.value = true;
  error.value = "";
  try {
    items.value = await listRows(config.value.table);
  } catch {
    error.value = "Impossible de charger cette liste.";
  } finally {
    loading.value = false;
  }
}

function blank() {
  const row = { is_published: config.value.table !== "testimonials" };
  for (const field of config.value.fields) {
    row[field.key] = field.type === "number" ? null : field.type === "select" ? field.options[0].value : "";
  }
  if (config.value.imageKey) row[config.value.imageKey] = null;
  if (config.value.imagesKey) row[config.value.imagesKey] = [];
  if (config.value.table === "gallery_items") row.type = itemSafeType(row);
  if (config.value.table === "promotions") row.placements = ["accueil"];
  return row;
}

function startCreate() {
  draft.value = blank();
  altText.value = "";
  galleryAlt.value = "";
  listText.value = "";
  showForm.value = true;
}

function edit(item) {
  draft.value = { ...item };
  for (const field of config.value.fields) {
    if (field.type === "datetime") draft.value[field.key] = toLocal(item[field.key]);
  }
  altText.value = item[config.value.imageKey]?.alt || "";
  listText.value = Array.isArray(item.includes) ? item.includes.join("\n") : "";
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  draft.value = null;
}

async function onImage(file) {
  uploading.value = true;
  try {
    const uploaded = await uploadImagePair(file);
    if (!altText.value.trim()) throw new Error("alt");
    draft.value[config.value.imageKey] = { ...uploaded, alt: altText.value.trim() };
  } catch (caught) {
    error.value = caught?.message === "alt" ? "Indiquez un texte alternatif avant d'ajouter l'image." : "L'envoi de l'image a échoué.";
  } finally {
    uploading.value = false;
  }
}

async function onGalleryImage(file) {
  const alt = galleryAlt.value.trim();
  if (!alt) {
    error.value = "Indiquez un texte alternatif avant d'ajouter l'image.";
    return;
  }
  uploading.value = true;
  try {
    const uploaded = await uploadImagePair(file);
    draft.value[config.value.imagesKey] = [...(draft.value[config.value.imagesKey] || []), { ...uploaded, alt }];
    galleryAlt.value = "";
  } catch {
    error.value = "L'envoi de l'image a échoué.";
  } finally {
    uploading.value = false;
  }
}

function payload() {
  const row = { ...draft.value };
  delete row.id;
  delete row.created_at;
  delete row.updated_at;
  if (!row.slug) row.slug = slugify(titleOf(draft.value));
  for (const field of config.value.fields) {
    if (field.type === "datetime" && row[field.key]) row[field.key] = new Date(row[field.key]).toISOString();
    if (field.type === "number" && (row[field.key] === "" || Number.isNaN(row[field.key]))) row[field.key] = null;
  }
  if (config.value.imageKey && row[config.value.imageKey]) {
    if (!altText.value.trim()) throw new Error("alt");
    row[config.value.imageKey] = { ...row[config.value.imageKey], alt: altText.value.trim() };
  }
  if (config.value.table === "packages") {
    row.includes = listText.value.split("\n").map((line) => line.trim()).filter(Boolean);
  }
  if (config.value.table === "gallery_items") {
    row.type = itemSafeType(draft.value);
    if (row.type === "image" && !row.image) throw new Error("image");
  }
  return row;
}

async function save() {
  saving.value = true;
  error.value = "";
  try {
    const row = payload();
    if (draft.value.id) await updateRow(config.value.table, draft.value.id, row);
    else await insertRow(config.value.table, { ...row, position: items.value.length + 1 });
    pushToast("Enregistré.");
    closeForm();
    await reload();
  } catch (caught) {
    error.value =
      caught?.message === "alt" ? "Le texte alternatif est obligatoire." :
      caught?.message === "image" ? "Ajoutez une image." :
      "L'enregistrement a échoué.";
  } finally {
    saving.value = false;
  }
}

async function toggle(item) {
  try {
    await updateRow(config.value.table, item.id, { is_published: !item.is_published });
    await reload();
  } catch {
    error.value = "La publication a échoué.";
  }
}

function askRemove(item) {
  removeTarget.value = item;
}

async function remove() {
  const item = removeTarget.value;
  removeTarget.value = null;
  try {
    await deleteRow(config.value.table, item.id);
    pushToast("Supprimé.");
    await reload();
  } catch {
    error.value = "La suppression a échoué. Un pôle encore utilisé ne peut pas être retiré.";
  }
}

onMounted(reload);
watch(() => route.meta.section, () => {
  closeForm();
  query.value = "";
  reload();
});
</script>
