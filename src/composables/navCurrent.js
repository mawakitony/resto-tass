export function isNavCurrent(route, to) {
  const path = typeof to === "string" ? to.split("#")[0] || "/" : to.path || "/";
  const hash = typeof to === "string" ? (to.includes("#") ? `#${to.slice(to.indexOf("#") + 1)}` : "") : to.hash || "";
  if (hash) return route.path === path && route.hash === hash;
  return route.path === path;
}
