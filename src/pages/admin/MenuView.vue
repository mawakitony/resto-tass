<template>
  <PageHeader title="Carte" :action="showForm ? '' : 'Ajouter un plat'" @action="startCreate" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <form v-else-if="showForm && draft" class="admin-form" @submit.prevent="save">
    <FormSection title="Plat">
      <FormField label="Nom"><input v-model="draft.name" required /></FormField>
      <FormField label="Catégorie">
        <select v-model="draft.category_id" required>
          <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
        </select>
      </FormField>
      <FormField label="Description"><textarea v-model="draft.description" rows="3"></textarea></FormField>
      <FormField label="Prix (FCFA)"><input v-model.number="draft.prix_fcfa" type="number" min="0" /></FormField>
      <FormField label="Étiquettes" hint="nouveau, epice, vegetarien, maison, best-seller — séparées par des virgules">
        <input v-model="tagsText" />
      </FormField>
      <label class="check"><input v-model="draft.is_available" type="checkbox" /> Disponible</label>
      <label class="check"><input v-model="draft.is_featured" type="checkbox" /> Mis en avant sur l'accueil</label>
      <label class="check"><input v-model="draft.is_published" type="checkbox" /> Publié</label>
    </FormSection>
    <FormSection title="Photo">
      <ImageUploader label="Photo du plat" :src="preview(draft.image)" :busy="uploading" @select="onImage" @reject="error = $event" />
      <FormField label="Texte alternatif"><input v-model="altText" /></FormField>
    </FormSection>
    <SaveBar :saving="saving" @cancel="showForm = false" />
  </form>
  <div v-else>
    <FormSection title="Catégories">
      <div class="hours-range">
        <input v-model="newCategory" placeholder="Nouvelle catégorie" />
        <select v-model="newPole">
          <option disabled value="">Pôle</option>
          <option v-for="pole in poles" :key="pole.id" :value="pole.id">{{ pole.name }}</option>
        </select>
        <button type="button" class="admin-btn" @click="addCategory">Ajouter</button>
      </div>
      <article v-for="cat in categories" :key="cat.id" class="item-row is-text">
        <div class="item-copy">
          <strong>{{ cat.name }}</strong>
          <p>{{ poleName(cat.pole_id) }}</p>
        </div>
        <div class="item-actions">
          <button type="button" class="admin-btn ghost" @click="removeCategoryTarget = cat">Supprimer</button>
        </div>
      </article>
    </FormSection>
    <div class="item-tools">
      <input v-model="query" type="search" placeholder="Rechercher un plat" aria-label="Rechercher un plat" />
    </div>
    <div class="item-list">
      <article v-for="item in filtered" :key="item.id" class="item-row">
        <img v-if="preview(item.image)" :src="preview(item.image)" alt="" />
        <span v-else class="item-fallback"></span>
        <div class="item-copy">
          <strong>{{ item.name }}</strong>
          <p>{{ price(item.prix_fcfa) }} · {{ item.is_available ? "Disponible" : "Victime de son succès" }}</p>
        </div>
        <div class="item-actions">
          <button type="button" class="admin-btn ghost" @click="toggleAvailable(item)">
            {{ item.is_available ? "Marquer indisponible" : "Marquer disponible" }}
          </button>
          <button type="button" class="admin-btn ghost" @click="edit(item)">Modifier</button>
          <button type="button" class="admin-btn ghost" @click="removeTarget = item">Supprimer</button>
        </div>
      </article>
    </div>
  </div>
  <ConfirmDialog :open="Boolean(removeTarget)" :name="removeTarget?.name || ''" @confirm="remove" @cancel="removeTarget = null" />
  <ConfirmDialog
    :open="Boolean(removeCategoryTarget)"
    :name="removeCategoryTarget?.name || ''"
    detail="La catégorie ne peut être retirée que si elle ne contient plus de plat."
    @confirm="removeCategory"
    @cancel="removeCategoryTarget = null"
  />
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import FormField from "../../components/admin/FormField.vue";
import SaveBar from "../../components/admin/SaveBar.vue";
import ConfirmDialog from "../../components/admin/ConfirmDialog.vue";
import ImageUploader from "../../components/admin/ImageUploader.vue";
import { pushToast } from "../../components/admin/toastState";
import { deleteRow, insertRow, listRows, slugify, updateRow } from "../../lib/adminApi";
import { uploadImagePair } from "../../lib/mediaUpload";
import { formatFcfa, mediaSrc } from "../../lib/content";

