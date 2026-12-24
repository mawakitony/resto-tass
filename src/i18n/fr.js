import shell from "./fr-shell.js";
import pages from "./fr-pages.js";

/** Dictionnaire français complet, pour les scripts de build. L'app charge l'enveloppe d'abord. */
export default {
  ...shell,
  ...pages,
  home: { ...shell.home, ...pages.home },
};
