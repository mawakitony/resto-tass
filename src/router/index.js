import { createRouter, createWebHistory } from "vue-router";
import { getLenis } from "../composables/useSmoothScroll";
import { loadPageMessages } from "../i18n";

function scrollToHash(hash, immediate = false) {
  const target = document.querySelector(hash);
  if (!target) return false;
  const lenis = getLenis();
  if (lenis) {
    lenis.resize?.();
    lenis.scrollTo(target, { offset: -96, duration: immediate ? 0 : 1.1, immediate, force: true });
    return true;
  }
  const top = target.getBoundingClientRect().top + window.scrollY - 96;
  window.scrollTo({ top, behavior: immediate ? "auto" : "smooth" });
  return true;
}

const Placeholder = () => import("../pages/Placeholder.vue");

async function requireAdmin(to) {
  const { useAuthStore } = await import("../stores/auth");
  const auth = useAuthStore();
  await auth.ensure();
  if (!auth.session || !auth.admin) {
    return { name: "login", query: { next: to.fullPath } };
  }
  return true;
}

const routes = [
  { path: "/", name: "home", component: () => import("../pages/Home.vue") },
  { path: "/carte", name: "carte", component: () => import("../pages/Menu.vue"), meta: { titleKey: "pages.menu", ownHash: true } },
  { path: "/reserver", name: "reserver", component: () => import("../pages/Reservation.vue"), meta: { titleKey: "pages.book" } },
  { path: "/evenements", name: "evenements", component: () => import("../pages/Events.vue"), meta: { titleKey: "pages.events" } },
  { path: "/evenements/:slug", name: "evenement", component: () => import("../pages/EventDetail.vue"), meta: { titleKey: "pages.event" } },
  { path: "/espace-de-fetes", name: "espace-de-fetes", component: () => import("../pages/Venue.vue"), meta: { titleKey: "pages.venue" } },
  { path: "/galerie", name: "galerie", component: () => import("../pages/Gallery.vue"), meta: { titleKey: "pages.gallery" } },
  { path: "/contact", name: "contact", component: () => import("../pages/Contact.vue"), meta: { titleKey: "pages.contact" } },
  { path: "/avis", name: "avis", component: () => import("../pages/Reviews.vue"), meta: { titleKey: "pages.reviews" } },
  { path: "/mentions-legales", name: "mentions-legales", component: Placeholder, meta: { titleKey: "pages.legal" } },
  { path: "/politique-de-confidentialite", name: "confidentialite", component: Placeholder, meta: { titleKey: "pages.privacy" } },
  { path: "/connexion", name: "login", component: () => import("../pages/Login.vue") },
  { path: "/reinitialiser-mot-de-passe", name: "reset", component: () => import("../pages/ResetPassword.vue") },
  {
    path: "/admin",
    component: () => import("../pages/admin/AdminShell.vue"),
    beforeEnter: requireAdmin,
    children: [
      { path: "", name: "admin", component: () => import("../pages/admin/DashboardView.vue"), beforeEnter: requireAdmin },
      { path: "reservations", name: "admin-reservations", component: () => import("../pages/admin/ReservationsView.vue"), beforeEnter: requireAdmin },
      { path: "reservations/:id", name: "admin-reservation", component: () => import("../pages/admin/ReservationDetailView.vue"), beforeEnter: requireAdmin },
      { path: "messages", name: "admin-messages", component: () => import("../pages/admin/MessagesView.vue"), beforeEnter: requireAdmin },
      { path: "messages/:id", name: "admin-message", component: () => import("../pages/admin/MessageDetailView.vue"), beforeEnter: requireAdmin },
      { path: "etablissement", name: "admin-settings", component: () => import("../pages/admin/SettingsView.vue"), beforeEnter: requireAdmin },
      { path: "horaires", name: "admin-hours", component: () => import("../pages/admin/HoursView.vue"), beforeEnter: requireAdmin },
      { path: "poles", name: "admin-poles", component: () => import("../pages/admin/ContentView.vue"), meta: { section: "poles" }, beforeEnter: requireAdmin },
      { path: "carte", name: "admin-menu", component: () => import("../pages/admin/MenuView.vue"), beforeEnter: requireAdmin },
      { path: "evenements", name: "admin-events", component: () => import("../pages/admin/EventsView.vue"), beforeEnter: requireAdmin },
      { path: "promotions", name: "admin-promotions", component: () => import("../pages/admin/ContentView.vue"), meta: { section: "promotions" }, beforeEnter: requireAdmin },
      { path: "galerie", name: "admin-gallery", component: () => import("../pages/admin/ContentView.vue"), meta: { section: "gallery" }, beforeEnter: requireAdmin },
      { path: "formules", name: "admin-packages", component: () => import("../pages/admin/ContentView.vue"), meta: { section: "packages" }, beforeEnter: requireAdmin },
      { path: "avis", name: "admin-testimonials", component: () => import("../pages/admin/ReviewsView.vue"), beforeEnter: requireAdmin },
      { path: "avis/:id", name: "admin-review", component: () => import("../pages/admin/ReviewDetailView.vue"), beforeEnter: requireAdmin },
    ],
  },
];

