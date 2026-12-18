<template>
  <div ref="root" class="public-page contact-page">
    <header class="hero contact-hero">
      <SectionHeader as="h1" motion="hero" :eyebrow="t('contact.eyebrow', { name: site.name, city: site.city })" :title="t('contact.title')" />
      <p class="public-lead">{{ t("contact.lead") }}</p>
    </header>

    <section class="home-section" aria-labelledby="contact-form-title">
      <SectionHeader id="contact-form-title" :eyebrow="t('contact.formEyebrow')" :title="t('contact.formTitle')" />
      <ContactForm :whatsapp="settings.whatsapp || ''" />
    </section>

    <PracticalInfo
      v-if="showInfo"
      :settings="settings"
      :hours="hours"
      :now="now"
      show-email
      show-socials
    />
    <p v-else-if="dev" class="public-lead dev-placeholder">{{ t("contact.emptyDev") }}</p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import ContactForm from "../components/forms/ContactForm.vue";
import PracticalInfo from "../components/home/PracticalInfo.vue";
import { useReveal } from "../composables/useReveal";
import { useNow } from "../composables/useNow";
import { site } from "../config/site.js";
import { hasHours, parseHours } from "../lib/hours.js";
import { useSettingsStore } from "../stores";

const { t } = useI18n();
const root = ref(null);
const now = useNow();
const dev = import.meta.env.DEV;
useReveal(root);

const settingsStore = useSettingsStore();
onMounted(() => settingsStore.load());

const settings = computed(() => settingsStore.row || {});
const hours = computed(() => parseHours(settings.value.opening_hours));
const showInfo = computed(() =>
  Boolean(
    settings.value.address ||
      settings.value.phone ||
      settings.value.whatsapp ||
      settings.value.email ||
      settings.value.maps_url ||
      hasHours(hours.value)
  )
);

useHead({
  title: computed(() => t("contact.metaTitle", { name: site.name, city: site.city })),
  meta: [{ name: "description", content: computed(() => t("contact.metaDescription", { name: site.name, city: site.city })) }],
});
</script>

<style scoped>
.contact-page {
  gap: clamp(40px, 7vw, 72px);
  padding: clamp(24px, 6vw, 72px) 0 40px;
}

.contact-hero {
  display: grid;
  gap: 16px;
}
</style>
