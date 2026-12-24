<template>
  <div ref="root" class="public-page reviews-page">
    <header class="hero">
      <SectionHeader as="h1" motion="hero" :eyebrow="t('reviews.eyebrow', { name: site.name, city: site.city })" :title="t('reviews.title')" />
      <p class="public-lead">{{ t("reviews.lead") }}</p>
      <p v-if="stats.label" class="reviews-score">{{ stats.label }}</p>
      <div v-if="googleUrl" class="public-actions">
        <Button :href="googleUrl" external variant="ghost">{{ t("home.testimonials.google") }}</Button>
      </div>
    </header>

    <section class="home-section" aria-labelledby="reviews-list-title">
      <SectionHeader id="reviews-list-title" :eyebrow="t('reviews.listEyebrow')" :title="t('reviews.listTitle')" />
      <div v-if="contexts.length" class="review-filters" role="group" :aria-label="t('reviews.filterLabel')">
        <button type="button" class="review-filter" :aria-pressed="filter === ''" @click="filter = ''">{{ t("reviews.filterAll") }}</button>
        <button
          v-for="item in contexts"
          :key="item.value"
          type="button"
          class="review-filter"
          :aria-pressed="filter === item.value"
          @click="filter = item.value"
        >
          {{ item.label }}
        </button>
      </div>
      <div class="review-list-slot">
      <p v-if="!ready" class="public-note">{{ t("reviews.loading") }}</p>
      <p v-else-if="!visible.length" class="public-note">{{ t("reviews.empty") }}</p>
      <ul v-else class="review-list">
        <li v-for="review in visible" :key="review.id || review.slug">
          <ReviewCard :review="review" />
        </li>
      </ul>
      </div>
    </section>

    <section class="home-section" aria-labelledby="reviews-form-title">
      <SectionHeader id="reviews-form-title" :eyebrow="t('reviews.formEyebrow')" :title="t('reviews.formTitle')" />
      <ReviewForm />
    </section>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import Button from "../components/ui/Button.vue";
import ReviewCard from "../components/reviews/ReviewCard.vue";
import { useReveal } from "../composables/useReveal";
import { site } from "../config/site.js";
import { googleReviewsUrl, reviewStats, VISIT_CONTEXTS } from "../lib/reviews.js";
import { isSettled, useSettingsStore, useTestimonialsStore } from "../stores";

const ReviewForm = defineAsyncComponent(() => import("../components/forms/ReviewForm.vue"));

const { t } = useI18n();
const root = ref(null);
const filter = ref("");
useReveal(root);

const settingsStore = useSettingsStore();
const testimonialsStore = useTestimonialsStore();

onMounted(() => {
  settingsStore.load();
  testimonialsStore.load();
});

const ready = computed(() => isSettled(testimonialsStore));
const items = computed(() => testimonialsStore.items);
const stats = computed(() => reviewStats(items.value));
const googleUrl = computed(() => googleReviewsUrl(settingsStore.row?.google_reviews_url));
const contexts = computed(() =>
  VISIT_CONTEXTS.filter((item) => items.value.some((review) => review.visit_context === item.value))
);
const visible = computed(() =>
  filter.value ? items.value.filter((review) => review.visit_context === filter.value) : items.value
);

useHead({
  title: computed(() => t("reviews.metaTitle", { name: site.name, city: site.city })),
  meta: [{ name: "description", content: computed(() => t("reviews.metaDescription", { name: site.name, city: site.city })) }],
});
</script>

<style scoped>
.reviews-page {
  gap: clamp(40px, 7vw, 72px);
  padding: clamp(24px, 6vw, 72px) 0 40px;
}

.reviews-score {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 14px;
}

.review-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0;
}

.review-filter {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  cursor: pointer;
}

.review-filter[aria-pressed="true"] {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-contrast);
}

.review-list-slot {
  min-height: 72px;
}

.review-list {
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 768px) {
  .review-list {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  }
}
</style>
