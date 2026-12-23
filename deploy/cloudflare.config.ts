import { defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "ranch-dashboard",
    compatibilityDate: "2026-07-25",
    workersDev: false,
    previewUrls: false,
    assets: {
      notFoundHandling: "single-page-application",
    },
  },
})
