const PAUSE_KEY = "hero-motion-paused";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function compactView() {
  return window.matchMedia("(max-width: 767px)").matches;
}

export function scenePaused() {
  try {
    return sessionStorage.getItem(PAUSE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setScenePaused(paused) {
  try {
    sessionStorage.setItem(PAUSE_KEY, paused ? "1" : "0");
  } catch {
    /* sessionStorage indisponible */
  }
}

function show(gsap, targets, vars) {
  if (!targets || (targets.length !== undefined && !targets.length)) return;
  gsap.set(targets, vars);
}

export async function startHeroScene(root, { onReady } = {}) {
  if (!root || reducedMotion()) return { pause() {}, play() {}, destroy() {} };
  const { gsap } = await import("gsap");
  const compact = compactView();
  const q = (selector) => root.querySelector(selector);
  const all = (selector) => [...root.querySelectorAll(selector)];

  const orbit = q("[data-orbit]");
  const tiles = all("[data-tile]");
  const cards = all("[data-card]");
  const portrait = q("[data-portrait]");
  const ring = q("[data-ring]");
  const arcs = all("[data-arc]");
  const mark = q("[data-mark]");
  const ribbon = q("[data-ribbon]");
  const poles = q("[data-poles]");
  const poleItems = all("[data-pole]");
  const book = q("[data-book]");
  const cursor = q("[data-cursor]");
  const cta = q("[data-book-cta]");
  const done = q("[data-book-done]");
  const confetti = all("[data-confetti]");
  const bubblesWrap = q("[data-bubbles]");
  const bubbles = all("[data-bubble]");

  const canPoles = poleItems.length === 5 && poleItems.every((item) => item.querySelector("img"));
  const canBook = Boolean(book && cta);
  const canParty = bubbles.length >= 3;

  const timeline = gsap.timeline({ repeat: -1, defaults: { ease: "power3.out" }, paused: true });

  if (!compact && orbit) {
    timeline.to(orbit, { rotate: 18, duration: 3, ease: "none" }, 0);
    cards.forEach((card, index) => {
      timeline.to(card, { y: index % 2 ? -8 : 8, duration: 1.4, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.2);
    });
  }

  if (!compact) {
    timeline.to(cards, { opacity: 0, duration: 0.35 }, 3);
    timeline.to(tiles, { x: 0, y: 0, scale: 0.2, opacity: 0, duration: 0.55, stagger: 0.04 }, 3);
    timeline.to(portrait, { opacity: 0, scale: 0.86, duration: 0.45 }, 3.15);
    if (ring) {
      timeline.set(ring, { opacity: 1, rotate: -40 }, 3.2);
      timeline.to(ring, { rotate: 50, duration: 1.5, ease: "none" }, 3.2);
      timeline.to(arcs, { strokeDashoffset: 0, duration: 0.8, stagger: 0.08 }, 3.3);
      timeline.to(arcs, { strokeDashoffset: 48, duration: 0.55, stagger: 0.05 }, 4.7);
      timeline.to(ring, { opacity: 0, duration: 0.3 }, 5.35);
    }
    if (mark) timeline.fromTo(mark, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.45 }, 4.85);
    timeline.to(mark, { opacity: 0, duration: 0.3 }, 5.7);
  }

  if (compact && canPoles) {
    timeline.to([portrait, ...tiles, ...cards], { opacity: 0, duration: 0.35 }, 3);
  }

  if (canPoles && ribbon && poles) {
    const at = compact ? 3.2 : 6;
    timeline.set(ribbon, { opacity: 1 }, at);
    timeline.fromTo(q("[data-ribbon-path]"), { strokeDashoffset: 420 }, { strokeDashoffset: 0, duration: 1.1 }, at);
    timeline.set(poles, { opacity: 1 }, at + 0.35);
    timeline.to(poleItems, { scale: 1, duration: 0.4, stagger: 0.12 }, at + 0.4);
    timeline.to([ribbon, poles], { opacity: 0, duration: 0.35 }, at + 3.2);
    timeline.set(poleItems, { scale: 0 }, at + 3.55);
  }

  if (!compact && canBook) {
    timeline.fromTo(book, { opacity: 0, x: 36 }, { opacity: 1, x: 0, duration: 0.5 }, 10);
    timeline.set(cursor, { opacity: 1, x: 40, y: -24 }, 10.4);
    timeline.to(cursor, { x: 0, y: 0, duration: 0.7 }, 10.5);
    timeline.to(cta, { scale: 0.96, duration: 0.12, yoyo: true, repeat: 1 }, 11.25);
    timeline.to(cta, { opacity: 0, duration: 0.2 }, 11.5);
    timeline.to(done, { opacity: 1, duration: 0.25 }, 11.55);
    confetti.forEach((bit, index) => {
      const angle = (index / confetti.length) * Math.PI * 2;
      timeline.fromTo(
        bit,
        { opacity: 1, x: 0, y: 0, scale: 0.4 },
        { opacity: 0, x: Math.cos(angle) * 70, y: Math.sin(angle) * 46, scale: 1, duration: 0.7 },
        11.6
      );
    });
    timeline.to(book, { opacity: 0, duration: 0.3 }, 12.6);
    timeline.set([cta, done, cursor], { opacity: (i, target) => (target === done || target === cursor ? 0 : 1) }, 12.95);
  }

  if (canParty) {
    const at = compact ? 8 : 13;
    timeline.set(bubblesWrap, { opacity: 1 }, at);
    timeline.to(bubbles, { scale: 1, duration: 0.45, stagger: 0.08, ease: "back.out(1.6)" }, at);
    timeline.to(bubbles, { scale: 0, duration: 0.35, stagger: 0.04 }, at + 2.1);
    timeline.set(bubblesWrap, { opacity: 0 }, at + 2.6);
  }

  const end = compact ? 13 : 16;
  timeline.to(portrait, { opacity: 1, scale: 1, duration: 0.4 }, end - 0.7);
  timeline.to(tiles, { scale: 1, opacity: 1, duration: 0.4, stagger: 0.03 }, end - 0.65);
  timeline.to(cards, { opacity: 1, y: 0, duration: 0.35 }, end - 0.5);
  if (orbit) timeline.to(orbit, { rotate: 0, duration: 0.4 }, end - 0.7);
  timeline.set(root, { opacity: 1 }, end);

  let visible = true;
  const sync = () => {
    if (scenePaused() || document.hidden || !visible) timeline.pause();
    else timeline.play();
  };

  const observer = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    sync();
  });
  observer.observe(root);
  document.addEventListener("visibilitychange", sync);

  show(gsap, poleItems, { scale: 0 });
  onReady?.();
  sync();

  return {
    pause() {
      setScenePaused(true);
      timeline.pause();
    },
    play() {
      setScenePaused(false);
      sync();
    },
    paused: () => scenePaused(),
    destroy() {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      timeline.kill();
    },
  };
}
