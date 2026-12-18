<template>
  <div ref="root" class="public-page venue-page">
    <header class="hero venue-hero">
      <SectionHeader as="h1" motion="hero" :eyebrow="t('venue.eyebrow', { name: site.name, city: site.city })" :title="title" />
      <p class="public-lead">{{ lead }}</p>
      <p v-if="capacity" class="venue-capacity">{{ t("venue.capacity", { n: capacity }) }}</p>
      <div class="public-actions">
        <Button href="#devis" arrow>{{ t("venue.ctaQuote") }}</Button>
        <Button v-if="waHref" :href="waHref" external variant="ghost">{{ t("venue.ctaWhatsapp") }}</Button>
      </div>
    </header>

    <section v-if="!photosReady || gallery.length" class="home-section" aria-labelledby="venue-photos" :aria-busy="!photosReady || undefined">
      <SectionHeader id="venue-photos" :eyebrow="t('venue.photosEyebrow')" :title="t('venue.photosTitle')" />
      <ul v-if="!photosReady" class="venue-photos" aria-hidden="true">
        <li v-for="n in 2" :key="n" class="venue-sk"><span class="sk-block"></span></li>
      </ul>
      <ul v-else class="venue-photos" data-reveal-stagger>
        <li v-for="(shot, index) in gallery" :key="shot.key">
          <picture v-if="index === 0">
            <source media="(max-width: 767px)" :srcset="shot.srcSm || shot.src" sizes="calc(100vw - 40px)" />
            <source
              media="(min-width: 768px)"
              :srcset="shot.srcset || shot.src"
              sizes="(min-width: 1180px) 574px, calc((100vw - 44px) / 2)"
            />
            <img
              :src="shot.srcSm || shot.src"
              :width="shot.smWidth || 600"
              :height="shot.height && shot.width ? Math.round(((shot.smWidth || 600) * shot.height) / shot.width) : 388"
              :alt="shot.alt"
              loading="eager"
              fetchpriority="high"
              decoding="async"
            />
          </picture>
          <img
            v-else
            :src="shot.srcSm || shot.src"
            :srcset="shot.srcset || undefined"
            sizes="(min-width: 768px) calc((100vw - 44px) / 2), calc(100vw - 40px)"
            :width="shot.width || 1600"
            :height="shot.height || 1000"
            :alt="shot.alt"
            loading="lazy"
            decoding="async"
          />
        </li>
      </ul>
    </section>

    <section v-if="!ready || eventTypes.length" class="home-section" aria-labelledby="venue-types">
      <SectionHeader id="venue-types" :eyebrow="t('venue.typesEyebrow')" :title="t('venue.typesTitle')" />
      <ul v-if="!ready" class="venue-types" aria-hidden="true">
        <li v-for="n in 4" :key="n" class="venue-sk-chip"></li>
      </ul>
      <ul v-else class="venue-types">
        <li v-for="item in eventTypes" :key="item">{{ item }}</li>
      </ul>
    </section>

    <section v-if="!ready || packages.length" class="home-section" aria-labelledby="venue-packages" :aria-busy="!ready || undefined">
      <SectionHeader id="venue-packages" :eyebrow="t('venue.packagesEyebrow')" :title="t('venue.packagesTitle')" />
      <ul v-if="!ready" class="venue-packages" aria-hidden="true">
        <li v-for="n in 2" :key="`sk-${n}`" class="venue-pack venue-pack-sk">
          <div class="venue-pack-media"><span class="sk-block"></span></div>
          <div class="venue-pack-body"><span class="sk-block venue-sk-line"></span></div>
        </li>
      </ul>
      <ul v-else class="venue-packages">
        <li v-for="pack in packages" :key="pack.id || pack.slug" class="venue-pack">
          <div v-if="pack.image.src" class="venue-pack-media">
            <img
              :src="pack.image.src"
              :srcset="pack.image.srcset || undefined"
              sizes="(min-width: 768px) 360px, calc(100vw - 40px)"
              :width="pack.image.width || 1600"
              :height="pack.image.height || 1000"
              :alt="pack.image.alt || pack.name"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div class="venue-pack-body">
            <h3 class="venue-pack-name">{{ pack.name }}</h3>
            <p v-if="pack.capacity" class="venue-pack-cap">{{ pack.capacity }}</p>
            <p v-if="pack.description" class="public-copy">{{ pack.description }}</p>
            <ul v-if="pack.includes.length" class="venue-includes">
              <li v-for="line in pack.includes" :key="line">{{ line }}</li>
            </ul>
            <p class="venue-pack-price">{{ pack.price }}</p>
            <Button :to="{ path: '/espace-de-fetes', query: { formule: pack.slug }, hash: '#devis' }" variant="ghost" arrow>
              {{ t("venue.choosePackage") }}
            </Button>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="!ready || pastShots.length" class="home-section" aria-labelledby="venue-past">
      <SectionHeader id="venue-past" :eyebrow="t('venue.pastEyebrow')" :title="t('venue.pastTitle')" />
      <ul v-if="!ready" class="venue-photos" aria-hidden="true">
        <li v-for="n in 4" :key="n" class="venue-sk"><span class="sk-block"></span></li>
      </ul>
      <ul v-else class="venue-photos" data-reveal-stagger>
        <li v-for="shot in pastShots" :key="shot.key">
          <img
            :src="shot.src"
            :srcset="shot.srcset || undefined"
            sizes="(min-width: 768px) 33vw, 50vw"
            :width="shot.width || 1600"
            :height="shot.height || 1000"
            :alt="shot.alt"
            loading="lazy"
            decoding="async"
          />
        </li>
      </ul>
    </section>

    <section id="devis" class="home-section venue-quote" aria-labelledby="venue-quote">
      <SectionHeader id="venue-quote" :eyebrow="t('venue.quoteEyebrow')" :title="t('venue.quoteTitle')" />
      <p class="public-lead">{{ t("venue.quoteLead") }}</p>
      <ReservationForm
        mode="espace-de-fetes"
        :whatsapp="settings.whatsapp || ''"
        :packages="packagesStore.items"
        :event-types="eventTypes"
        :package-id="selectedPackageId"
      />
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { useHead } from "@unhead/vue";
import Button from "../components/ui/Button.vue";
import SectionHeader from "../components/ui/SectionHeader.vue";
import ReservationForm from "../components/forms/ReservationForm.vue";
import { useReveal } from "../composables/useReveal";
import { site } from "../config/site.js";
import { formatFcfa, mediaSrc } from "../lib/content.js";
import { whatsappUrl } from "../lib/whatsapp.js";
import {
  isSettled,
  useGalleryStore,
  usePackagesStore,
  usePolesStore,
  useSettingsStore,
} from "../stores";

