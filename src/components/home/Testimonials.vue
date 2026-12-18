<template>
  <section class="home-section reviews-home" :aria-labelledby="hasReviews ? 'home-testimonials' : 'home-review-invite'">
    <template v-if="!ready">
      <div class="reviews-skel" aria-hidden="true"></div>
    </template>

    <template v-else-if="hasReviews">
      <SectionHeader id="home-testimonials" :eyebrow="t('home.testimonials.eyebrow')" :title="t('home.testimonials.title')" />
      <p class="reviews-score">{{ stats.label }}</p>
      <div
        ref="track"
        class="review-carousel"
        tabindex="0"
        role="region"
        :aria-label="t('home.testimonials.carousel')"
        @keydown="onKey"
      >
        <ul class="review-track">
          <li v-for="review in items" :key="review.id || review.slug">
            <ReviewCard :review="review" />
          </li>
        </ul>
      </div>
      <div class="review-nav">
        <button type="button" class="review-arrow" :aria-label="t('home.testimonials.prev')" @click="scrollBy(-1)">‹</button>
        <button type="button" class="review-arrow" :aria-label="t('home.testimonials.next')" @click="scrollBy(1)">›</button>
      </div>
      <div class="public-actions">
        <Button to="/avis" arrow>{{ t("home.testimonials.leave") }}</Button>
        <Button v-if="googleUrl" :href="googleUrl" external variant="ghost">{{ t("home.testimonials.google") }}</Button>
      </div>
    </template>

    <template v-else>
      <h2 id="home-review-invite" class="reviews-invite-title">{{ t("home.testimonials.invite") }}</h2>
      <div class="public-actions">
        <Button to="/avis" arrow>{{ t("home.testimonials.leave") }}</Button>
        <Button v-if="googleUrl" :href="googleUrl" external variant="ghost">{{ t("home.testimonials.google") }}</Button>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import SectionHeader from "../ui/SectionHeader.vue";
import Button from "../ui/Button.vue";
import ReviewCard from "../reviews/ReviewCard.vue";
import { googleReviewsUrl, reviewStats } from "../../lib/reviews.js";

const props = defineProps({
  items: { type: Array, default: () => [] },
  ready: { type: Boolean, default: false },
  googleUrl: { type: String, default: "" },
});

const { t } = useI18n();
const track = ref(null);
const hasReviews = computed(() => props.items.length > 0);
const stats = computed(() => reviewStats(props.items));
const googleUrl = computed(() => googleReviewsUrl(props.googleUrl));

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollBy(direction) {
  const node = track.value;
  if (!node) return;
  const card = node.querySelector("li");
  const step = card ? card.getBoundingClientRect().width + 16 : node.clientWidth;
  node.scrollBy({ left: direction * step, behavior: reducedMotion() ? "auto" : "smooth" });
}

function onKey(event) {
  if (event.key === "ArrowRight") {
    event.preventDefault();
    scrollBy(1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    scrollBy(-1);
  }
}
</script>

<style scoped>
.reviews-home {
  display: grid;
  gap: 20px;
}

.reviews-score,
.reviews-invite-title {
  margin: 0;
}

.reviews-score {
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 14px;
  letter-spacing: 0.04em;
}

.reviews-invite-title {
  max-width: 18ch;
  font-family: var(--font-display);
  font-size: clamp(1.8rem, 4vw, 2.6rem);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.03em;
}

.reviews-skel {
  min-height: 168px;
  border-radius: var(--radius-card);
  background: color-mix(in srgb, var(--line) 55%, transparent);
}

.review-carousel {
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 2px;
  -webkit-overflow-scrolling: touch;
  outline-offset: 4px;
}

.review-track {
  display: flex;
  gap: 16px;
  margin: 0;
  padding: 0 0 8px;
  list-style: none;
}

.review-track li {
  flex: 0 0 min(100%, 320px);
  scroll-snap-align: start;
}

.review-nav {
  display: flex;
  gap: 8px;
}

.review-arrow {
  width: 44px;
  height: 44px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  font-size: 1.4rem;
  line-height: 1;
  cursor: pointer;
}

@media (min-width: 768px) {
  .review-track li {
    flex-basis: min(42%, 360px);
  }
}
</style>
