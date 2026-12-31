import { copyFile } from "node:fs/promises";
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  redirects: { "/vision/": "/about/", "/en/vision/": "/en/about/" },
  site: process.env.SITE_URL || undefined,
  integrations: [
    {
      name: "localized-404",
      hooks: {
        // Pages serves the nearest 404.html for missing paths in each language.
        "astro:build:done": async ({ dir }) => {
          await copyFile(
            new URL("en/404/index.html", dir),
            new URL("en/404.html", dir),
          );
        },
      },
    },
  ],
});
