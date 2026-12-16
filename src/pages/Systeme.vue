<template>
  <div ref="root" class="public-page systeme">
    <section class="hero">
      <SectionHeader as="h1" motion="hero" eyebrow="Système visuel · dev uniquement" title="Titre avec un mot en *italique*" />
      <p class="public-lead">Page de contrôle réservée au développement. Elle n'existe pas en production.</p>
      <div class="public-actions">
        <Button to="/" arrow>Bouton principal</Button>
        <Button variant="ghost" href="#cartes">Bouton secondaire</Button>
        <ThemeToggle />
      </div>
    </section>

    <section class="swatches" aria-label="Tokens de couleur">
      <span v-for="token in tokens" :key="token" :style="{ background: `var(${token})` }">{{ token }}</span>
    </section>

    <section id="cartes" data-reveal-stagger class="cards">
      <Card v-for="n in 3" :key="n">
        <Eyebrow>Carte {{ n }}</Eyebrow>
        <p class="public-copy">Média en chargement (squelette).</p>
      </Card>
    </section>

    <SectionHeader eyebrow="Révélation au scroll" title="Les titres arrivent *mot* par mot" />

    <Marquee label="Pôles" :items="poles" />

    <section class="ink ink-grain" data-reveal>
      <p class="ink-wordmark"><Wordmark :text="site.name" reveal wave /></p>
      <Button variant="paper" to="/" arrow>Bouton sur encre</Button>
    </section>
  </div>
</template>

<script setup>
import { ref } from "vue";
import Button from "../components/ui/Button.vue";
import Card from "../components/ui/Card.vue";
import Eyebrow from "../components/ui/Eyebrow.vue";
import Marquee from "../components/ui/Marquee.vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import Wordmark from "../components/ui/Wordmark.vue";
import ThemeToggle from "../components/ThemeToggle.vue";
import { useReveal } from "../composables/useReveal";
import { useCursorBadge } from "../composables/useCursorBadge";
import { site } from "../config/site.js";

const root = ref(null);
useReveal(root);
useCursorBadge();

const tokens = ["--bg", "--surface-1", "--surface-2", "--text", "--text-muted", "--accent", "--accent-text", "--accent-deep", "--ink-section", "--danger", "--whatsapp"];
const poles = ["Bar", "Restaurant", "Pâtisserie", "Fast-food", "Espace de fêtes"].map((label) => ({ label }));
</script>

<style scoped>
.systeme {
  padding: 48px 0 120px;
}

.swatches {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 8px;
}

.swatches span {
  display: flex;
  align-items: flex-end;
  min-height: 88px;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 14px;
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 11px;
  mix-blend-mode: normal;
  text-shadow: 0 0 4px var(--bg);
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}

.ink {
  display: grid;
  gap: 24px;
  padding: 48px 24px;
  border-radius: var(--radius-card);
  background: var(--ink-section);
  color: var(--ink-section-text);
}

.ink-wordmark {
  position: relative;
  z-index: 1;
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2rem, 7vw, 5rem);
  font-weight: 600;
  letter-spacing: -0.045em;
  line-height: 0.9;
  overflow-wrap: anywhere;
}
</style>
