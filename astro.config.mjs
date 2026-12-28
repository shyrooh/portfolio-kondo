import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  redirects: { "/vision/": "/about/" },
  site: process.env.SITE_URL || undefined,
});
