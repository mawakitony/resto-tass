<template>
  <PageHeader title="Avis" :action="tab === 'published' && !showForm ? 'Ajouter un avis' : ''" @action="startCreate" />
  <p class="admin-help">Ajoutez uniquement de vrais avis reçus sur place ou sur Google.</p>
  <div class="item-tools" role="tablist" aria-label="Avis">
    <button type="button" class="admin-btn" :class="{ ghost: tab !== 'pending' }" role="tab" :aria-selected="tab === 'pending'" @click="tab = 'pending'">
      À valider
      <span v-if="pending.length" class="admin-count">{{ pending.length }}</span>
    </button>
    <button type="button" class="admin-btn" :class="{ ghost: tab !== 'published' }" role="tab" :aria-selected="tab === 'published'" @click="tab = 'published'">
      Publiés
    </button>
  </div>

  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />

  <form v-else-if="showForm && draft" class="admin-form" @submit.prevent="saveManual">
    <FormSection title="Avis réel">
      <FormField label="Prénom"><input v-model="draft.author" required maxlength="80" /></FormField>
      <FormField label="Note (1 à 5)"><input v-model.number="draft.rating" type="number" min="1" max="5" required /></FormField>
      <FormField label="Avis"><textarea v-model="draft.body" rows="4" required></textarea></FormField>
      <FormField label="Contexte de visite">
        <select v-model="draft.visit_context">
          <option value="">Non précisé</option>
          <option v-for="item in contexts" :key="item.value" :value="item.value">{{ item.label }}</option>
        </select>
      </FormField>
      <FormField label="Origine" hint="Uniquement un avis réellement reçu.">
        <select v-model="draft.source_type">
          <option v-for="item in sources" :key="item.value" :value="item.value">{{ item.label }}</option>
        </select>
      </FormField>
    </FormSection>
    <SaveBar :saving="saving" @cancel="closeForm" />
  </form>

  <div v-else-if="tab === 'pending'">
    <EmptyState v-if="!pending.length" title="Aucun avis à valider." />
    <div v-else class="item-list">
      <article v-for="item in pending" :key="item.id" class="item-row is-text">
        <div class="item-copy">
          <strong>{{ item.first_name }} · {{ item.rating }} / 5</strong>
          <p>{{ item.body }}</p>
        </div>
        <div class="item-actions">
          <StatusBadge label="À valider" tone="off" />
          <button type="button" class="admin-btn ghost" @click="open(item.id)">Ouvrir</button>
          <button type="button" class="admin-btn" :disabled="busyId === item.id" @click="publish(item)">Publier</button>
          <button type="button" class="admin-btn ghost" @click="refuse(item)">Refuser</button>
          <button type="button" class="admin-btn ghost" @click="askRemove(item, 'submission')">Supprimer</button>
        </div>
      </article>
    </div>
  </div>

  <div v-else>
    <EmptyState v-if="!published.length" title="Aucun avis publié." action="Ajouter un avis" @action="startCreate" />
    <div v-else class="item-list">
      <article v-for="item in published" :key="item.id" class="item-row is-text">
        <div class="item-copy">
          <strong>{{ item.author }} · {{ item.rating || "—" }} / 5</strong>
          <p>{{ item.body }}</p>
        </div>
        <div class="item-actions">
          <StatusBadge :published="item.is_published" />
          <button type="button" class="admin-btn ghost" @click="askRemove(item, 'testimonial')">Supprimer</button>
        </div>
      </article>
    </div>
  </div>

  <ConfirmDialog
    :open="Boolean(removeTarget)"
    :name="removeTarget?.name || 'cet avis'"
    detail="Cet avis sera définitivement retiré."
    @confirm="remove"
    @cancel="removeTarget = null"
  />
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import FormField from "../../components/admin/FormField.vue";
import SaveBar from "../../components/admin/SaveBar.vue";
import EmptyState from "../../components/admin/EmptyState.vue";
import StatusBadge from "../../components/admin/StatusBadge.vue";
import ConfirmDialog from "../../components/admin/ConfirmDialog.vue";
import { pushToast } from "../../components/admin/toastState";
import { deleteRow, insertRow, listRows, updateRow } from "../../lib/adminApi";
import { publishWithRollback, testimonialFromSubmission } from "../../lib/reviewPublish";
import { SOURCE_TYPES, VISIT_CONTEXTS } from "../../lib/reviews";

