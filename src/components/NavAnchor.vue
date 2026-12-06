<template>
  <RouterLink :to="to" custom v-slot="{ href, navigate }">
    <a :href="href" :aria-current="current ? 'page' : undefined" @click="onClick($event, navigate)">
      <slot />
    </a>
  </RouterLink>
</template>

<script setup>
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { isNavCurrent } from "../composables/navCurrent";

const props = defineProps({
  to: { type: [String, Object], required: true },
});

const emit = defineEmits(["navigate"]);
const route = useRoute();
const current = computed(() => isNavCurrent(route, props.to));

function onClick(event, navigate) {
  navigate(event);
  emit("navigate");
}
</script>