const { t } = useI18n();
const route = useRoute();
const root = ref(null);
useReveal(root);

const settingsStore = useSettingsStore();
const polesStore = usePolesStore();
const packagesStore = usePackagesStore();
const galleryStore = useGalleryStore();

onMounted(() => {
  [settingsStore, polesStore, packagesStore, galleryStore].forEach((store) => store.load());
});

const ready = computed(() => [polesStore, packagesStore, galleryStore].every(isSettled));
const photosReady = computed(() => isSettled(polesStore) && isSettled(galleryStore));
const settings = computed(() => settingsStore.row || {});
const venue = computed(() => polesStore.items.find((pole) => pole.kind === "espace-de-fetes") || null);
const title = computed(() => (venue.value?.name ? `*${venue.value.name}*.` : t("venue.title")));
const lead = computed(() => venue.value?.description || venue.value?.tagline || t("venue.lead"));
const capacity = computed(() => venue.value?.capacity || null);
const cover = computed(() => mediaSrc(venue.value?.cover_image));
const eventTypes = computed(() => (Array.isArray(venue.value?.event_types) ? venue.value.event_types : []));
const waHref = computed(() =>
  whatsappUrl(settings.value.whatsapp, venue.value?.whatsapp_message || t("venue.waDefault"))
);

function shotFrom(image, key, altFallback) {
  const picture = mediaSrc(image);
  if (!picture.src) return null;
  return { key, ...picture, alt: picture.alt || altFallback || "" };
}

