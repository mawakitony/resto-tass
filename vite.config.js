import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { visualizer } from "rollup-plugin-visualizer";
import { fontPreloadPlugin } from "./scripts/font-preload.mjs";
import { siteHtmlPlugin } from "./scripts/site-html.mjs";
import { bootstrapSnapshotPlugin } from "./scripts/build-snapshot.mjs";
import { seoFilesPlugin } from "./scripts/build-seo.mjs";

const analyze = process.env.ANALYZE === "1";

export default defineConfig({
  plugins: [
    vue(),
    siteHtmlPlugin(),
    fontPreloadPlugin(),
    bootstrapSnapshotPlugin(),
    seoFilesPlugin(),
    analyze &&
      visualizer({
        filename: "tools-local/bundle-stats.json",
        template: "raw-data",
        gzipSize: true,
        brotliSize: false,
      }),
  ].filter(Boolean),
  define: {
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_I18N_FULL_INSTALL__: false,
    __VUE_I18N_LEGACY_API__: false,
    __INTLIFY_PROD_DEVTOOLS__: false,
    __VUE_I18N_PROD_DEVTOOLS__: false,
  },
  server: {
    port: 5173,
  },
  build: {
    modulePreload: {
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) =>
            !/admin|login|auth|mediaUpload|browser-image|projectDeck|cursorBadge|Lightbox|gsap|lenis|ReviewForm|fr-pages/i.test(dep)
        );
      },
    },
  },
});
