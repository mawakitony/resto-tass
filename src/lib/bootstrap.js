/**
 * Instantané de build (scripts/build-snapshot.mjs), lu avant le premier rendu.
 * Absent ou en échec : aucun bandeau réservé, sections en squelette comme sans instantané.
 */
function readBootstrap() {
  const raw = typeof window !== "undefined" ? window.__RESTO_BOOTSTRAP__ : null;
  const value = raw && typeof raw === "object" ? raw : {};
  return {
    generatedAt: typeof value.generatedAt === "string" ? value.generatedAt : null,
    demo: value.demo === true,
    settings: value.settings && typeof value.settings === "object" ? value.settings : null,
    promotions: Array.isArray(value.promotions) ? value.promotions : [],
    nextEvent: value.nextEvent && typeof value.nextEvent === "object" ? value.nextEvent : null,
    featuredItem: value.featuredItem && typeof value.featuredItem === "object" ? value.featuredItem : null,
    galleryItems: Array.isArray(value.galleryItems) ? value.galleryItems : [],
    counts: value.counts && typeof value.counts === "object" ? value.counts : {},
  };
}

export const bootstrap = readBootstrap();

/** Vrai seulement si l'instantané a été généré (le repli d'échec n'a pas de date). */
export const hasSnapshot = Boolean(bootstrap.generatedAt);

/** Nombre connu au build, sinon null (inconnu ≠ zéro). */
export function snapshotCount(key) {
  const value = bootstrap.counts[key];
  return Number.isFinite(value) ? value : null;
}