const gallery = computed(() => {
  const shots = [];
  const coverShot = shotFrom(venue.value?.cover_image, "cover", venue.value?.name);
  if (coverShot) shots.push(coverShot);
  galleryStore.items
    .filter((item) => item.album === "espace-de-fetes" && item.type !== "video")
    .forEach((item) => {
      const shot = shotFrom(item.image, item.id || item.slug, item.caption);
      if (shot) shots.push(shot);
    });
  const seen = new Set();
  return shots.filter((shot) => {
    if (seen.has(shot.src)) return false;
    seen.add(shot.src);
    return true;
  });
});

const packages = computed(() =>
  packagesStore.items.map((pack) => {
    const images = Array.isArray(pack.images) ? pack.images : [];
    const min = pack.capacity_min;
    const max = pack.capacity_max;
    let capacityLabel = "";
    if (min && max) capacityLabel = t("venue.capacityRange", { min, max });
    else if (max) capacityLabel = t("venue.capacityMax", { n: max });
    else if (min) capacityLabel = t("venue.capacityMin", { n: min });
    const price =
      pack.prix_a_partir_de_fcfa == null || pack.prix_a_partir_de_fcfa === ""
        ? t("venue.onQuote")
        : t("venue.fromPrice", { price: formatFcfa(pack.prix_a_partir_de_fcfa) });
    return {
      ...pack,
      image: mediaSrc(images[0] || null),
      includes: Array.isArray(pack.includes) ? pack.includes : [],
      capacity: capacityLabel,
      price,
    };
  })
);

const selectedPackageId = computed(() => {
  const slug = String(route.query.formule || "");
  return packagesStore.items.find((pack) => pack.slug === slug)?.id || "";
});

const pastShots = computed(() =>
  galleryStore.items
    .filter((item) => item.album === "soirees" || item.album === "espace-de-fetes")
    .map((item) => shotFrom(item.type === "video" ? item.video?.poster : item.image, `past-${item.id || item.slug}`, item.caption))
    .filter(Boolean)
    .slice(0, 8)
);

useHead({
  title: computed(() => t("venue.metaTitle", { name: site.name, city: site.city })),
  meta: [{ name: "description", content: computed(() => t("venue.metaDescription", { city: site.city })) }],
});
</script>

<style scoped>
.venue-page {
  gap: clamp(48px, 8vw, 104px);
  padding: clamp(24px, 6vw, 72px) 0 40px;
}

.venue-hero {
  display: grid;
  gap: 16px;
}

.venue-capacity {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.95rem;
  letter-spacing: 0.04em;
}

.venue-photos {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.venue-photos img,
.venue-photos picture {
  display: block;
  width: 100%;
}

.venue-photos img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: var(--radius-card);
  object-fit: cover;
  aspect-ratio: 16 / 10;
}

.venue-types {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.venue-types li {
  padding: 10px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
}

.venue-packages {
  display: grid;
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.venue-pack {
  display: grid;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  background: var(--surface);
}

.venue-pack-media img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.venue-pack-body {
  display: grid;
  gap: 10px;
  padding: 20px;
}

.venue-pack-name {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.5rem;
}

.venue-pack-cap,
.venue-pack-price {
  margin: 0;
  color: var(--ink-soft);
}

.venue-includes {
  margin: 0;
  padding-left: 1.1em;
  color: var(--ink-soft);
}

.venue-quote {
  scroll-margin-top: 88px;
}

.venue-sk,
.venue-pack-media .sk-block {
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-radius: var(--radius-card);
}

.venue-sk-chip {
  width: 108px;
  height: 42px;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--ink) 9%, transparent);
}

.venue-sk-line {
  display: block;
  width: 60%;
  height: 22px;
  border-radius: 8px;
}

.venue-pack-sk {
  min-height: 280px;
}

@media (min-width: 768px) {
  .venue-photos {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .venue-pack {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  }
}
</style>
