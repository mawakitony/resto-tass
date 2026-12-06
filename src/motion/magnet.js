export function attachMagnet(nodes) {
  const list = [...nodes];
  if (!list.length) return () => {};
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduced) return () => {};

  let alive = true;
  const cleanups = [];

  import("gsap").then(({ default: gsap }) => {
    if (!alive) return;
    list.forEach((node) => {
      const move = (x, y) => {
        gsap.to(node, {
          x,
          y,
          duration: 0.8,
          ease: "elastic.out(1, 0.35)",
          overwrite: "auto",
        });
      };
      const onMove = (event) => {
        if (event.pointerType !== "mouse") return;
        const rect = node.getBoundingClientRect();
        const currentX = Number(gsap.getProperty(node, "x")) || 0;
        const currentY = Number(gsap.getProperty(node, "y")) || 0;
        const dx = event.clientX - (rect.left + rect.width / 2 - currentX);
        const dy = event.clientY - (rect.top + rect.height / 2 - currentY);
        move(dx * 0.35, dy * 0.35);
      };
      const onLeave = (event) => {
        if (event.pointerType && event.pointerType !== "mouse") return;
        move(0, 0);
      };
      node.addEventListener("pointermove", onMove);
      node.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        node.removeEventListener("pointermove", onMove);
        node.removeEventListener("pointerleave", onLeave);
        gsap.killTweensOf(node);
        gsap.set(node, { clearProps: "transform" });
      });
    });
  });

  return () => {
    alive = false;
    cleanups.forEach((fn) => fn());
  };
}
