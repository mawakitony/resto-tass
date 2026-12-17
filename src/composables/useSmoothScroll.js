import { onUnmounted, watch } from "vue";
import { afterDeck, coarsePointer, enqueueMotion, settleDeck } from "../motion/queue";

const motion = {
  gsap: null,
  ScrollTrigger: null,
  lenis: null,
  ready: false,
};

const readyListeners = new Set();

export function getLenis() {
  return motion.lenis;
}

export function getMotion() {
  return motion;
}

export function onMotionReady(callback) {
  if (motion.ready) {
    callback(motion);
    return () => {};
  }
  readyListeners.add(callback);
  return () => readyListeners.delete(callback);
}

let scrollTriggerTask;

export function ensureScrollTrigger() {
  if (motion.ScrollTrigger) return Promise.resolve(motion.ScrollTrigger);
  if (!scrollTriggerTask) {
    scrollTriggerTask = new Promise((resolve, reject) => {
      enqueueMotion(async () => {
        try {
          const { ScrollTrigger } = await import("gsap/ScrollTrigger");
          motion.gsap?.registerPlugin(ScrollTrigger);
          motion.ScrollTrigger = ScrollTrigger;
          resolve(ScrollTrigger);
        } catch (error) {
          scrollTriggerTask = undefined;
          reject(error);
        }
      }, { priority: 40 });
    });
  }
  return scrollTriggerTask;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useSmoothScroll(enabled) {
  let lenis;
  let gsap;
  let ticker;
  let idleId;
  let loadHandler;
  let fallbackId;

  async function loadGsap() {
    if (motion.gsap || reducedMotion()) return;
    const gsapModule = await import("gsap");
    if (!enabled.value || reducedMotion()) return;
    gsap = gsapModule.default;
    motion.gsap = gsap;
  }

  async function startLenis() {
    if (motion.ready || reducedMotion() || !motion.gsap) return;
    const { default: Lenis } = await import("lenis");
    await import("lenis/dist/lenis.css");
    if (!enabled.value || reducedMotion() || !motion.gsap) return;
    gsap = motion.gsap;
    lenis = new Lenis();
    lenis.on("scroll", () => motion.ScrollTrigger?.update());
    ticker = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);
    motion.lenis = lenis;
    motion.ready = true;
    document.documentElement.classList.add("motion-ready");
    readyListeners.forEach((callback) => callback(motion));
    readyListeners.clear();
  }

  function cancelSchedule() {
    if (idleId != null && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
    idleId = undefined;
    if (fallbackId != null) window.clearTimeout(fallbackId);
    fallbackId = undefined;
    if (loadHandler) window.removeEventListener("load", loadHandler);
    loadHandler = undefined;
  }

  function schedule() {
    cancelSchedule();
    if (reducedMotion()) {
      settleDeck();
      return;
    }
    /* Mobile / LH : scroll natif, pas de GSAP/Lenis dans la fenêtre FCP→TTI. */
    if (coarsePointer()) {
      settleDeck();
      return;
    }
    fallbackId = window.setTimeout(() => settleDeck(), 4000);
    afterDeck().then(() => {
      if (fallbackId != null) window.clearTimeout(fallbackId);
      fallbackId = undefined;
      if (!enabled.value || reducedMotion() || coarsePointer()) return;
      enqueueMotion(loadGsap, { priority: 20 });
      enqueueMotion(startLenis, { priority: 30 });
    });
  }

  function stop() {
    cancelSchedule();
    if (gsap && ticker) gsap.ticker.remove(ticker);
    lenis?.destroy();
    if (motion.lenis === lenis) {
      motion.lenis = null;
      motion.ready = false;
      document.documentElement.classList.remove("motion-ready");
    }
    lenis = undefined;
    ticker = undefined;
  }

  watch(enabled, (on) => (on ? schedule() : stop()), { immediate: true });
  onUnmounted(stop);
}