if (import.meta.env.DEV) {
  routes.push({ path: "/_systeme", name: "systeme", component: () => import("../pages/Systeme.vue") });
}

routes.push({ path: "/:pathMatch(.*)*", name: "not-found", component: Placeholder, meta: { titleKey: "pages.notFound" } });

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    /* Le hash de /carte désigne un onglet (pôle), pas un élément : la page gère son défilement. */
    if (to.meta.ownHash) return to.path === from.path ? false : { top: 0, left: 0 };
    if (to.hash) {
      return new Promise((resolve) => {
        const started = performance.now();
        let last = null;
        let stable = 0;
        const tick = () => {
          const target = document.querySelector(to.hash);
          const marker = target ? Math.round(target.getBoundingClientRect().top + window.scrollY) : null;
          if (target && marker === last) stable += 1;
          else stable = 0;
          last = marker;
          const elapsed = performance.now() - started;
          if ((target && stable >= 2 && elapsed >= 260) || elapsed > 1200) {
            scrollToHash(to.hash);
            const watchUntil = performance.now() + 1500;
            const follow = () => {
              const current = document.querySelector(to.hash);
              if (!current || performance.now() > watchUntil) return;
              if (Math.abs(current.getBoundingClientRect().top - 96) > 12) scrollToHash(to.hash, true);
              window.setTimeout(follow, 200);
            };
            window.setTimeout(follow, 200);
            resolve(false);
            return;
          }
          window.setTimeout(tick, 80);
        };
        window.setTimeout(tick, 260);
      });
    }
    return { top: 0, left: 0 };
  },
  routes,
});

const CHUNK_RELOAD = "chunk-reload";
let pendingUrl = typeof window === "undefined" ? "/" : window.location.href;

function isChunkLoadError(error) {
  const text = `${error?.message || ""} ${error?.name || ""}`;
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|dynamically imported module/i.test(text);
}

function reloadOnce(url) {
  if (typeof window === "undefined") return;
  const target = url || pendingUrl || window.location.href;
  try {
    if (sessionStorage.getItem(CHUNK_RELOAD) === target) return;
    sessionStorage.setItem(CHUNK_RELOAD, target);
  } catch {
    return;
  }
  window.location.replace(target);
}

router.beforeEach(async (to) => {
  pendingUrl = new URL(to.fullPath, window.location.origin).href;
  const admin = to.path.startsWith("/admin") || to.name === "login" || to.name === "reset";
  if (to.name !== "home" && !admin) await loadPageMessages();
});

router.afterEach(() => {
  try {
    sessionStorage.removeItem(CHUNK_RELOAD);
  } catch {
    /* sessionStorage indisponible */
  }
});

router.onError((error, to) => {
  if (!isChunkLoadError(error)) return;
  const target = to?.fullPath ? new URL(to.fullPath, window.location.origin).href : pendingUrl;
  reloadOnce(target);
});

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    reloadOnce(pendingUrl);
  });
}

export default router;
