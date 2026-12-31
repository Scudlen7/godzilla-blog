import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import astroSage from "astro-sage";
import sageConfig from "./sage.config";

// A fully static site: `astro build` writes plain files to dist/ for any host.
export default defineConfig({
  site: new URL(sageConfig.site.url).origin,
  base: new URL(sageConfig.site.url).pathname,
  vite: {
    resolve: {
      alias: {
        "@sage/layouts/Layout.astro": fileURLToPath(
          new URL("./src/SiteLayout.astro", import.meta.url)
        ),
        "@sage/components/Header.astro": fileURLToPath(
          new URL("./src/blog/BlogHeader.astro", import.meta.url)
        ),
        "@sage/layouts/PostLayout.astro": fileURLToPath(
          new URL("./src/Article.astro", import.meta.url)
        ),
      },
    },
  },
  integrations: [
    astroSage(
      sageConfig,
      new URL("./src/Home.astro", import.meta.url),
      new URL("./src/Blog.astro", import.meta.url)
    ),
  ],
});
