<template>
  <footer class="site-footer ink-grain">
    <div class="site-footer-brand">
      <!-- Footer toujours sur encre : logo traits clairs -->
      <img
        class="site-footer-logo"
        src="/logo-bar-resto-dark.png"
        width="200"
        height="220"
        :alt="site.name"
        loading="lazy"
        decoding="async"
      />
      <p class="site-footer-name">{{ site.name }}</p>
    </div>
    <div class="site-footer-bar">
      <span>{{ t("footer.copyright", { year, name: site.name }) }}</span>
      <div>
        <RouterLink to="/mentions-legales">{{ t("footer.legal") }}</RouterLink>
        <RouterLink to="/politique-de-confidentialite">{{ t("footer.privacy") }}</RouterLink>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { site } from "../config/site.js";

const { t } = useI18n();
const year = new Date().getFullYear();
</script>

<style scoped>
.site-footer {
  position: relative;
  overflow: hidden;
  margin-top: 80px;
  padding: 48px 0 24px;
  background: var(--ink-section);
  color: var(--ink-section-text);
  border-top: 1px solid var(--ink-section-edge, transparent);
}

.site-footer-brand,
.site-footer-bar {
  position: relative;
  z-index: 1;
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
}

.site-footer-brand {
  display: grid;
  justify-items: start;
  gap: 16px;
}

.site-footer-logo {
  width: min(200px, 55vw);
  height: auto;
  min-width: 160px;
}

.site-footer-name {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 8vw, 5.5rem);
  font-weight: 600;
  letter-spacing: -0.045em;
  line-height: 0.9;
}

.site-footer-bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid color-mix(in srgb, var(--ink-section-text) 16%, transparent);
  color: color-mix(in srgb, var(--ink-section-text) 72%, transparent);
  font-size: 0.95rem;
}

.site-footer-bar div {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
}

.site-footer-bar a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--ink-section-text);
}

@media (max-width: 767px) {
  .site-footer-brand,
  .site-footer-bar {
    width: min(1180px, calc(100% - 40px));
  }

  .site-footer-bar {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    font-family: var(--font-mono);
    font-size: 12px;
  }
}
</style>
