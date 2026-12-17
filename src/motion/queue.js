const tasks = [];
let pumping = false;
let startGate;
let lcpReady;
let deckSettled = false;
let deckResolve = () => {};
let deckPromise = new Promise((resolve) => {
  deckResolve = resolve;
});

export function coarsePointer() {
  return window.matchMedia("(pointer: coarse)").matches;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function idle() {
  return new Promise((resolve) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => resolve(), { timeout: 2000 });
    else window.setTimeout(resolve, 250);
  });
}

function waitForLcp() {
  if (!lcpReady) {
    lcpReady = new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      try {
        if (performance.getEntriesByType("largest-contentful-paint").length) {
          finish();
          return;
        }
        const observer = new PerformanceObserver((list) => {
          if (!list.getEntries().length) return;
          observer.disconnect();
          finish();
        });
        observer.observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        /* API absente : repli ci-dessous */
      }
      /* Repli tardif seulement — ne pas débloquer au simple `load` (sinon GSAP dans la fenêtre TBT). */
      const fallback = () => window.setTimeout(finish, 4000);
      if (document.readyState === "complete") fallback();
      else window.addEventListener("load", fallback, { once: true });
    });
  }
  return lcpReady;
}

function waitToStart() {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.removeEventListener("scroll", finish, true);
      window.removeEventListener("pointerdown", finish, true);
      window.removeEventListener("touchstart", finish, true);
      resolve();
    };
    window.addEventListener("scroll", finish, { capture: true, passive: true });
    window.addEventListener("pointerdown", finish, { capture: true, passive: true });
    window.addEventListener("touchstart", finish, { capture: true, passive: true });
    if ("requestIdleCallback" in window) window.requestIdleCallback(finish, { timeout: 5000 });
    else window.setTimeout(finish, 5000);
  });
}

function gate() {
  if (!startGate) startGate = waitForLcp().then(() => waitToStart());
  return startGate;
}

async function pump() {
  if (pumping) return;
  pumping = true;
  await gate();
  await idle();
  while (tasks.length) {
    tasks.sort((a, b) => a.priority - b.priority);
    const next = tasks.shift();
    await idle();
    try {
      await next.task();
    } catch {
      /* un module en échec ne bloque pas le suivant */
    }
  }
  pumping = false;
}

export function enqueueMotion(task, { skipOnCoarse = false, priority = 50 } = {}) {
  if (reducedMotion()) return;
  if (skipOnCoarse && coarsePointer()) return;
  tasks.push({ task, priority });
  pump();
}

export function settleDeck() {
  if (deckSettled) return;
  deckSettled = true;
  deckResolve();
}

export function afterDeck() {
  return deckPromise;
}
