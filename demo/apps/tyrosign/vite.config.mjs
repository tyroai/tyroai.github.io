import { fileURLToPath } from "node:url"
import { appConfig } from "../viteApp.mjs"
// Kendi önbelleği: paralel çalışan diğer alt uygulama sunucularıyla çakışmasın (504 Outdated Optimize Dep).
// html2canvas/qrcode tembel yüklenir; baştan ön-derlenir.
export default appConfig("tyrosign", {
  port: 5176,
  tailwind: false,
  extra: {
    cacheDir: fileURLToPath(new URL("../../../node_modules/.vite-tyrosign", import.meta.url)),
    optimizeDeps: { include: ["html2canvas", "qrcode"] },
  },
})
