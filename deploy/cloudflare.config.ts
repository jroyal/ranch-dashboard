import { defineConfig } from "cf/config"

export default defineConfig(({ mode }) => ({
  worker: {
    name: "ranch-dashboard",
    ...(mode === "preview"
      ? { entrypoint: "./preview.mjs", env: { ASSETS: { type: "assets" } } }
      : {}),
    compatibilityDate: "2026-07-25",
    workersDev: false,
    previewUrls: true,
    assets: {
      ...(mode === "preview" ? { runWorkerFirst: ["/api/*"] } : {}),
      notFoundHandling: "single-page-application",
    },
  },
}))
