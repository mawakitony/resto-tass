export function attachMarquee(root) {
  if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const track = root.querySelector(".ui-marquee-track");
  if (!track) return () => {};
  root.classList.add("is-driven");

  let alive = true;
  let stop = () => {};

  import("gsap").then(({ default: gsap }) => {
    if (!alive) return;
    let current = 38;
    let boost = 0;
    let dir = -1;
    let x = 0;
    let hovering = false;
    let visible = false;
    let width = track.scrollWidth / 2;
    let lastY = window.scrollY;
    let lastTime = performance.now();

    const measure = () => {
      width = track.scrollWidth / 2;
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      const dy = window.scrollY - lastY;
      if (dy) {
        dir = dy > 0 ? -1 : 1;
        boost = Math.min(Math.abs(dy) / Math.max(dt, 0.001) / 150, 8);
      } else {
        boost *= 0.94;
      }
      lastY = window.scrollY;
      lastTime = now;
      const target = !visible || hovering ? 0 : 38;
      current += (target - current) * 0.08;
      if (!visible || !width) return;
      x += dir * current * (1 + boost) * dt;
      if (x <= -width) x += width;
      if (x > 0) x -= width;
      track.style.transform = `translate3d(${x}px,0,0)`;
    };

    const pause = () => {
      hovering = true;
    };
    const resume = () => {
      hovering = false;
    };
    root.addEventListener("pointerenter", pause);
    root.addEventListener("pointerleave", resume);
    root.addEventListener("focusin", pause);
    root.addEventListener("focusout", resume);
    let running = false;
    const sync = () => {
      if (visible && !running) {
        measure();
        lastTime = performance.now();
        gsap.ticker.add(tick);
        running = true;
      } else if (!visible && running) {
        gsap.ticker.remove(tick);
        running = false;
      }
    };
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      sync();
    });
    observer.observe(root);
    window.addEventListener("resize", measure);

    stop = () => {
      gsap.ticker.remove(tick);
      root.removeEventListener("pointerenter", pause);
      root.removeEventListener("pointerleave", resume);
      root.removeEventListener("focusin", pause);
      root.removeEventListener("focusout", resume);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  });

  return () => {
    alive = false;
    stop();
  };
}
