import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fontPreloadPlugin } from "./scripts/font-preload.mjs";
import { siteHtmlPlugin } from "./scripts/site-html.mjs";

export default defineConfig({
  plugins: [vue(), siteHtmlPlugin(), fontPreloadPlugin()],
  server: {
    port: 5173,
  },
  build: {
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter((dep) => !/admin|login|auth|mediaUpload|browser-image|projectDeck|cursorBadge|Lightbox|gsap|lenis/i.test(dep));
      },
    },
  },
});
