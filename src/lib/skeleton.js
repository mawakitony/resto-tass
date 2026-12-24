const LOREM =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris";

/** Texte de remplacement (rendu transparent) de `length` caractères, à la chasse moyenne d'un texte réel. */
export function ph(length) {
  return LOREM.slice(0, length).trim();
}

/**
 * Gabarits des squelettes de l'accueil, calés sur le contenu de démonstration publié
 * (6 pôles, 1 événement, 4 vedettes, 1 promo, 2 événements passés, 8 photos).
 * Longueurs = nombre de caractères des textes types.
 */
export const homeSkeleton = {
  poles: [
    { name: 3, tagline: 21 },
    { name: 10, tagline: 15 },
    { name: 10, tagline: 16 },
    { name: 9, tagline: 17 },
    { name: 15, tagline: 27 },
    { name: 18, tagline: 24 },
  ],
  poleHours: 25,
  event: { date: 30, title: 11, subtitle: 20, meta: [3, 17] },
  featured: [
    { pole: 3, name: 11, description: 30, price: 10 },
    { pole: 10, name: 14, description: 31, price: 10 },
    { pole: 10, name: 15, description: 41, price: 10 },
    { pole: 9, name: 16, description: 27, price: 10 },
  ],
  /* Sur grand écran la hauteur de la carte promo suit le ratio de son image. */
  promo: { title: 10, body: 61, until: 22, imageRatio: 1600 / 1067 },
  pastCount: 2,
  /* Rapports largeur / hauteur des 8 premières photos de la galerie de démo. */
  gallery: [1600 / 1200, 1600 / 1200, 1600 / 1067, 1600 / 1067, 1600 / 2400, 1600 / 1000, 1600 / 1067, 1600 / 1177],
};
