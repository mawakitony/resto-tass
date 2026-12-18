<template>
  <p class="review-stars" role="img" :aria-label="label">
    <svg v-for="n in 5" :key="n" viewBox="0 0 24 24" :class="{ 'is-on': n <= rating }" aria-hidden="true">
      <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z" fill="currentColor" />
    </svg>
  </p>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  rating: { type: Number, default: 0 },
});

const { t } = useI18n();
const label = computed(() => t("reviews.stars", { rating: props.rating }));
</script>

<style scoped>
.review-stars {
  display: flex;
  gap: 2px;
  margin: 0;
  color: var(--line-strong);
}

.review-stars svg {
  width: 18px;
  height: 18px;
}

.review-stars .is-on {
  color: var(--accent);
}
</style>
