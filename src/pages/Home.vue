<template>
  <section class="public-page home-stub">
    <h1>{{ site.name }}</h1>
    <p v-if="dev" class="public-lead dev-placeholder">
      [À REMPLACER] Accueil construit à l'étape 3, après le choix du H1.
      <RouterLink to="/_systeme">Voir le système visuel</RouterLink>
    </p>
  </section>
</template>

<script setup>
import { RouterLink } from "vue-router";
import { site } from "../config/site.js";

const dev = import.meta.env.DEV;
</script>

<style scoped>
.home-stub {
  padding: 96px 0;
}

.home-stub h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.75rem, 6vw, 5.5rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 0.98;
}

.home-stub a {
  color: var(--accent-text);
  text-decoration: underline;
}
</style>
