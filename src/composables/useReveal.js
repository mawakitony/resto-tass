import { nextTick, onBeforeUnmount, onMounted, unref } from "vue";
import { ensureScrollTrigger, onMotionReady } from "./useSmoothScroll";

export function useReveal(rootRef) {
  const contexts = [];
  const seen = new WeakSet();
  const visibleAtMount = new WeakSet();
  let stopReady = () => {};
  let observer;
  let imageHandler;
  let safetyTimer = 0;
  let lateTimer = 0;
  let rebuildTimer = 0;
  let gsapApi;
  let scrollTriggerApi;

  function reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function onScreen(el) {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  }

  function afterLayout() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  function rememberVisible(root) {
    root.querySelectorAll("[data-reveal]").forEach((el) => {
      if (onScreen(el)) visibleAtMount.add(el);
    });
    root.querySelectorAll("[data-reveal-stagger] > *").forEach((el) => {
      if (onScreen(el)) visibleAtMount.add(el);
    });
  }

  function hidden(el) {
    const style = getComputedStyle(el);
    return Number.parseFloat(style.opacity) === 0 || style.visibility === "hidden";
  }

  function releaseStuck(root) {
    if (!root) return;
    const stuck = [
      ...root.querySelectorAll("[data-reveal]"),
      ...root.querySelectorAll("[data-reveal-stagger] > *"),
    ].filter((el) => onScreen(el) && hidden(el));
    if (!stuck.length) return;
    contexts.splice(0).forEach((context) => context.revert());
    stuck.forEach((el) => {
      seen.delete(el);
      el.style.opacity = "1";
      el.style.visibility = "visible";
      el.style.transform = "none";
    });
  }

  function bind(gsap, ScrollTrigger) {
    const root = unref(rootRef);
    if (!root || reducedMotion()) return;
    const reveals = [...root.querySelectorAll("[data-reveal]")].filter((el) => !seen.has(el));
    const staggers = [...root.querySelectorAll("[data-reveal-stagger]")].filter((el) => !seen.has(el) && el.children.length);
    if (!reveals.length && !staggers.length) {
      ScrollTrigger.refresh();
      return;
    }
    contexts.push(
      gsap.context(() => {
        reveals.forEach((el) => {
          seen.add(el);
          if (onScreen(el) || visibleAtMount.has(el)) return;
          gsap.fromTo(
            el,
            { y: 32, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.9,
              ease: "expo.out",
              scrollTrigger: { trigger: el, start: "top 85%", once: true },
            }
          );
        });
        staggers.forEach((el) => {
          seen.add(el);
          const children = [...el.children].filter((child) => !onScreen(child) && !visibleAtMount.has(child));
          if (!children.length) return;
          gsap.fromTo(
            children,
            { y: 32, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.9,
              stagger: 0.08,
              ease: "expo.out",
              scrollTrigger: { trigger: el, start: "top 85%", once: true },
            }
          );
        });
      }, root)
    );
    ScrollTrigger.refresh();
  }

  function scheduleRebuild() {
    if (!gsapApi || !scrollTriggerApi) return;
    window.clearTimeout(rebuildTimer);
    rebuildTimer = window.setTimeout(async () => {
      await nextTick();
      await afterLayout();
      const root = unref(rootRef);
      if (root) rememberVisible(root);
      bind(gsapApi, scrollTriggerApi);
      scrollTriggerApi.refresh();
    }, 32);
  }

  onMounted(async () => {
    await nextTick();
    const root = unref(rootRef);
    if (root) rememberVisible(root);
    safetyTimer = window.setTimeout(() => releaseStuck(unref(rootRef)), 1500);
    stopReady = onMotionReady(({ gsap }) => {
      ensureScrollTrigger().then(async (ScrollTrigger) => {
        const current = unref(rootRef);
        if (!current || !ScrollTrigger) return;
        gsapApi = gsap;
        scrollTriggerApi = ScrollTrigger;
        await nextTick();
        await afterLayout();
        const laidOut = unref(rootRef);
        if (laidOut) rememberVisible(laidOut);
        bind(gsap, ScrollTrigger);
        ScrollTrigger.refresh();
        observer = new MutationObserver(() => scheduleRebuild());
        observer.observe(current, { childList: true, subtree: true });
        imageHandler = (event) => {
          if (event.target?.tagName === "IMG") ScrollTrigger.refresh();
        };
        current.addEventListener("load", imageHandler, true);
        lateTimer = window.setTimeout(() => releaseStuck(unref(rootRef)), 1500);
      });
    });
  });

  onBeforeUnmount(() => {
    window.clearTimeout(safetyTimer);
    window.clearTimeout(lateTimer);
    window.clearTimeout(rebuildTimer);
    stopReady();
    observer?.disconnect();
    const root = unref(rootRef);
    if (root && imageHandler) root.removeEventListener("load", imageHandler, true);
    contexts.forEach((context) => context.revert());
  });
}
