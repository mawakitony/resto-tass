function pick(files, pattern) {
  return files.find((name) => pattern.test(name) && !name.includes("latin-ext"));
}

export function fontPreloadPlugin() {
  return {
    name: "font-preload",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        if (!ctx.bundle) return [];
        const files = Object.values(ctx.bundle)
          .map((file) => file.fileName)
          .filter((name) => typeof name === "string" && name.endsWith(".woff2"));
        const wanted = [
          { file: pick(files, /geist-latin-400-normal-/), priority: "high" },
          { file: pick(files, /geist-latin-600-normal-/), priority: "high" },
          { file: pick(files, /fraunces-latin-400-italic-/), priority: "high" },
        ].filter((item) => item.file);
        return wanted.map(({ file, priority }) => ({
          tag: "link",
          injectTo: "head",
          attrs: {
            rel: "preload",
            as: "font",
            type: "font/woff2",
            href: `/${file}`,
            crossorigin: "anonymous",
            fetchpriority: priority,
          },
        }));
      },
    },
  };
}
