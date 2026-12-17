<template>
  <section class="home-section past" aria-labelledby="home-past" :aria-busy="loading || undefined">
    <div class="past-copy">
      <SectionHeader id="home-past" :eyebrow="t('home.past.eyebrow')" :title="t('home.past.title')" />
      <p class="public-copy">{{ t("home.past.lead") }}</p>
      <div class="public-actions">
        <Button variant="ghost" to="/evenements" arrow>{{ t("home.past.all") }}</Button>
      </div>
    </div>
    <div v-if="loading" class="deck-sk" :class="{ 'has-nav': homeSkeleton.pastCount > 1 }" aria-hidden="true">
      <div class="deck-sk-stack"><span class="deck-sk-card sk-block"></span></div>
      <div v-if="homeSkeleton.pastCount > 1" class="deck-sk-nav"><span class="sk-block"></span><span class="sk-block"></span></div>
    </div>
    <EventDeck v-else :cards="cards" />
  </section>
</template>

<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import EventDeck from "./EventDeck.vue";
import { mediaSrc } from "../../lib/content.js";
import { formatDay } from "../../lib/hours.js";
import { homeSkeleton } from "../../lib/skeleton.js";

const props = defineProps({
  events: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
});

const { t, locale } = useI18n();

const cards = computed(() =>
  props.events.map((event) => ({
    slug: event.slug,
    title: event.title,
    date: formatDay(event.starts_at, locale.value, { weekday: null, year: "numeric" }),
    image: mediaSrc(event.cover_image || event.poster),
  }))
);
</script>

<style scoped>
.past {
  display: grid;
  gap: 24px;
  align-items: center;
}

.past-copy {
  display: grid;
  gap: 20px;
}

/* Mêmes dimensions que EventDeck (largeur, padding-top, .stack, .nav). */
.deck-sk {
  width: min(100%, 440px);
  margin-inline: auto;
  padding-top: 28px;
}

.deck-sk-stack {
  position: relative;
  min-height: 500px;
}

.deck-sk-card {
  position: absolute;
  inset: 18px 16px 0;
  width: auto;
  height: auto;
  border-radius: 28px;
}

.deck-sk-nav {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
}

.deck-sk-nav span {
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

@media (max-width: 767px) {
  .deck-sk-stack {
    min-height: 420px;
  }
}

@media (min-width: 960px) {
  .past {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 48px;
  }
}
</style>
