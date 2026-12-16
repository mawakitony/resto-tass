import { onMounted, onUnmounted, ref } from "vue";

const now = ref(Date.now());
let users = 0;
let timer = 0;

function tick() {
  now.value = Date.now();
}

function onVisibility() {
  if (!document.hidden) tick();
}

/** Horloge partagée (une seule minuterie pour le header, l'accueil et le footer). */
export function useNow(interval = 30000) {
  onMounted(() => {
    users += 1;
    if (users > 1) return;
    tick();
    timer = window.setInterval(tick, interval);
    document.addEventListener("visibilitychange", onVisibility);
  });
  onUnmounted(() => {
    users -= 1;
    if (users > 0) return;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  });
  return now;
}
