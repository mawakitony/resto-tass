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
        if (performance.getEntriesByType("largest-contentful-paint").length) finish();
        const observer = new PerformanceObserver((list) => {
          if (!list.getEntries().length) return;
          observer.disconnect();
          finish();
        });
        observer.observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        finish();
      }
      if (document.readyState === "complete") window.setTimeout(finish, 0);
      else window.addEventListener("load", () => window.setTimeout(finish, 0), { once: true });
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
      resolve();
    };
    window.addEventListener("scroll", finish, { capture: true, passive: true });
    if ("requestIdleCallback" in window) window.requestIdleCallback(finish, { timeout: 3000 });
    else window.setTimeout(finish, 3000);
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
