<template>
  <form class="public-form reservation-form" novalidate @submit.prevent="onSubmit">
    <p class="hp" aria-hidden="true">
      <label>Site web<input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" /></label>
    </p>

    <label>
      {{ t("reservation.name") }}
      <input v-model="form.name" name="name" type="text" autocomplete="name" required maxlength="120" />
    </label>
    <label>
      {{ t("reservation.phone") }}
      <input v-model="form.phone" name="phone" type="tel" autocomplete="tel" required maxlength="30" />
    </label>
    <label>
      {{ t("reservation.email") }}
      <input v-model="form.email" name="email" type="email" autocomplete="email" maxlength="160" />
    </label>
    <label>
      {{ t("reservation.date") }}
      <input v-model="form.requested_date" name="requested_date" type="date" required />
    </label>
    <label v-if="mode !== 'espace-de-fetes'">
      {{ t("reservation.time") }}
      <input v-model="form.requested_time" name="requested_time" type="time" />
    </label>
    <label>
      {{ mode === "espace-de-fetes" ? t("reservation.guests") : t("reservation.party") }}
      <input v-model.number="form.party_size" name="party_size" type="number" min="1" max="5000" required />
    </label>

    <label v-if="mode === 'espace-de-fetes'">
      {{ t("reservation.eventType") }}
      <select v-model="form.event_type" name="event_type" required>
        <option value="">{{ t("reservation.eventTypePlaceholder") }}</option>
        <option v-for="item in eventTypes" :key="item" :value="item">{{ item }}</option>
      </select>
    </label>
    <label v-if="mode === 'espace-de-fetes'">
      {{ t("reservation.package") }}
      <select v-model="form.package_id" name="package_id">
        <option value="">{{ t("reservation.packageNone") }}</option>
        <option v-for="item in packages" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </label>
    <label v-if="mode === 'espace-de-fetes'">
      {{ t("reservation.budget") }}
      <input v-model="form.budget" name="budget" type="text" maxlength="120" :placeholder="t('reservation.budgetHint')" />
    </label>

    <p v-if="eventLabel" class="public-note reservation-event">{{ eventLabel }}</p>

    <label>
      {{ t("reservation.message") }}
      <textarea v-model="form.message" name="message" maxlength="4000" rows="4"></textarea>
    </label>

    <p v-if="error" class="public-note error" role="alert">{{ error }}</p>
    <p v-if="done" class="public-note success" role="status">{{ t("reservation.success") }}</p>

    <div class="public-actions">
      <Button type="submit" arrow :disabled="sending || done">{{ sending ? t("reservation.sending") : t("reservation.submit") }}</Button>
      <Button v-if="waHref" :href="waHref" external variant="ghost">{{ t("reservation.whatsapp") }}</Button>
    </div>
    <p class="public-note">{{ t("reservation.disclaimer") }}</p>
  </form>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import { submitReservation } from "../../lib/reservation.js";
import { whatsappUrl } from "../../lib/whatsapp.js";

const props = defineProps({
  mode: { type: String, default: "table" },
  whatsapp: { type: String, default: "" },
  packages: { type: Array, default: () => [] },
  eventTypes: { type: Array, default: () => [] },
  event: { type: Object, default: null },
  packageId: { type: String, default: "" },
  prefillDate: { type: String, default: "" },
  prefillTime: { type: String, default: "" },
});

const { t } = useI18n();
const sending = ref(false);
const done = ref(false);
const error = ref("");

const form = reactive({
  website: "",
  name: "",
  phone: "",
  email: "",
  requested_date: props.prefillDate || "",
  requested_time: props.prefillTime || "",
  party_size: props.mode === "espace-de-fetes" ? 40 : 2,
  event_type: "",
  package_id: props.packageId || "",
  budget: "",
  message: "",
});

watch(
  () => [props.prefillDate, props.prefillTime, props.packageId, props.mode],
  () => {
    if (props.prefillDate) form.requested_date = props.prefillDate;
    if (props.prefillTime) form.requested_time = props.prefillTime;
    if (props.packageId) form.package_id = props.packageId;
  }
);

const eventLabel = computed(() => {
  if (!props.event) return "";
  return t("reservation.eventPrefill", { title: props.event.title, date: props.event.dateLabel || "" });
});

const waHref = computed(() => {
  if (!props.whatsapp) return "";
  const bits = [
    props.mode === "espace-de-fetes" ? t("reservation.waVenue") : t("reservation.waTable"),
    form.name && `${t("reservation.name")} : ${form.name}`,
    form.phone && `${t("reservation.phone")} : ${form.phone}`,
    form.requested_date && `${t("reservation.date")} : ${form.requested_date}`,
    form.party_size && `${t("reservation.party")} : ${form.party_size}`,
    props.event && `${props.event.title}${props.event.dateLabel ? ` (${props.event.dateLabel})` : ""}`,
    form.event_type && `${t("reservation.eventType")} : ${form.event_type}`,
    form.message,
  ].filter(Boolean);
  return whatsappUrl(props.whatsapp, bits.join("\n"));
});

async function onSubmit() {
  error.value = "";
  sending.value = true;
  try {
    const result = await submitReservation({
      type: props.mode,
      website: form.website,
      name: form.name,
      phone: form.phone,
      email: form.email,
      requested_date: form.requested_date,
      requested_time: form.requested_time,
      party_size: Number(form.party_size),
      package_id: form.package_id || null,
      event_id: props.event?.id || null,
      event_type: form.event_type,
      budget: form.budget,
      message: form.message,
    });
    if (result.ok) {
      done.value = true;
      return;
    }
    if (result.error === "rate") error.value = t("reservation.errorRate");
    else if (result.error === "config") error.value = t("reservation.errorConfig");
    else if (result.error === "validation") {
      if (result.fields.includes("email")) error.value = t("reservation.errorEmail");
      else if (result.fields.includes("name")) error.value = t("reservation.errorName");
      else if (result.fields.includes("party_size")) error.value = t("reservation.errorParty");
      else if (result.fields.includes("message")) error.value = t("reservation.errorMessage");
      else error.value = result.message || t("reservation.errorValidation");
    }
    else error.value = t("reservation.errorGeneric");
  } catch {
    error.value = t("reservation.errorGeneric");
  } finally {
    sending.value = false;
  }
}
</script>

<style scoped>
.reservation-form {
  position: relative;
  max-width: 36rem;
}

.reservation-event {
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: color-mix(in srgb, var(--accent) 8%, var(--paper));
}
</style>
