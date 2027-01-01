import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { buildInfo } from "./scripts/vite/buildInfo.mjs"
import { iconShards } from "./scripts/vite/iconShards.mjs"
import { mainFace } from "./demo/apps/facePlugin.mjs"
import { realGlass } from "./demo/apps/glassPlugin.mjs"
import { tyroKayit } from "./demo/apps/kayitPlugin.mjs"
import { tyroPassage } from "./demo/apps/passagePlugin.mjs"
import { bootScreen } from "./demo/vite/bootScreen.mjs"
import { bundles, freshBundles } from "./demo/vite/bundles.mjs"

const r = (p) => fileURLToPath(new URL(p, import.meta.url))

// Demo yapılandırması. Kaynak uygulamanın PWA, ön yükleme ve parça gruplama eklentileri yok: servis çalışanı
// Pages'te bayat sürüm riski taşır; açılış ekranı ve paketler demo/vite altında.
export default defineConfig({
  // tyroai.github.io kök adreste yayınlanır (kuruluş sitesi).
  base: "/",
  plugins: [react(), tailwindcss(), buildInfo(), iconShards(), mainFace(), bootScreen(), tyroPassage(), tyroKayit("tyro"), realGlass(), freshBundles()],
  resolve: {
    alias: [
      // Ortak kurgu dünya (kadro, ofisler, şirketler): yalnız gereken dosya alınır
      { find: /^@tyro\/world\/(.*)$/, replacement: r("./packages/tyro-world/src") + "/$1" },
      // Giriş ve Graph/Dataverse katmanının sahte karşılıkları (demo/shims). Tam eşleşme: alt yollar
      // (`/redirect-bridge`) ayrı eşlenir.
      {
        find: /^@azure\/msal-browser\/redirect-bridge$/,
        replacement: r("./demo/shims/msal-redirect-bridge.js"),
      },
      { find: /^@azure\/msal-browser$/, replacement: r("./demo/shims/msal-browser.js") },
      { find: /^@azure\/msal-react$/, replacement: r("./demo/shims/msal-react.jsx") },
      {
        find: /^@microsoft\/agents-copilotstudio-client$/,
        replacement: r("./demo/shims/copilot-client.js"),
      },
      { find: /^virtual:pwa-register\/react$/, replacement: r("./demo/shims/pwa-register-react.js") },
      // Bütün ailede tek yazı tipi: Onest (bkz. packages/tyro-ui/src/inter.css)
      { find: /^@fontsource-variable\/inter$/, replacement: r("./packages/tyro-ui/src/inter.css") },
      { find: "@demo", replacement: r("./demo") },
      { find: "@", replacement: r("./src") },
    ],
  },
  build: {
    chunkSizeWarningLimit: 6500,
    rolldownOptions: { output: { codeSplitting: bundles } },
  },
  // Bağımlılık taraması yalnız ana uygulamadan başlar; kitin vitrini ve alt uygulamalar kendi sunucularında.
  optimizeDeps: { entries: ["index.html"] },
  // Alt uygulamalar ve eşitlemenin geçici klasörü bu sunucuyu yeniden başlatmasın.
  server: { port: 5173, strictPort: false, watch: { ignored: ["**/.sync-tmp/**", "**/apps/**"] } },
})
