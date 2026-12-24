import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { fontPreloadPlugin } from "./scripts/font-preload.mjs";
import { siteHtmlPlugin } from "./scripts/site-html.mjs";
import { bootstrapSnapshotPlugin } from "./scripts/build-snapshot.mjs";
import { seoFilesPlugin } from "./scripts/build-seo.mjs";

export default defineConfig({
  plugins: [vue(), siteHtmlPlugin(), fontPreloadPlugin(), bootstrapSnapshotPlugin(), seoFilesPlugin()],
  server: {
    port: 5173,
  },
  build: {
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter((dep) => !/admin|login|auth|mediaUpload|browser-image|projectDeck|cursorBadge|Lightbox|gsap|lenis|ReviewForm|heroScene/i.test(dep));
      },
    },
  },
});
