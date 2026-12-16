export function attachWordmark(root, { reveal, wave }) {
  if (!root) return () => {};
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    root.classList.remove("is-reveal");
    return () => {};
  }

  const letters = () => [...root.querySelectorAll(".wm-i")];
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let cancelled = false;
  let observer;
  let gsapRef = null;
  let drivers = [];

  function heightOf(letter) {
    return letter.getBoundingClientRect().height || letter.offsetHeight || 1;
  }

  function ensureDrivers() {
    if (!gsapRef || drivers.length) return;
    // Sans y/yPercent explicites, GSAP fige le translateY(120%) CSS de .is-reveal en y inline : lettres invisibles.
    gsapRef.set(letters(), { transformOrigin: "50% 100%", y: 0, yPercent: root.classList.contains("is-reveal") ? 120 : 0 });
    drivers = letters().map((letter) => ({
      letter,
      y: gsapRef.quickTo(letter, "y", { duration: 0.6, ease: "power3.out" }),
      skew: gsapRef.quickTo(letter, "skewX", { duration: 0.6, ease: "power3.out" }),
    }));
  }

  function paint(clientX) {
    if (!gsapRef) return;
    ensureDrivers();
    const width = root.getBoundingClientRect().width || 1;
    const radius = width / 5;
    drivers.forEach(({ letter, y, skew }) => {
      const rect = letter.getBoundingClientRect();
      const distance = clientX - (rect.left + rect.width / 2);
      const influence = Math.max(0, 1 - Math.abs(distance) / radius);
      const amount = influence * influence * (3 - 2 * influence);
      y(-amount * 0.18 * heightOf(letter));
      skew(-(distance / radius) * influence * 14);
      letter.classList.toggle("is-hot", amount > 0.9);
    });
  }

  function reset() {
    drivers.forEach(({ letter, y, skew }) => {
      y(0);
      skew(0);
      letter.classList.remove("is-hot");
    });
  }

  function onMove(event) {
    if (event.pointerType === "touch") return;
    paint(event.clientX);
  }

  function onLeave() {
    reset();
  }

  function onTouch(event) {
    if (event.pointerType !== "touch" || !gsapRef) return;
    const mask = event.target instanceof Element ? event.target.closest(".wm-c") : null;
    const letter = mask?.querySelector(".wm-i");
    if (!letter) return;
    const jump = -0.22 * heightOf(letter);
    const tilt = (Math.random() * 16) - 8;
    gsapRef.killTweensOf(letter);
    gsapRef.to(letter, {
      y: jump,
      skewX: tilt,
      duration: 0.16,
      ease: "power2.out",
      overwrite: true,
      transformOrigin: "50% 100%",
      onComplete: () => {
        gsapRef.to(letter, { y: 0, skewX: 0, duration: 0.4, ease: "expo.out", overwrite: true });
      },
    });
  }

  function playReveal() {
    import("gsap").then(({ default: gsap }) => {
      if (cancelled) return;
      gsapRef = gsap;
      gsap.fromTo(
        letters(),
        { yPercent: 120 },
        {
          yPercent: 0,
          duration: 1.2,
          stagger: 0.04,
          ease: "expo.out",
          overwrite: true,
          onComplete: () => root.classList.remove("is-reveal"),
        }
      );
    });
  }

  if (wave) {
    import("gsap").then(({ default: gsap }) => {
      if (cancelled) return;
      gsapRef = gsap;
      ensureDrivers();
    });
    if (fine) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
    }
    root.addEventListener("pointerdown", onTouch);
  }

  if (reveal) {
    const rect = root.getBoundingClientRect();
    const already = rect.bottom > 0 && rect.top < window.innerHeight * 0.95;
    if (already) {
      root.classList.remove("is-reveal");
    } else {
      observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        playReveal();
      }, { rootMargin: "0px 0px -5% 0px", threshold: 0 });
      observer.observe(root);
    }
  }

  return () => {
    cancelled = true;
    observer?.disconnect();
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerleave", onLeave);
    root.removeEventListener("pointerdown", onTouch);
    if (gsapRef) gsapRef.killTweensOf(letters());
  };
}
