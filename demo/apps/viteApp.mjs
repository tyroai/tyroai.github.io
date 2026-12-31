// Alt uygulamaların ortak Vite ayarı: `apps/<kimlik>` kaynağı `tyroai.github.io/<kimlik>/` yolunda,
// çıktı `dist/<kimlik>/` (ana uygulamanın derlemesinden sonra, aynı Pages yayını). MSAL ve Copilot
// istemcisi ana demonun sahteleriyle değişir: alt uygulamalarda giriş yok, sohbet kurgusal.
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { tyroPassage } from "./passagePlugin.mjs"

const at = (rel) => fileURLToPath(new URL(`../../${rel}`, import.meta.url))

export function appConfig(id, { port, tailwind = true, extra = {} } = {}) {
  return defineConfig({
    root: at(`apps/${id}`),
    base: `/${id}/`,
    plugins: [react(), ...(tailwind ? [tailwindcss()] : []), tyroPassage()],
    define: { __APP_VERSION__: JSON.stringify("demo") },
    resolve: {
      alias: [
        { find: /^@\//, replacement: `${at(`apps/${id}/src`)}/` },
        { find: /^@azure\/msal-browser$/, replacement: at("demo/shims/msal-browser.js") },
        { find: /^@microsoft\/agents-copilotstudio-client$/, replacement: at("demo/shims/copilot-client.js") },
      ],
    },
    server: { port, strictPort: true },
    build: { outDir: at(`dist/${id}`), emptyOutDir: true, chunkSizeWarningLimit: 6000 },
    ...extra,
  })
}
