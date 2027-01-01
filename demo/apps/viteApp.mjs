// Alt uygulamaların ortak Vite ayarı: `apps/<kimlik>` kaynağı `tyroai.github.io/<kimlik>/` yolunda,
// çıktı `dist/<kimlik>/` (ana uygulamanın derlemesinden sonra, aynı Pages yayını). MSAL ve Copilot
// istemcisi ana demonun sahteleriyle değişir: alt uygulamalarda giriş yok, sohbet kurgusal.
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { appFace } from "./facePlugin.mjs"
import { realGlass } from "./glassPlugin.mjs"
import { tyroKayit } from "./kayitPlugin.mjs"
import { tyroPassage } from "./passagePlugin.mjs"

const at = (rel) => fileURLToPath(new URL(`../../${rel}`, import.meta.url))

/** Ortak kit, kurgusal dünya ve marka: yerli uygulamalar `@tyro/ui`, `@tyro/world`, `@tyro/brand/…` diye alır. */
export const SHARED = [
  { find: /^@tyro\/ui$/, replacement: at("packages/tyro-ui/src/index.js") },
  { find: /^@tyro\/ui\//, replacement: `${at("packages/tyro-ui/src")}/` },
  { find: /^@tyro\/world$/, replacement: at("packages/tyro-world/src/index.js") },
  { find: /^@tyro\/world\//, replacement: `${at("packages/tyro-world/src")}/` },
  // Bütün ailede tek yazı tipi: Inter isteyen kaynak da Onest alır (ölçüleri Inter'e göre ayarlı)
  { find: /^@fontsource-variable\/inter$/, replacement: at("packages/tyro-ui/src/inter.css") },
  { find: /^@tyro\/brand\//, replacement: `${at("demo/apps/_shared/overlay/src/tyro-brand")}/` },
]

/**
 * Derleyici renk değişkenlerini kısaltır (`#ffffff` → `#fff`, `rgb(15 15 22 / .08)` → `#0f0f1614`). Tuvaller bu
 * değişkenleri okuyup çözdüğü için yayında da geliştirmedeki yazım kalır, yoksa beyaz maviye döner.
 */
const readableColors = () => ({
  name: "tyro-readable-colors",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    for (const f of Object.values(bundle)) {
      if (f.type !== "asset" || !f.fileName.endsWith(".css")) continue
      f.source = String(f.source).replace(/(--[\w-]+:\s*)#([0-9a-f]{3,8})(?=\s*[;}])/gi, (all, key, hex) => {
        const h = hex.length < 6 ? [...hex].map((c) => c + c).join("") : hex
        if (h.length === 6) return `${key}#${h}`
        if (h.length !== 8) return all
        const n = [0, 2, 4, 6].map((i) => parseInt(h.slice(i, i + 2), 16))
        return `${key}rgb(${n[0]} ${n[1]} ${n[2]} / ${Math.round((n[3] / 255) * 1000) / 1000})`
      })
    }
  },
})

/** Yerli uygulama: kaynağı doğrudan bu depodaki `apps/<kimlik>/src` (eşitlenmez), ortak kitle yazılır. */
export const nativeApp = (id, port) => appConfig(id, { port, tailwind: false, extra: { cacheDir: at(`node_modules/.vite-${id}`) } })

export function appConfig(id, { port, tailwind = true, extra = {} } = {}) {
  return defineConfig({
    root: at(`apps/${id}`),
    base: `/${id}/`,
    plugins: [react(), ...(tailwind ? [tailwindcss()] : []), tyroPassage(), tyroKayit(id.replace(/^tyro/, "")), appFace(id), readableColors(), realGlass()],
    // `__TYRO_BUILD__`: her derlemede değişir, tarayıcıda kalan eski kayıt yeni yayında ayırt edilir
    define: { __APP_VERSION__: JSON.stringify("demo"), __TYRO_BUILD__: JSON.stringify(Date.now().toString(36)) },
    resolve: {
      alias: [
        { find: /^@\//, replacement: `${at(`apps/${id}/src`)}/` },
        ...SHARED,
        { find: /^@azure\/msal-browser$/, replacement: at("demo/shims/msal-browser.js") },
        { find: /^@microsoft\/agents-copilotstudio-client$/, replacement: at("demo/shims/copilot-client.js") },
      ],
    },
    server: { port, strictPort: true },
    build: { outDir: at(`dist/${id}`), emptyOutDir: true, chunkSizeWarningLimit: 6000 },
    ...extra,
  })
}
