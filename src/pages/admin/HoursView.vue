<template>
  <PageHeader title="Horaires" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <form v-else class="admin-form" @submit.prevent="save">
    <FormSection title="Aperçu de la pastille">
      <p class="open-pill" :class="preview.open ? 'is-open' : 'is-closed'">{{ preview.label }}</p>
    </FormSection>
    <FormSection v-for="day in days" :key="day.key" :title="day.label">
      <div v-for="(range, index) in week[day.key]" :key="index" class="hours-range">
        <input v-model="range.open" type="time" required :aria-label="`Ouverture ${day.label}`" />
        <input v-model="range.close" type="time" required :aria-label="`Fermeture ${day.label}`" />
        <button type="button" class="admin-btn ghost" @click="week[day.key].splice(index, 1)">Retirer</button>
      </div>
      <p v-if="!week[day.key].length" class="field-meta">Fermé ce jour.</p>
      <button type="button" class="admin-btn ghost" @click="week[day.key].push({ open: '11:00', close: '23:00' })">Ajouter une plage</button>
    </FormSection>
    <FormSection title="Fermetures exceptionnelles">
      <div v-for="(item, index) in exceptions" :key="index" class="admin-panel">
        <FormField label="Date"><input v-model="item.date" type="date" required /></FormField>
        <label class="check"><input v-model="item.closed" type="checkbox" /> Fermé toute la journée</label>
        <FormField label="Libellé"><input v-model="item.label" placeholder="Jour férié" /></FormField>
        <div v-if="!item.closed">
          <div v-for="(range, rIndex) in item.ranges" :key="rIndex" class="hours-range">
            <input v-model="range.open" type="time" required aria-label="Ouverture exceptionnelle" />
            <input v-model="range.close" type="time" required aria-label="Fermeture exceptionnelle" />
            <button type="button" class="admin-btn ghost" @click="item.ranges.splice(rIndex, 1)">Retirer</button>
          </div>
          <button type="button" class="admin-btn ghost" @click="item.ranges.push({ open: '11:00', close: '23:00' })">Ajouter une plage</button>
        </div>
        <button type="button" class="admin-btn ghost" @click="exceptions.splice(index, 1)">Supprimer cette date</button>
      </div>
      <button type="button" class="admin-btn ghost" @click="exceptions.push({ date: '', closed: true, ranges: [], label: '' })">
        Ajouter une fermeture
      </button>
    </FormSection>
    <SaveBar :saving="saving" @cancel="load" />
  </form>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import FormField from "../../components/admin/FormField.vue";
import SaveBar from "../../components/admin/SaveBar.vue";
import { pushToast } from "../../components/admin/toastState";
import { listRows, updateRow } from "../../lib/adminApi";
import { DAY_KEYS, WEEK_DAYS_FR, formatOpenLabel, openStatus, parseHours } from "../../lib/hours.js";
import { useNow } from "../../composables/useNow";

const { t } = useI18n();
const now = useNow();
const loading = ref(true);
const saving = ref(false);
const error = ref("");
const rowId = ref("");
const week = reactive(Object.fromEntries(DAY_KEYS.map((key) => [key, []])));
const exceptions = ref([]);
const days = DAY_KEYS.map((key) => ({ key, label: WEEK_DAYS_FR[key] }));

const preview = computed(() => {
  const parsed = parseHours({ week, exceptions: exceptions.value });
  const status = openStatus(parsed, now.value);
  return { open: Boolean(status?.open), label: formatOpenLabel(status, t) || "Horaires incomplets" };
});

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const rows = await listRows("settings");
    const row = rows[0];
    rowId.value = row.id;
    const raw = row.opening_hours || {};
    for (const key of DAY_KEYS) {
      week[key] = (raw.week?.[key] || []).map((range) => ({ open: range.open, close: range.close }));
    }
    exceptions.value = (raw.exceptions || []).map((item) => ({
      date: item.date,
      closed: Boolean(item.closed),
      label: item.label || "",
      ranges: (item.ranges || []).map((range) => ({ open: range.open, close: range.close })),
    }));
  } catch {
    error.value = "Impossible de charger les horaires.";
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  error.value = "";
  try {
    await updateRow("settings", rowId.value, {
      opening_hours: {
        week: Object.fromEntries(DAY_KEYS.map((key) => [key, week[key]])),
        exceptions: exceptions.value.filter((item) => item.date),
      },
    });
    pushToast("Horaires enregistrés.");
  } catch {
    error.value = "L'enregistrement des horaires a échoué.";
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>
