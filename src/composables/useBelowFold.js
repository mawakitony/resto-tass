import { onBeforeUnmount, onMounted, ref } from "vue";

/**
 * Passe à true après le LCP + inactivité, ou dès le premier scroll / pointer.
 * Sert à monter les blocs hors écran hors de la fenêtre FCP→TTI.
 */
export function useBelowFold({ idleTimeout = 10000 } = {}) {
  const ready = ref(false);
  let idleId = 0;
  let timer = 0;

  function open() {
    if (ready.value) return;
    ready.value = true;
    window.removeEventListener("scroll", open, true);
    window.removeEventListener("pointerdown", open, true);
    window.removeEventListener("touchstart", open, true);
    if (idleId && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
    window.clearTimeout(timer);
  }

  function armIdle() {
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(open, { timeout: idleTimeout });
    } else {
      timer = window.setTimeout(open, Math.min(2000, idleTimeout));
    }
  }

  function afterLcp() {
    try {
      if (performance.getEntriesByType("largest-contentful-paint").length) {
        armIdle();
        return;
      }
      const observer = new PerformanceObserver((list) => {
        if (!list.getEntries().length) return;
        observer.disconnect();
        armIdle();
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
      timer = window.setTimeout(armIdle, idleTimeout);
    } catch {
      armIdle();
    }
  }

  onMounted(() => {
    window.addEventListener("scroll", open, { capture: true, passive: true });
    window.addEventListener("pointerdown", open, { capture: true, passive: true });
    window.addEventListener("touchstart", open, { capture: true, passive: true });
    if (document.readyState === "complete") afterLcp();
    else window.addEventListener("load", afterLcp, { once: true });
  });

  onBeforeUnmount(() => {
    window.removeEventListener("scroll", open, true);
    window.removeEventListener("pointerdown", open, true);
    window.removeEventListener("touchstart", open, true);
    if (idleId && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
    window.clearTimeout(timer);
  });

  return ready;
}
