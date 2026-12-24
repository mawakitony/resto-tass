<template>
  <PageHeader title="Tableau de bord" />
  <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  <Skeleton v-else-if="loading" />
  <div v-else>
    <div class="dash-grid">
      <article class="dash-card">
        <span>Réservations à traiter</span>
        <strong>{{ stats.reservations }}</strong>
      </article>
      <article class="dash-card">
        <span>Messages nouveaux</span>
        <strong>{{ stats.messages }}</strong>
      </article>
      <article class="dash-card">
        <span>Avis à valider</span>
        <strong>{{ stats.reviews }}</strong>
      </article>
      <article class="dash-card">
        <span>Prochains événements</span>
        <strong>{{ stats.events }}</strong>
      </article>
      <article class="dash-card">
        <span>Promotions actives</span>
        <strong>{{ stats.promos }}</strong>
      </article>
      <article class="dash-card">
        <span>Plats indisponibles</span>
        <strong>{{ stats.unavailable }}</strong>
      </article>
    </div>

    <FormSection title="Derniers éléments modifiés">
      <div class="recent">
        <button v-for="item in recent" :key="item.key" type="button" @click="$router.push(item.to)">
          {{ item.title }} — {{ item.label }}
        </button>
        <p v-if="!recent.length">Aucune modification pour le moment.</p>
      </div>
    </FormSection>

    <FormSection title="Contenu de démonstration">
      <p v-if="demoCount">{{ demoCount }} élément{{ demoCount > 1 ? "s" : "" }} de démonstration (slug demo-*).</p>
      <p v-else>Aucun contenu de démonstration.</p>
      <button
        v-if="demoCount"
        type="button"
        class="admin-btn danger"
        :disabled="purging"
        @click="confirmOpen = true"
      >
        Supprimer tout le contenu de démonstration
      </button>
    </FormSection>
  </div>
  <ConfirmDialog
    :open="confirmOpen"
    name="tout le contenu de démonstration"
    detail="Les pôles, plats, événements, galerie, promotions et formules demo-* seront retirés. Les demandes reçues restent."
    @confirm="purge"
    @cancel="confirmOpen = false"
  />
</template>

<script setup>
import { onMounted, ref } from "vue";
import PageHeader from "../../components/admin/PageHeader.vue";
import Skeleton from "../../components/admin/Skeleton.vue";
import FormSection from "../../components/admin/FormSection.vue";
import ConfirmDialog from "../../components/admin/ConfirmDialog.vue";
import { pushToast } from "../../components/admin/toastState";
import { countDemoContent, countWhere, listRows, purgeDemoContent } from "../../lib/adminApi";
import { isUpcoming } from "../../lib/events";
import { useDemoFlagStore } from "../../stores";

const loading = ref(true);
const error = ref("");
const purging = ref(false);
const confirmOpen = ref(false);
const demoCount = ref(0);
const recent = ref([]);
const stats = ref({ reservations: 0, messages: 0, reviews: 0, events: 0, promos: 0, unavailable: 0 });
const demoFlag = useDemoFlagStore();

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const now = new Date().toISOString();
    const [reservations, messages, reviews, events, promotions, dishes, demo] = await Promise.all([
      countWhere("reservation_requests", { status: "nouveau" }),
      countWhere("contact_messages", { status: "nouveau" }),
      countWhere("review_submissions", { status: "en_attente" }),
      listRows("events", { select: "id,title,starts_at,ends_at,updated_at", order: "starts_at.asc" }),
      listRows("promotions", { select: "id,title,starts_at,ends_at,updated_at", order: "updated_at.desc" }),
      listRows("menu_items", { select: "id,name,is_available,updated_at", order: "updated_at.desc" }),
      countDemoContent(),
    ]);
    stats.value = {
      reservations,
      messages,
      reviews,
      events: events.filter((item) => isUpcoming(item)).length,
      promos: promotions.filter((item) => item.starts_at <= now && item.ends_at >= now).length,
      unavailable: dishes.filter((item) => item.is_available === false).length,
    };
    demoCount.value = demo;
    const pool = [
      ...events.map((item) => ({ key: `e-${item.id}`, title: item.title, label: "Événement", to: "/admin/evenements", at: item.updated_at })),
      ...promotions.map((item) => ({ key: `p-${item.id}`, title: item.title, label: "Promotion", to: "/admin/promotions", at: item.updated_at })),
      ...dishes.map((item) => ({ key: `d-${item.id}`, title: item.name, label: "Carte", to: "/admin/carte", at: item.updated_at })),
    ]
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))
      .slice(0, 8);
    recent.value = pool;
  } catch {
    error.value = "Impossible de charger le tableau de bord.";
  } finally {
    loading.value = false;
  }
}

async function purge() {
  confirmOpen.value = false;
  purging.value = true;
  try {
    await purgeDemoContent();
    demoFlag.invalidate();
    await demoFlag.load();
    pushToast("Contenu de démonstration supprimé.");
    await load();
  } catch {
    error.value = "La suppression du contenu de démonstration a échoué.";
  } finally {
    purging.value = false;
  }
}

onMounted(load);
</script>
