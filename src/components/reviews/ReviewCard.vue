<template>
  <figure class="review">
    <ReviewStars v-if="review.rating" :rating="Number(review.rating)" />
    <blockquote class="review-body">
      <p>{{ review.body }}</p>
    </blockquote>
    <figcaption class="review-author">
      <span>{{ review.author }}</span>
      <span v-if="context" class="review-meta">{{ context }}</span>
      <span v-if="month" class="review-meta">{{ month }}</span>
    </figcaption>
  </figure>
</template>

<script setup>
import { computed } from "vue";
import ReviewStars from "./ReviewStars.vue";
import { contextLabel, reviewMonth } from "../../lib/reviews.js";

const props = defineProps({
  review: { type: Object, required: true },
});

const context = computed(() => contextLabel(props.review.visit_context));
const month = computed(() => reviewMonth(props.review.created_at));
</script>

<style scoped>
.review {
  display: grid;
  align-content: space-between;
  gap: 16px;
  height: 100%;
  margin: 0;
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  background: var(--surface);
}

.review-body {
  margin: 0;
}

.review-body p {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.3rem;
  font-style: italic;
  line-height: 1.4;
}

.review-author {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  font-weight: 600;
}

.review-meta {
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  align-self: center;
}
</style>
