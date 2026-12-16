<template>
  <footer class="site-footer ink-grain">
    <div class="site-footer-top">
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
        <p v-if="settings.tagline" class="site-footer-tagline">{{ settings.tagline }}</p>
      </div>

      <div v-if="phoneHref || waHref || emailHref" class="site-footer-col">
        <p class="site-footer-title">{{ t("footer.contact") }}</p>
        <ul>
          <li v-if="phoneHref"><a :href="phoneHref">{{ phoneLabel }}</a></li>
          <li v-if="waHref"><a :href="waHref" target="_blank" rel="noopener noreferrer">{{ t("footer.whatsapp") }}</a></li>
          <li v-if="emailHref"><a :href="emailHref">{{ settings.email }}</a></li>
        </ul>
      </div>

      <div v-if="summary.length" class="site-footer-col">
        <p class="site-footer-title">{{ t("footer.hours") }}</p>
        <ul class="site-footer-hours">
          <li v-for="row in summary" :key="row.key">
            <span>{{ row.label }}</span>
            <span>{{ row.text }}</span>
          </li>
        </ul>
      </div>

      <div v-if="socialLinks.length" class="site-footer-col">
        <p class="site-footer-title">{{ t("footer.follow") }}</p>
        <div class="site-footer-social">
          <SocialLinks :links="socialLinks" pill-class="site-footer-pill" />
        </div>
      </div>
    </div>

    <p class="site-footer-name">
      <span class="sr-only">{{ site.name }}</span>
      <Wordmark :text="site.name" reveal wave />
    </p>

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
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import SocialLinks from "./SocialLinks.vue";
import Wordmark from "./ui/Wordmark.vue";
import { site } from "../config/site.js";
import { hoursSummary, parseHours } from "../lib/hours.js";
import { formatPhone, telUrl, whatsappUrl } from "../lib/whatsapp.js";
import { useSettingsStore } from "../stores";

const { t } = useI18n();
const year = new Date().getFullYear();
const settingsStore = useSettingsStore();

const settings = computed(() => settingsStore.row || {});
const phoneHref = computed(() => telUrl(settings.value.phone));
const phoneLabel = computed(() => formatPhone(settings.value.phone));
const waHref = computed(() => whatsappUrl(settings.value.whatsapp));
const emailHref = computed(() => (settings.value.email ? `mailto:${settings.value.email}` : ""));
const summary = computed(() => hoursSummary(parseHours(settings.value.opening_hours), t));
const socialLinks = computed(() =>
  (Array.isArray(settings.value.social_links) ? settings.value.social_links : []).filter((link) => /^https?:\/\//i.test(link?.url || ""))
);
</script>

<style scoped>
.site-footer {
  position: relative;
  overflow: hidden;
  margin-top: 80px;
  padding: 56px 0 24px;
  background: var(--ink-section);
  color: var(--ink-section-text);
  border-top: 1px solid var(--ink-section-edge, transparent);
}

.site-footer-top,
.site-footer-name,
.site-footer-bar {
  position: relative;
  z-index: 1;
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
}

.site-footer-top {
  display: grid;
  gap: 36px;
}

.site-footer-brand {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 16px;
}

.site-footer-logo {
  width: min(180px, 50%);
  height: auto;
  min-width: 140px;
}

.site-footer-tagline {
  max-width: 32ch;
  margin: 0;
  color: color-mix(in srgb, var(--ink-section-text) 78%, transparent);
  font-family: var(--font-serif);
  font-size: 1.2rem;
  font-style: italic;
  line-height: 1.35;
}

.site-footer-col {
  display: grid;
  align-content: start;
  gap: 12px;
  min-width: 0;
}

.site-footer-title {
  margin: 0;
  color: color-mix(in srgb, var(--ink-section-text) 70%, transparent);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.site-footer-col ul {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.site-footer-col a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: var(--ink-section-text);
  font-size: 1.05rem;
  overflow-wrap: anywhere;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--ink-section-text) 35%, transparent);
  text-underline-offset: 4px;
}

.site-footer-hours li {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  max-width: 320px;
  padding: 6px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--ink-section-text) 12%, transparent);
  font-variant-numeric: tabular-nums;
}

.site-footer-hours li span:first-child {
  color: color-mix(in srgb, var(--ink-section-text) 78%, transparent);
}

.site-footer-social {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.site-footer-social :deep(.site-footer-pill) {
  display: inline-grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 1px solid color-mix(in srgb, var(--ink-section-text) 30%, transparent);
  border-radius: 50%;
  color: var(--ink-section-text);
  text-decoration: none;
  transition: background-color 0.3s var(--ease), color 0.3s var(--ease);
}

.site-footer-social :deep(.site-footer-pill svg) {
  width: 20px;
  height: 20px;
}

.site-footer-social :deep(.site-footer-pill:hover),
.site-footer-social :deep(.site-footer-pill:focus-visible) {
  background: var(--ink-section-text);
  color: var(--ink-section);
}

.site-footer a:focus-visible {
  outline: 2px solid var(--ink-section-text);
  outline-offset: 3px;
}

.site-footer-name {
  margin-top: 48px;
  margin-bottom: 0;
  font-family: var(--font-display);
  font-size: clamp(3.25rem, 15vw, 13rem);
  font-weight: 600;
  letter-spacing: -0.05em;
  line-height: 0.85;
  overflow-wrap: anywhere;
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

@media (min-width: 768px) {
  .site-footer-top {
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 40px;
  }
}

@media (max-width: 767px) {
  .site-footer-top,
  .site-footer-name,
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
