<template>
  <section class="public-page hero placeholder">
    <SectionHeader as="h1" motion="hero" :eyebrow="site.name" :title="title" />
    <p class="public-lead">{{ note }}</p>
    <p v-if="dev" class="public-lead dev-placeholder">[À REMPLACER] Page construite dans une prochaine étape (brief §7).</p>
    <div class="public-actions">
      <Button v-if="waHref" :href="waHref" external arrow>{{ t("pages.whatsapp") }}</Button>
      <Button to="/" variant="ghost">{{ t("pages.back") }}</Button>
    </div>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import Button from "../components/ui/Button.vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import { site } from "../config/site.js";
import { whatsappUrl } from "../lib/whatsapp.js";
import { useSettingsStore } from "../stores";

const { t } = useI18n();
const route = useRoute();
const settingsStore = useSettingsStore();
const dev = import.meta.env.DEV;

const notFound = computed(() => route.name === "not-found");
const title = computed(() => t(route.meta.titleKey || "pages.notFound"));
const note = computed(() => (notFound.value ? t("pages.notFoundNote") : t("pages.soon")));
const waHref = computed(() => whatsappUrl(settingsStore.row?.whatsapp));

const description = computed(() => {
  if (notFound.value) return t("pages.notFoundDescription", { name: site.name });
  if (route.name === "confidentialite") return t("pages.privacyDescription", { name: site.name, city: site.city });
  return t("pages.legalDescription", { name: site.name, city: site.city });
});

useHead({
  title: computed(() => `${title.value} · ${site.name}`),
  meta: computed(() => {
    const tags = [{ name: "description", content: description.value }];
    if (notFound.value) tags.push({ name: "robots", content: "noindex" });
    return tags;
  }),
});
</script>

<style scoped>
.placeholder {
  gap: 24px;
  padding: clamp(32px, 8vw, 96px) 0 48px;
}
</style>
