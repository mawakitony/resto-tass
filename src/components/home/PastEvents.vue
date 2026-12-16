<template>
  <section class="home-section past" aria-labelledby="home-past">
    <div class="past-copy">
      <SectionHeader id="home-past" :eyebrow="t('home.past.eyebrow')" :title="t('home.past.title')" />
      <p class="public-copy">{{ t("home.past.lead") }}</p>
      <div class="public-actions">
        <Button variant="ghost" to="/evenements" arrow>{{ t("home.past.all") }}</Button>
      </div>
    </div>
    <EventDeck :cards="cards" />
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

const props = defineProps({
  events: { type: Array, default: () => [] },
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

@media (min-width: 960px) {
  .past {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 48px;
  }
}
</style>
