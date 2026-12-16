<template>
  <section class="home-section" aria-labelledby="home-testimonials">
    <SectionHeader id="home-testimonials" :eyebrow="t('home.testimonials.eyebrow')" :title="t('home.testimonials.title')" />
    <ul class="reviews" data-reveal-stagger>
      <li v-for="review in items" :key="review.id || review.slug">
        <figure class="review">
          <p v-if="review.rating" class="review-stars" role="img" :aria-label="t('home.testimonials.rating', { rating: review.rating })">
            <svg v-for="n in 5" :key="n" viewBox="0 0 24 24" :class="{ 'is-on': n <= review.rating }" aria-hidden="true">
              <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z" fill="currentColor" />
            </svg>
          </p>
          <blockquote class="review-body">
            <p>{{ review.body }}</p>
          </blockquote>
          <figcaption class="review-author">
            <span>{{ review.author }}</span>
            <span v-if="review.source" class="review-source">{{ review.source }}</span>
          </figcaption>
        </figure>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { useI18n } from "vue-i18n";
import SectionHeader from "../ui/SectionHeader.vue";

defineProps({
  items: { type: Array, default: () => [] },
});

const { t } = useI18n();
</script>

<style scoped>
.reviews {
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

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

.review-source {
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  align-self: center;
}

@media (min-width: 768px) {
  .reviews {
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  }
}
</style>
