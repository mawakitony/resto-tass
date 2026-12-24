import { createI18n } from "vue-i18n";
import frShell from "./fr-shell.js";

export const i18n = createI18n({
  legacy: false,
  locale: "fr",
  fallbackLocale: "fr",
  messages: { fr: frShell },
});

let pageMessages = null;

/** Textes des pages et des sections sous le premier écran. Hors du chargement initial. */
export function loadPageMessages() {
  if (!pageMessages) {
    pageMessages = import("./fr-pages.js").then((mod) => {
      i18n.global.mergeLocaleMessage("fr", mod.default);
    });
  }
  return pageMessages;
}
