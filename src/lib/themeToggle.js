import { site } from "../config/site.js";

const STORAGE_KEY = site.themeStorageKey;

function resolve(value) {
  return value === "sombre" ? "sombre" : "clair";
}

function readStored() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "clair" || value === "sombre") return value;
  } catch {}
  return "clair";
}

export function isDarkTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

export function applyTheme(value = readStored()) {
  const next = resolve(value);
  const root = document.documentElement;
  if (next === "sombre") root.setAttribute("data-theme", "dark");
  else root.removeAttribute("data-theme");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const color = getComputedStyle(root).getPropertyValue("--theme-color").trim();
    meta.setAttribute("content", color || (next === "sombre" ? site.themeColors.dark : site.themeColors.light));
  }
  return next;
}

export async function toggleTheme(event) {
  const next = isDarkTheme() ? "clair" : "sombre";
  const run = () => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    applyTheme(next);
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !document.startViewTransition) {
    run();
    return next;
  }
  const x = event?.clientX ?? window.innerWidth / 2;
  const y = event?.clientY ?? window.innerHeight / 2;
  const max = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(run);
  try {
    await transition.ready;
    document.documentElement.animate(
      {
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${max}px at ${x}px ${y}px)`],
      },
      {
        duration: 500,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  } catch {}
  return next;
}
