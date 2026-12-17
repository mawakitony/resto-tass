<template>
  <div class="cat-list">
    <section v-for="group in groups" :id="group.id" :key="group.id" class="cat" :aria-labelledby="`${group.id}-title`">
      <header class="cat-head">
        <p v-if="group.pole" class="cat-pole">{{ group.pole }}</p>
        <h2 :id="`${group.id}-title`" class="cat-title" tabindex="-1">{{ group.name }}</h2>
        <p class="cat-count">{{ t("menu.count", group.items.length) }}</p>
      </header>
      <ul class="cat-items" data-reveal-stagger>
        <li v-for="item in group.items" :key="item.key">
          <MenuItemCard :item="item" @open="emit('open', item)" />
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { useI18n } from "vue-i18n";
import MenuItemCard from "./MenuItemCard.vue";

defineProps({
  groups: { type: Array, default: () => [] },
});
const emit = defineEmits(["open"]);
const { t } = useI18n();
</script>

<style scoped>
.cat-list {
  display: grid;
  gap: clamp(40px, 6vw, 64px);
  padding-top: 16px;
}

.cat {
  display: grid;
  gap: 18px;
  min-width: 0;
  scroll-margin-top: calc(var(--menu-sticky-top, 76px) + 80px);
}

.cat-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 4px 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}

.cat-pole {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--accent-text);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.cat-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.75rem, 1.4rem + 1.4vw, 2.5rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.05;
}

.cat-title:focus {
  outline: none;
}

.cat-title:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 4px;
}

.cat-count {
  margin: 0;
  color: var(--ink-soft);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}

.cat-items {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cat-items > li {
  min-width: 0;
}

@media (min-width: 768px) {
  .cat-items {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}
</style>
