import gsap from "gsap";

const TAP = 4;
const TOUCH_LOCK = 8;

function clampRot(value) {
  return Math.max(-40, Math.min(40, value));
}

function storageGet(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

export function attachProjectDeck(root, { onCommit, reduced }) {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hint = root.querySelector(".deck-badge");
  let hovering = false;
  let dragging = false;
  let pointer = null;
  let origin = null;
  let locked = "";
  let x = 0;
  let y = 0;
  let travel = 0;
  let card = null;
  let frame = 0;
  let samples = [];
  let pointerType = "mouse";
  let liftTimer = 0;
    let lifted = false;
    let armed = false;
  let suppressTimer = 0;
  let nudgeTimer = 0;
  let nudgePlayed = 0;
  let hintShown = false;
  let seen = false;
  let observer;

  function allCards() {
    return [...root.querySelectorAll(".card")];
  }

  function topCard() {
    return root.querySelector("[data-top]");
  }

  function placeOf(node) {
    if (node.classList.contains("is-0")) return 0;
    if (node.classList.contains("is-1")) return 1;
    if (node.classList.contains("is-2")) return 2;
    return "rest";
  }

  function poseFor(place) {
    const fan = hovering && fine && !reduced;
    const narrow = window.innerWidth < 768;
    if (place === 0) {
      return narrow
        ? { xPercent: -2, yPercent: 2, rotation: -8, scale: 1, autoAlpha: 1, shade: 0, z: 3 }
        : { xPercent: -8, yPercent: 2, rotation: -11, scale: 1, autoAlpha: 1, shade: 0, z: 3 };
    }
    if (place === 1) {
      return fan
        ? { xPercent: 8, yPercent: -4, rotation: 14, scale: 0.94, autoAlpha: 1, shade: 0.1, z: 2 }
        : { xPercent: 2, yPercent: -6, rotation: 11, scale: 0.94, autoAlpha: 1, shade: 0.16, z: 2 };
    }
    if (place === 2) {
      return fan
        ? { xPercent: -4, yPercent: 0, rotation: -2, scale: 0.88, autoAlpha: 1, shade: 0.28, z: 1 }
        : { xPercent: 0, yPercent: -10, rotation: 4, scale: 0.88, autoAlpha: 1, shade: 0.38, z: 1 };
    }
    return { xPercent: 8, yPercent: -12, rotation: 0, scale: 0.85, autoAlpha: 0, shade: 0, z: 0 };
  }

  function applyPose(node, pose, duration, ease = "expo.out") {
    node.style.zIndex = String(pose.z);
    node.style.pointerEvents = pose.autoAlpha === 0 ? "none" : placeOf(node) === 0 ? "" : "none";
    const shade = node.querySelector(".deck-shade");
    const vars = {
      x: 0,
      y: 0,
      xPercent: pose.xPercent,
      yPercent: pose.yPercent,
      rotation: pose.rotation,
      scale: pose.scale,
      autoAlpha: pose.autoAlpha,
      transformOrigin: "50% 50%",
    };
    if (duration > 0) {
      gsap.to(node, { ...vars, duration, ease, overwrite: "auto" });
      if (shade) gsap.to(shade, { opacity: pose.shade, duration, ease, overwrite: "auto" });
    } else {
      gsap.set(node, vars);
      if (shade) gsap.set(shade, { opacity: pose.shade });
    }
  }

  function layout(duration = 0, ease = "expo.out") {
    for (const node of allCards()) {
      if (node.dataset.animating === "1") continue;
      if (dragging && (node === card || node.classList.contains("is-1"))) continue;
      if (node.dataset.nudging === "1") continue;
      const thrown = node.dataset.thrown === "1";
      delete node.dataset.thrown;
      const place = placeOf(node);
      const pose = poseFor(place);
      if (thrown && (place === 1 || place === 2)) {
        gsap.set(node, { x: 0, y: 0, scale: 0.85, autoAlpha: 0, yPercent: pose.yPercent, rotation: 0, transformOrigin: "50% 50%" });
        applyPose(node, pose, seen ? 0.5 : 0, ease);
        continue;
      }
      if (thrown) {
        applyPose(node, pose, 0);
        continue;
      }
      const fromRest = node.dataset.was === "rest" && place === 2;
      if (fromRest) {
        gsap.set(node, { scale: 0.85, autoAlpha: 0, yPercent: -8, x: 0, y: 0 });
      }
      applyPose(node, pose, duration, ease);
    }
    for (const node of allCards()) node.dataset.was = String(placeOf(node));
  }

  function offX(node, currentX, dir) {
    const rect = node.getBoundingClientRect();
    if (dir < 0) return -80 - (rect.right - currentX);
    return window.innerWidth + 80 - (rect.left - currentX);
  }

  function velocity() {
    if (samples.length < 2) return { vx: 0, vy: 0 };
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt <= 0) return { vx: 0, vy: 0 };
    return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
  }

  function markMoved() {
    root.dataset.dragged = "1";
    window.clearTimeout(suppressTimer);
    suppressTimer = window.setTimeout(() => {
      delete root.dataset.dragged;
    }, 800);
  }

  function dropLift(duration = 0.4) {
    window.clearTimeout(liftTimer);
    liftTimer = 0;
    if (!lifted || !card) return;
    lifted = false;
    const lift = card.querySelector(".deck-lift");
    gsap.to(card, { scale: 1, duration, ease: "expo.out", overwrite: "auto" });
    if (lift) gsap.to(lift, { opacity: 0, duration, ease: "expo.out", overwrite: "auto" });
  }

  function paint() {
    frame = 0;
    if (!card) return;
    const front = poseFor(0);
    const rot = clampRot(front.rotation + x * 0.06);
    gsap.set(card, { x, y, rotation: rot, transformOrigin: "50% 50%" });
    const behind = root.querySelector(".card.is-1");
    if (!behind || behind === card) return;
    const width = card.offsetWidth || 1;
    const n = Math.min(1, Math.abs(x) / (0.6 * width));
    const from = poseFor(1);
    gsap.set(behind, {
      scale: from.scale + (front.scale - from.scale) * n,
      rotation: from.rotation + (front.rotation - from.rotation) * n,
      yPercent: from.yPercent + (front.yPercent - from.yPercent) * n,
      xPercent: from.xPercent + (front.xPercent - from.xPercent) * n,
      transformOrigin: "50% 50%",
    });
    const shade = behind.querySelector(".deck-shade");
    if (shade) gsap.set(shade, { opacity: from.shade * (1 - n) });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function swiped() {
    return storageGet("deck-swiped") === "1";
  }

  function nudgeCount() {
    return Number(storageGet("deck-nudges") || 0) || 0;
  }

  function deckVisible() {
    const rect = root.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.height > 0;
  }

  function nudgeBlocked() {
    if (reduced || dragging || swiped() || nudgeCount() >= 3) return true;
    if (document.hidden) return true;
    if (navigator.connection?.saveData) return true;
    if (hovering || root.matches(":hover")) return true;
    if (root.contains(document.activeElement)) return true;
    if (!deckVisible()) return true;
    return false;
  }

  function stopNudge() {
    window.clearTimeout(nudgeTimer);
    nudgeTimer = 0;
    const node = topCard();
    if (node?.dataset.nudging === "1") {
      gsap.killTweensOf(node);
      delete node.dataset.nudging;
      gsap.set(node, { x: 0, rotation: 0 });
    }
  }

  function hideHint() {
    if (!hint) return;
    gsap.to(hint, { y: 8, autoAlpha: 0, duration: 0.4, ease: "power2.in", overwrite: "auto" });
  }

  function showHint() {
    if (!hint || hintShown || swiped()) return;
    hintShown = true;
    gsap.set(hint, { autoAlpha: 1, y: 0 });
  }

  function playNudge() {
    if (nudgeBlocked()) {
      armNudge(7000);
      return;
    }
    const node = topCard();
    if (!node) return;
    const count = nudgeCount();
    storageSet("deck-nudges", String(count + 1));
    if (count === 0) showHint();
    node.dataset.nudging = "1";
    nudgePlayed += 1;
    gsap.timeline({
      onComplete: () => {
        delete node.dataset.nudging;
        gsap.set(node, { x: 0, rotation: poseFor(0).rotation });
        armNudge(7000);
      },
    })
      .to(node, { x: -28, rotation: poseFor(0).rotation - 2.2, duration: 0.42, ease: "power2.out", force3D: true })
      .to(node, { x: 20, rotation: poseFor(0).rotation + 1.4, duration: 0.5, ease: "power2.inOut", force3D: true })
      .to(node, { x: 0, rotation: poseFor(0).rotation, duration: 1, ease: "elastic.out(1, 0.5)", force3D: true });
  }

  function armNudge(delay) {
    window.clearTimeout(nudgeTimer);
    if (reduced || swiped() || nudgeCount() >= 3) return;
    nudgeTimer = window.setTimeout(playNudge, delay);
  }

  function remember(event) {
    const now = performance.now();
    samples.push({ t: now, x: event.clientX, y: event.clientY });
    while (samples.length && now - samples[0].t > 100) samples.shift();
  }

  function onDown(event) {
    if (reduced || pointer !== null) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const node = topCard();
    if (!node || !node.contains(event.target)) return;
    stopNudge();
    pointer = event.pointerId;
    pointerType = event.pointerType;
    origin = { x: event.clientX, y: event.clientY };
    card = node;
    locked = "";
    x = 0;
    y = 0;
    travel = 0;
    samples = [];
    lifted = false;
    armed = false;
    remember(event);
    gsap.killTweensOf(node);
    window.clearTimeout(liftTimer);
    liftTimer = window.setTimeout(() => {
      if (!card || travel > TAP) return;
      lifted = true;
      armed = true;
      const lift = card.querySelector(".deck-lift");
      gsap.to(card, { scale: 1.03, duration: 0.35, ease: "expo.out", overwrite: "auto" });
      if (lift) gsap.to(lift, { opacity: 1, duration: 0.35, ease: "expo.out", overwrite: "auto" });
    }, 180);
  }

  function onMove(event) {
    if (event.pointerId !== pointer || !origin || !card) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    travel = Math.max(travel, Math.hypot(dx, dy));
    const gate = pointerType === "touch" ? TOUCH_LOCK : TAP;
    if (!locked) {
      if (!armed && travel < gate) return;
      locked = armed || Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (locked === "y") {
        if (travel > TAP) markMoved();
        dropLift(0.4);
        armed = false;
        pointer = null;
        origin = null;
        card = null;
        return;
      }
      dragging = true;
      card.setPointerCapture?.(event.pointerId);
    }
    remember(event);
    x = dx;
    y = pointerType === "touch" ? 0 : dy * 0.2;
    if (travel > TAP) markMoved();
    schedule();
  }

  function finishMove(node, dir, fromThrow) {
    if (fromThrow) {
      storageSet("deck-swiped", "1");
      hideHint();
    }
    stopNudge();
    gsap.set(node, { x: 0, y: 0, rotation: 0, scale: 0.85, autoAlpha: 0 });
    node.dataset.thrown = "1";
    delete node.dataset.animating;
    onCommit?.(dir);
  }

  function onUp(event) {
    if (event.pointerId !== pointer) return;
    const node = card;
    const moved = travel > TAP;
    const { vx, vy } = velocity();
    const width = node?.offsetWidth || 1;
    const byDistance = Math.abs(x) > 0.3 * width;
    const bySpeed = x !== 0 && Math.sign(vx) === Math.sign(x) && Math.abs(vx) > 800;
    const fly = locked === "x" && (byDistance || bySpeed);
    pointer = null;
    origin = null;
    card = null;
    dragging = false;
    locked = "";
    samples = [];
    dropLift(0.4);
    if (moved) markMoved();
    if (!node) return;
    armed = false;
    if (!fly) {
      if (moved || x || y) {
        const pose = poseFor(0);
        gsap.to(node, {
          x: 0,
          y: 0,
          xPercent: pose.xPercent,
          yPercent: pose.yPercent,
          rotation: pose.rotation,
          scale: pose.scale,
          duration: 1,
          ease: "elastic.out(1, 0.6)",
          overwrite: "auto",
        });
        layout(0.9);
      }
      armNudge(7000);
      return;
    }
    const dir = x < 0 ? 1 : -1;
    const target = offX(node, x, x < 0 ? -1 : 1);
    const distance = Math.abs(target - x);
    const duration = bySpeed ? Math.max(0.3, Math.min(0.8, distance / Math.abs(vx))) : 0.45;
    const yTarget = bySpeed ? y + vy * 0.1 : y;
    node.style.zIndex = "6";
    node.dataset.animating = "1";
    if (pointerType === "touch") {
      try {
        navigator.vibrate?.(8);
      } catch {
        /* ignore */
      }
    }
    gsap.to(node, {
      x: target,
      y: yTarget,
      duration,
      ease: "power2.out",
      overwrite: "auto",
      onUpdate: () => gsap.set(node, { rotation: clampRot(poseFor(0).rotation + gsap.getProperty(node, "x") * 0.06) }),
      onComplete: () => finishMove(node, dir, true),
    });
  }

  function exitNext() {
    const node = topCard();
    if (!node) return;
    stopNudge();
    if (reduced) {
      gsap.to(node, {
        autoAlpha: 0,
        duration: 0.15,
        onComplete: () => {
          gsap.set(node, { autoAlpha: 1 });
          onCommit?.(1);
        },
      });
      return;
    }
    const target = offX(node, 0, -1);
    node.style.zIndex = "6";
    node.dataset.animating = "1";
    gsap.to(node, {
      x: target,
      y: -24,
      duration: 0.6,
      ease: "power3.inOut",
      overwrite: "auto",
      onUpdate: () => gsap.set(node, { rotation: clampRot(gsap.getProperty(node, "x") * 0.06) }),
      onComplete: () => finishMove(node, 1, false),
    });
  }

  function enterPrev() {
    const node = topCard();
    if (!node) return;
    stopNudge();
    const count = allCards().length;
    const current = Number(node.dataset.index || 0);
    const incoming = allCards().find((item) => Number(item.dataset.index) === (current - 1 + count) % count);
    if (!incoming) return;
    if (reduced) {
      gsap.to(node, {
        autoAlpha: 0,
        duration: 0.15,
        onComplete: () => {
          gsap.set(node, { autoAlpha: 1 });
          onCommit?.(-1);
        },
      });
      return;
    }
    const start = offX(incoming, 0, -1);
    gsap.set(incoming, { x: start, y: -24, rotation: -24, autoAlpha: 1, scale: 1, zIndex: 6, transformOrigin: "50% 50%" });
    incoming.dataset.animating = "1";
    onCommit?.(-1);
    gsap.to(incoming, {
      x: 0,
      y: 0,
      rotation: 0,
      duration: 0.85,
      ease: "expo.out",
      overwrite: "auto",
      onComplete: () => {
        delete incoming.dataset.animating;
        if (placeOf(incoming) === 0) gsap.set(incoming, { clearProps: "transform" });
      },
    });
  }

  function onClick(event) {
    if (root.dataset.dragged !== "1") return;
    event.preventDefault();
    event.stopPropagation();
    window.clearTimeout(suppressTimer);
    delete root.dataset.dragged;
  }

  function onFocusIn() {
    stopNudge();
  }

  function onHide() {
    if (document.hidden) stopNudge();
    else armNudge(nudgePlayed ? 7000 : 4000);
  }

  function onEnter() {
    hovering = true;
    stopNudge();
    if (!dragging) layout(0.9);
  }

  function onLeave() {
    hovering = false;
    if (!dragging) layout(0.8);
    armNudge(4000);
  }

  if (!reduced && fine) {
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
  }

  function blockNativeDrag(event) {
    if (armed || dragging || event.type === "dragstart") event.preventDefault();
  }

  const onResize = () => {
    if (!dragging) layout(0.4);
  };
  window.addEventListener("resize", onResize);

  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onUp);
  root.addEventListener("click", onClick, true);
  root.addEventListener("dragstart", blockNativeDrag);
  root.addEventListener("contextmenu", blockNativeDrag);
  root.addEventListener("focusin", onFocusIn);
  document.addEventListener("visibilitychange", onHide);

  observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) {
      stopNudge();
      return;
    }
    armNudge(nudgePlayed ? 7000 : 4000);
  }, { threshold: 0.2 });
  observer.observe(root);

  const rect = root.getBoundingClientRect();
  seen = rect.bottom > 0 && rect.top < window.innerHeight;
  if (!seen && !reduced) {
    const spin = [-14, 10, -6];
    const fromY = Math.min(window.innerHeight * 0.5, 480);
    allCards().forEach((node, index) => {
      const pose = poseFor(placeOf(node));
      gsap.fromTo(
        node,
        { y: fromY, rotation: spin[index] ?? 0, autoAlpha: pose.autoAlpha },
        {
          y: 0,
          xPercent: pose.xPercent,
          yPercent: pose.yPercent,
          rotation: pose.rotation,
          scale: pose.scale,
          autoAlpha: pose.autoAlpha,
          duration: 1.1,
          delay: index * 0.08,
          ease: "expo.out",
        }
      );
    });
  } else {
    layout(0);
  }
  for (const node of allCards()) node.dataset.was = String(placeOf(node));
  if (!reduced && deckVisible() && !swiped() && nudgeCount() < 3) armNudge(4000);

  return {
    layout,
    next: exitNext,
    prev: enterPrev,
    destroy() {
      stopNudge();
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(liftTimer);
      window.clearTimeout(suppressTimer);
      observer?.disconnect();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("dragstart", blockNativeDrag);
      root.removeEventListener("contextmenu", blockNativeDrag);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("resize", onResize);
    },
  };
}
