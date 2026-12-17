import { createApp } from "vue";
import { createPinia } from "pinia";
import { createHead } from "@unhead/vue/client";
import App from "./App.vue";
import router from "./router";
import { i18n } from "./i18n";
/* latin uniquement au premier paint (accents FR courants inclus). latin-ext en différé. */
import "@fontsource/geist/latin-400.css";
import "@fontsource/geist/latin-600.css";
import "@fontsource/fraunces/latin-400-italic.css";
import "@fontsource/geist-mono/latin-400.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/public.css";

function loadLatinExt() {
  import("@fontsource/geist/latin-ext-400.css");
  import("@fontsource/geist/latin-ext-600.css");
  import("@fontsource/fraunces/latin-ext-400-italic.css");
  import("@fontsource/geist-mono/latin-ext-400.css");
}
const scheduleLatinExt = () => {
  if ("requestIdleCallback" in window) requestIdleCallback(loadLatinExt, { timeout: 10000 });
  else setTimeout(loadLatinExt, 8000);
};
if (document.readyState === "complete") scheduleLatinExt();
else window.addEventListener("load", scheduleLatinExt, { once: true });

export function isPrivatePath(url) {
  try {
    const path = new URL(url, window.location.origin).pathname;
    return /^\/(admin|connexion|reinitialiser-mot-de-passe)(\/|$)/.test(path);
  } catch {
    return false;
  }
}

let analyticsStarted = false;
function startAnalytics() {
  if (analyticsStarted || !import.meta.env.PROD) return;
  analyticsStarted = true;
  const run = () => {
    import("@vercel/analytics").then(({ inject }) => {
      inject({
        mode: "production",
        framework: "vue",
        beforeSend(event) {
          if (isPrivatePath(event.url)) return null;
          return event;
        },
      });
    });
  };
  const schedule = () => {
    /* Hors fenêtre TBT Lighthouse : ne pas forcer avant ~10 s. */
    if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 10000 });
    else setTimeout(run, 8000);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
}

router.afterEach((to) => {
  if (!isPrivatePath(to.fullPath)) startAnalytics();
});

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.use(i18n);
app.use(createHead());
router.isReady().then(() => app.mount("#app"));
