<template>
  <div class="public-page reservation-page">
    <header class="hero">
      <SectionHeader as="h1" motion="hero" :eyebrow="site.name" :title="heading" />
      <p class="public-lead">{{ lead }}</p>
    </header>
    <ReservationForm
      :mode="mode"
      :whatsapp="settings.whatsapp || ''"
      :packages="packagesStore.items"
      :event-types="eventTypes"
      :event="eventPrefill"
      :prefill-date="prefillDate"
      :prefill-time="prefillTime"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import ReservationForm from "../components/forms/ReservationForm.vue";
import { site } from "../config/site.js";
import { formatDay, formatTimeOf, zonedNow } from "../lib/hours.js";
import { useEventsStore, usePackagesStore, usePolesStore, useSettingsStore } from "../stores";

const { t, locale } = useI18n();
const route = useRoute();

const settingsStore = useSettingsStore();
const eventsStore = useEventsStore();
const packagesStore = usePackagesStore();
const polesStore = usePolesStore();

function loadForQuery() {
  /* Formulaire table : settings suffit. Événement / devis chargent le reste à la demande. */
  settingsStore.load();
  if (String(route.query.evenement || "").trim()) eventsStore.load();
  if (route.query.type === "espace-de-fetes" || route.query.formule) {
    packagesStore.load();
    polesStore.load();
  }
}

onMounted(loadForQuery);
watch(() => route.query, loadForQuery);

const settings = computed(() => settingsStore.row || {});
const eventSlug = computed(() => String(route.query.evenement || "").trim());
const event = computed(() => eventsStore.items.find((item) => item.slug === eventSlug.value) || null);

const mode = computed(() => {
  if (event.value) return "evenement";
  if (route.query.type === "espace-de-fetes") return "espace-de-fetes";
  return "table";
});

const heading = computed(() => {
  if (mode.value === "evenement") return t("reservation.titleEvent");
  if (mode.value === "espace-de-fetes") return t("reservation.titleVenue");
  return t("reservation.titleTable");
});

const lead = computed(() => t("reservation.lead"));

const prefillDate = computed(() => {
  if (!event.value?.starts_at) return "";
  return zonedNow(Date.parse(event.value.starts_at)).date;
});
const prefillTime = computed(() => {
  if (!event.value?.starts_at) return "";
  const { minutes } = zonedNow(Date.parse(event.value.starts_at));
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
});

const eventPrefill = computed(() => {
  if (!event.value) return null;
  return {
    id: event.value.id,
    title: event.value.title,
    dateLabel: `${formatDay(event.value.starts_at, locale.value, { year: "numeric" })} · ${formatTimeOf(event.value.starts_at)}`,
  };
});

const eventTypes = computed(() => {
  const venue = polesStore.items.find((pole) => pole.kind === "espace-de-fetes");
  return Array.isArray(venue?.event_types) ? venue.event_types : [];
});

useHead({
  title: computed(() => t("reservation.metaTitle", { name: site.name, city: site.city })),
  meta: [{ name: "description", content: computed(() => t("reservation.metaDescription", { city: site.city })) }],
});
</script>

<style scoped>
.reservation-page {
  gap: 28px;
  padding: clamp(24px, 6vw, 72px) 0 40px;
}
</style>
