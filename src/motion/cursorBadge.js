const COPY = {
  fr: { drag: "GLISSER", view: "VOIR", open: "OUVRIR" },
  en: { drag: "DRAG", view: "VIEW", open: "OPEN" },
};

let started = false;

export function ensureCursorBadge() {
  if (started || typeof window === "undefined") return;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduced) return;
  started = true;

  const style = document.createElement("style");
  style.textContent = `
    @media (hover: hover) and (pointer: fine) {
      [data-cursor] { cursor: none; }
    }
    .cursor-badge, .cursor-dot {
      position: fixed;
      top: 0;
      left: 0;
      z-index: 80;
      pointer-events: none;
      border-radius: 50%;
    }
    .cursor-badge {
      display: grid;
      place-items: center;
      width: 88px;
      height: 88px;
      background: var(--accent);
      color: var(--accent-contrast);
      font-family: "Geist Mono", ui-monospace, monospace;
      font-size: 11px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }
    .cursor-dot {
      width: 10px;
      height: 10px;
      background: var(--bg);
      mix-blend-mode: difference;
    }
  `;
  document.head.appendChild(style);

  const badge = document.createElement("div");
  badge.className = "cursor-badge";
  badge.setAttribute("aria-hidden", "true");
  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.append(badge, dot);

  let shown = false;
  let pressed = false;
  let overLink = false;
  let moveX = () => {};
  let moveY = () => {};
  let dotX = () => {};
  let dotY = () => {};
  let gsapRef = null;

  function labelFor(kind) {
    const lang = document.documentElement.lang === "en" ? "en" : "fr";
    return COPY[lang][kind] || "";
  }

  function zoneOf(target) {
    return target instanceof Element ? target.closest("[data-cursor]") : null;
  }

  function linkOf(target) {
    return target instanceof Element ? target.closest("a, button") : null;
  }

  function restDotScale() {
    if (shown) return 0;
    return overLink ? 4 : 1;
  }

  function applyDot(duration, ease) {
    if (!gsapRef) return;
    const scale = pressed ? (overLink ? 3 : 0.7) : restDotScale();
    gsapRef.to(dot, { scale, duration, ease, overwrite: "auto", transformOrigin: "50% 50%" });
  }

  function showBadge(label) {
    badge.textContent = label;
    if (shown) return;
    shown = true;
    if (!gsapRef) return;
    gsapRef.fromTo(badge, { scale: 0 }, { scale: 1, duration: 0.5, ease: "expo.out", overwrite: "auto" });
    applyDot(0.3, "power3.out");
  }

  function hideBadge() {
    if (!shown) return;
    shown = false;
    if (!gsapRef) return;
    gsapRef.to(badge, {
      scale: 0,
      duration: 0.3,
      ease: "power3.out",
      overwrite: "auto",
      onComplete: () => {
        if (!shown) badge.textContent = "";
      },
    });
    applyDot(0.45, "expo.out");
  }

  import("gsap").then(({ default: gsap }) => {
    gsapRef = gsap;
    gsap.set([badge, dot], { xPercent: -50, yPercent: -50, x: -200, y: -200, transformOrigin: "50% 50%" });
    gsap.set(badge, { scale: 0 });
    gsap.set(dot, { scale: 1 });
    moveX = gsap.quickTo(badge, "x", { duration: 0.5, ease: "power3.out" });
    moveY = gsap.quickTo(badge, "y", { duration: 0.5, ease: "power3.out" });
    dotX = gsap.quickTo(dot, "x", { duration: 0.18, ease: "power3.out" });
    dotY = gsap.quickTo(dot, "y", { duration: 0.18, ease: "power3.out" });
  });

  function onMove(event) {
    moveX(event.clientX);
    moveY(event.clientY);
    dotX(event.clientX);
    dotY(event.clientY);
    const link = linkOf(event.target);
    const wasLink = overLink;
    overLink = Boolean(link);
    const zone = zoneOf(event.target);
    const next = zone ? labelFor(zone.getAttribute("data-cursor")) : "";
    if (next) showBadge(next);
    else hideBadge();
    if (wasLink !== overLink && !pressed) applyDot(0.45, "expo.out");
  }

  function onDown(event) {
    pressed = true;
    overLink = Boolean(linkOf(event.target));
    applyDot(0.15, "power2.out");
    if (!gsapRef) return;
    const zone = zoneOf(event.target);
    if (zone?.getAttribute("data-cursor") === "drag") {
      gsapRef.to(badge, { scale: 0.9, duration: 0.2, ease: "power2.out", overwrite: "auto" });
    }
  }

  function onUp() {
    pressed = false;
    applyDot(0.3, "expo.out");
    if (!gsapRef || !shown) return;
    gsapRef.to(badge, { scale: 1, duration: 0.2, ease: "expo.out", overwrite: "auto" });
  }

  function onScroll() {
    hideBadge();
  }

  document.addEventListener("pointermove", onMove);
  document.addEventListener("pointerdown", onDown);
  document.addEventListener("pointerup", onUp);
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
}
