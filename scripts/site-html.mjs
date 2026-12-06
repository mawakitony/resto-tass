import { site } from "../src/config/site.js";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function siteHtmlPlugin() {
  const values = {
    SITE_NAME: site.name,
    SITE_CITY: site.city,
    THEME_KEY: site.themeStorageKey,
    THEME_LIGHT: site.themeColors.light,
    THEME_DARK: site.themeColors.dark,
  };
  return {
    name: "site-html",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html.replace(/%([A-Z_]+)%/g, (match, key) => (key in values ? escapeHtml(values[key]) : match));
      },
    },
  };
}
