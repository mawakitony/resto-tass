// Seul endroit où le nom provisoire est écrit. Lu aussi par vite.config.js (Node) : pas d'import.meta ici.
export const site = {
  name: "Bar Resto",
  city: "Lomé",
  countryCode: "TG",
  timezone: "Africa/Lome",
  currency: "FCFA",
  locale: "fr",
  themeStorageKey: "resto-theme",
  themeColors: { light: "#f6f3ee", dark: "#121110" },
  /* « animation » : scène codée du hero. « photo » : photo seule. Pas de champ en base. */
  heroVisual: "animation",
};