const router = useRouter();
const loading = ref(true);
const saving = ref(false);
const error = ref("");
const tab = ref("pending");
const submissions = ref([]);
const testimonials = ref([]);
const showForm = ref(false);
const draft = ref(null);
const busyId = ref("");
const removeTarget = ref(null);
const contexts = VISIT_CONTEXTS;
const sources = SOURCE_TYPES.filter((item) => item.value !== "site");

const pending = computed(() => submissions.value.filter((item) => item.status === "en_attente"));
const published = computed(() => testimonials.value.filter((item) => item.is_published));

async function reload() {
  loading.value = true;
  error.value = "";
  try {
    const [rows, reviews] = await Promise.all([
      listRows("review_submissions", { order: "created_at.desc" }),
      listRows("testimonials", { order: "created_at.desc" }),
    ]);
    submissions.value = rows;
    testimonials.value = reviews;
  } catch {
    error.value = "Impossible de charger les avis.";
  } finally {
    loading.value = false;
  }
}

function open(id) {
  router.push(`/admin/avis/${id}`);
}

function startCreate() {
  tab.value = "published";
  draft.value = { author: "", rating: 5, body: "", visit_context: "", source_type: "sur-place" };
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  draft.value = null;
}

async function saveManual() {
  saving.value = true;
  error.value = "";
  try {
    const rating = Number(draft.value.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("rating");
    if (String(draft.value.body || "").trim().length < 10) throw new Error("body");
    await insertRow("testimonials", {
      author: draft.value.author.trim(),
      body: draft.value.body.trim(),
      rating,
      visit_context: draft.value.visit_context || null,
      source_type: draft.value.source_type,
      source: SOURCE_TYPES.find((item) => item.value === draft.value.source_type)?.label || "",
      is_published: true,
      position: testimonials.value.length + 1,
    });
    pushToast("Avis ajouté.");
    closeForm();
    await reload();
  } catch (caught) {
    error.value =
      caught?.message === "rating" ? "La note doit être un entier de 1 à 5." :
      caught?.message === "body" ? "L'avis doit contenir au moins 10 caractères." :
      "L'enregistrement a échoué.";
  } finally {
    saving.value = false;
  }
}

async function publish(item) {
  busyId.value = item.id;
  error.value = "";
  try {
    await publishWithRollback({
      insertTestimonial: () => insertRow("testimonials", testimonialFromSubmission(item)),
      markPublished: (testimonialId) =>
        updateRow("review_submissions", item.id, { status: "publie", testimonial_id: testimonialId }),
      deleteTestimonial: (testimonialId) => deleteRow("testimonials", testimonialId),
    });
    pushToast("Avis publié.");
    await reload();
  } catch (caught) {
    error.value = caught?.message || "La publication a échoué. L'avis n'a pas été mis en ligne.";
  } finally {
    busyId.value = "";
  }
}

async function refuse(item) {
  error.value = "";
  try {
    await updateRow("review_submissions", item.id, { status: "refuse" });
    pushToast("Avis refusé.");
    await reload();
  } catch {
    error.value = "Le refus a échoué.";
  }
}

function askRemove(item, kind) {
  removeTarget.value = {
    kind,
    id: item.id,
    name: item.first_name || item.author || "cet avis",
    testimonialId: item.id,
  };
}

async function remove() {
  const target = removeTarget.value;
  removeTarget.value = null;
  if (!target) return;
  try {
    if (target.kind === "submission") {
      await deleteRow("review_submissions", target.id);
    } else {
      const linked = submissions.value.filter((item) => item.testimonial_id === target.id);
      await deleteRow("testimonials", target.id);
      for (const item of linked) {
        await updateRow("review_submissions", item.id, { status: "refuse", testimonial_id: null });
      }
    }
    pushToast("Supprimé.");
    await reload();
  } catch {
    error.value = "La suppression a échoué.";
  }
}

onMounted(reload);
</script>

<style scoped>
.admin-help {
  margin: 0 0 12px;
  color: var(--ink-soft);
}

.item-tools .admin-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
</style>