const TAGS = ["nouveau", "epice", "vegetarien", "maison", "best-seller"];
const loading = ref(true);
const saving = ref(false);
const uploading = ref(false);
const error = ref("");
const items = ref([]);
const categories = ref([]);
const poles = ref([]);
const query = ref("");
const showForm = ref(false);
const draft = ref(null);
const tagsText = ref("");
const altText = ref("");
const removeTarget = ref(null);
const removeCategoryTarget = ref(null);
const newCategory = ref("");
const newPole = ref("");

function poleName(id) {
  return poles.value.find((pole) => pole.id === id)?.name || "";
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return items.value.filter((item) => !q || item.name.toLowerCase().includes(q));
});

function preview(image) {
  return mediaSrc(image).srcSm || mediaSrc(image).src;
}
function price(value) {
  return formatFcfa(value);
}

async function reload() {
  loading.value = true;
  error.value = "";
  try {
    [items.value, categories.value, poles.value] = await Promise.all([
      listRows("menu_items"),
      listRows("menu_categories"),
      listRows("poles"),
    ]);
  } catch {
    error.value = "Impossible de charger la carte.";
  } finally {
    loading.value = false;
  }
}

function startCreate() {
  draft.value = {
    name: "",
    category_id: categories.value[0]?.id || "",
    description: "",
    prix_fcfa: null,
    is_available: true,
    is_featured: false,
    is_published: true,
    image: null,
    tags: [],
  };
  tagsText.value = "";
  altText.value = "";
  showForm.value = true;
}

function edit(item) {
  draft.value = { ...item };
  tagsText.value = (item.tags || []).join(", ");
  altText.value = item.image?.alt || "";
  showForm.value = true;
}

async function onImage(file) {
  if (!altText.value.trim()) {
    error.value = "Indiquez un texte alternatif avant d'ajouter l'image.";
    return;
  }
  uploading.value = true;
  try {
    const uploaded = await uploadImagePair(file);
    draft.value.image = { ...uploaded, alt: altText.value.trim() };
  } catch {
    error.value = "L'envoi de l'image a échoué.";
  } finally {
    uploading.value = false;
  }
}

async function save() {
  saving.value = true;
  error.value = "";
  try {
    const tags = tagsText.value.split(",").map((item) => item.trim()).filter((item) => TAGS.includes(item));
    const row = {
      name: draft.value.name,
      category_id: draft.value.category_id,
      description: draft.value.description,
      prix_fcfa: draft.value.prix_fcfa === "" ? null : draft.value.prix_fcfa,
      is_available: draft.value.is_available,
      is_featured: draft.value.is_featured,
      is_published: draft.value.is_published,
      image: draft.value.image,
      tags,
      slug: draft.value.slug || slugify(draft.value.name),
    };
    if (row.image && !row.image.alt) throw new Error("alt");
    if (draft.value.id) await updateRow("menu_items", draft.value.id, row);
    else await insertRow("menu_items", { ...row, position: items.value.length + 1 });
    pushToast("Plat enregistré.");
    showForm.value = false;
    await reload();
  } catch {
    error.value = "L'enregistrement du plat a échoué.";
  } finally {
    saving.value = false;
  }
}

async function toggleAvailable(item) {
  try {
    await updateRow("menu_items", item.id, { is_available: !item.is_available });
    pushToast(item.is_available ? "Plat marqué indisponible." : "Plat de nouveau disponible.");
    await reload();
  } catch {
    error.value = "La bascule a échoué.";
  }
}

async function addCategory() {
  if (!newCategory.value.trim() || !newPole.value) return;
  try {
    await insertRow("menu_categories", {
      name: newCategory.value.trim(),
      pole_id: newPole.value,
      slug: slugify(newCategory.value),
      position: categories.value.length + 1,
      is_published: true,
    });
    newCategory.value = "";
    pushToast("Catégorie ajoutée.");
    await reload();
  } catch {
    error.value = "L'ajout de catégorie a échoué.";
  }
}

async function remove() {
  const item = removeTarget.value;
  removeTarget.value = null;
  try {
    await deleteRow("menu_items", item.id);
    pushToast("Plat supprimé.");
    await reload();
  } catch {
    error.value = "La suppression a échoué.";
  }
}

async function removeCategory() {
  const item = removeCategoryTarget.value;
  removeCategoryTarget.value = null;
  try {
    await deleteRow("menu_categories", item.id);
    pushToast("Catégorie supprimée.");
    await reload();
  } catch {
    error.value = "La catégorie n'a pas pu être retirée. Videz-la d'abord.";
  }
}

onMounted(reload);
</script>
