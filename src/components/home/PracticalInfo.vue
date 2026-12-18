<template>
  <section id="infos" class="home-section" aria-labelledby="home-info">
    <SectionHeader id="home-info" :eyebrow="t('home.info.eyebrow')" :title="t('home.info.title')" />
    <div class="info" :class="{ 'has-map': embedUrl }">
      <div class="info-details">
        <div v-if="settings.address || settings.neighborhood" class="info-block">
          <Eyebrow>{{ t("home.info.address") }}</Eyebrow>
          <address class="info-address">
            <span v-if="settings.neighborhood">{{ settings.neighborhood }}</span>
            <span v-if="settings.address">{{ settings.address }}</span>
          </address>
        </div>

        <div v-if="phoneHref || waHref || (showEmail && emailHref)" class="info-block">
          <Eyebrow>{{ t("home.info.contact") }}</Eyebrow>
          <ul class="info-links">
            <li v-if="phoneHref">
              <a :href="phoneHref">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg>
                {{ t("home.info.call", { phone: phoneLabel }) }}
              </a>
            </li>
            <li v-if="waHref">
              <a :href="waHref" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.9L3.5 20.5l4.2-1.1A8.5 8.5 0 1 0 12 3.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg>
                {{ t("home.info.whatsapp") }}
              </a>
            </li>
            <li v-if="showEmail && emailHref">
              <a :href="emailHref">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.6" /></svg>
                {{ settings.email }}
              </a>
            </li>
          </ul>
        </div>

        <div v-if="showSocials && socialLinks.length" class="info-block">
          <Eyebrow>{{ t("footer.follow") }}</Eyebrow>
          <div class="info-social">
            <SocialLinks :links="socialLinks" />
          </div>
        </div>

        <div v-if="week.length" class="info-block">
          <Eyebrow>{{ t("home.info.hours") }}</Eyebrow>
          <table class="week">
            <tbody>
              <tr v-for="day in week" :key="day.key" :class="{ 'is-today': day.isToday }" :aria-current="day.isToday ? 'date' : undefined">
                <th scope="row">
                  {{ day.label }}
                  <span v-if="day.isToday" class="week-today">{{ t("home.info.today") }}</span>
                </th>
                <td>
                  {{ day.text }}
                  <span v-if="day.note" class="week-note">{{ day.note }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="directionsUrl" class="public-actions">
          <Button :href="directionsUrl" external arrow>{{ t("home.info.directions") }}</Button>
        </div>
      </div>

      <div v-if="embedUrl" class="map">
        <iframe
          v-if="mapLoaded"
          :src="embedUrl"
          :title="t('home.info.mapTitle', { name: site.name })"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
          allowfullscreen
        ></iframe>
        <button v-else type="button" class="map-facade" @click="mapLoaded = true">
          <span class="map-pin" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" fill="currentColor" /><circle cx="12" cy="10" r="2.4" /></svg>
          </span>
          <span class="map-cta">{{ t("home.info.showMap") }}</span>
          <span class="map-note">{{ t("home.info.mapNote") }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import Button from "../ui/Button.vue";
import Eyebrow from "../ui/Eyebrow.vue";
import SectionHeader from "../ui/SectionHeader.vue";
import SocialLinks from "../SocialLinks.vue";
import { site } from "../../config/site.js";
import { hasHours, weekSchedule } from "../../lib/hours.js";
import { formatPhone, telUrl, whatsappUrl } from "../../lib/whatsapp.js";

const props = defineProps({
  settings: { type: Object, required: true },
  hours: { type: Object, default: null },
  now: { type: Number, required: true },
  showEmail: { type: Boolean, default: false },
  showSocials: { type: Boolean, default: false },
});

const { t } = useI18n();
const mapLoaded = ref(false);

const phoneHref = computed(() => telUrl(props.settings.phone));
const phoneLabel = computed(() => formatPhone(props.settings.phone));
const waHref = computed(() => whatsappUrl(props.settings.whatsapp));
const emailHref = computed(() => (props.settings.email ? `mailto:${props.settings.email}` : ""));
const socialLinks = computed(() =>
  (Array.isArray(props.settings.social_links) ? props.settings.social_links : []).filter((link) => /^https?:\/\//i.test(link?.url || ""))
);
const week = computed(() => (hasHours(props.hours) ? weekSchedule(props.hours, props.now, t) : []));
const coords = computed(() => {
  const lat = Number(props.settings.latitude);
  const lng = Number(props.settings.longitude);
  return props.settings.latitude != null && props.settings.longitude != null && Number.isFinite(lat) && Number.isFinite(lng) ? `${lat},${lng}` : "";
});
const query = computed(() => {
  if (coords.value) return coords.value;
  const parts = [props.settings.address, props.settings.neighborhood].filter(Boolean);
  return parts.length ? `${parts.join(", ")}, ${site.city}` : "";
});
const embedUrl = computed(() => (query.value ? `https://maps.google.com/maps?q=${encodeURIComponent(query.value)}&z=16&output=embed` : ""));
const directionsUrl = computed(() => {
  if (query.value) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query.value)}`;
  return props.settings.maps_url || "";
});
</script>

<style scoped>
.info {
  display: grid;
  gap: 24px;
}

.info-details {
  display: grid;
  align-content: start;
  gap: 28px;
}

.info-block {
  display: grid;
  gap: 10px;
}

.info-address {
  display: grid;
  gap: 2px;
  font-size: var(--text-lead);
  font-style: normal;
  line-height: 1.4;
}

.info-links {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.info-links a {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  color: var(--ink);
  font-size: var(--text-body);
  text-decoration: underline;
  text-decoration-color: var(--line-strong);
  text-underline-offset: 4px;
}

.info-links svg {
  flex: none;
  width: 20px;
  height: 20px;
  color: var(--accent-text);
}

.info-social {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.info-social :deep(a) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  color: var(--ink);
}

.info-social :deep(svg) {
  width: 18px;
  height: 18px;
}

.week {
  width: 100%;
  max-width: 460px;
  border-collapse: collapse;
  font-size: 1.02rem;
}

.week th,
.week td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  vertical-align: top;
}

.week th {
  font-weight: 400;
}

.week td {
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.week tr.is-today th,
.week tr.is-today td {
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: var(--ink);
  font-weight: 600;
}

.week tr.is-today th {
  border-radius: 12px 0 0 12px;
}

.week tr.is-today td {
  border-radius: 0 12px 12px 0;
}

.week-today {
  margin-left: 6px;
  color: var(--accent-text);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.week-note {
  display: block;
  color: var(--ink-soft);
  font-size: 0.9rem;
  font-weight: 400;
}

.map {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  background: var(--surface-2);
}

.map iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}

.map-facade {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 10px;
  width: 100%;
  height: 100%;
  padding: 24px;
  border: 0;
  background:
    linear-gradient(28deg, transparent 47%, color-mix(in srgb, var(--paper) 75%, transparent) 47% 53%, transparent 53%) 0 0 / 220px 160px,
    linear-gradient(-62deg, transparent 46%, color-mix(in srgb, var(--paper) 60%, transparent) 46% 54%, transparent 54%) 0 0 / 180px 140px,
    linear-gradient(90deg, color-mix(in srgb, var(--ink) 5%, transparent) 1px, transparent 1px) 0 0 / 40px 40px,
    linear-gradient(0deg, color-mix(in srgb, var(--ink) 5%, transparent) 1px, transparent 1px) 0 0 / 40px 40px,
    var(--surface-2);
  color: var(--ink);
  font: inherit;
  cursor: pointer;
}

.map-facade:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: -4px;
}

.map-pin {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 12px 28px color-mix(in srgb, var(--accent) 35%, transparent);
}

.map-pin svg {
  width: 34px;
  height: 34px;
  color: var(--accent-contrast);
}

.map-pin svg circle {
  fill: var(--accent);
}

.map-cta {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 20px;
  border-radius: var(--radius-pill);
  background: var(--ink);
  color: var(--paper);
  font-weight: 600;
}

.map-note {
  max-width: 28ch;
  color: var(--ink-soft);
  font-size: 0.92rem;
  text-align: center;
}

@media (min-width: 960px) {
  .info.has-map {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    gap: 48px;
  }

  .map {
    aspect-ratio: auto;
    min-height: 480px;
  }
}
</style>
