import { existsSync, readdirSync, rmSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { appConfig, SHARED } from "../viteApp.mjs"

const at = (rel) => fileURLToPath(new URL(`../../../${rel}`, import.meta.url))

// Yayına yalnız demonun kendi ekip görselleri girer (kaynağın public/images/team klasörü gerçek kişiler);
// PWA kısayol görselleri de demoda kullanılmıyor.
const TEAM_KEEP = new Set(["deniz-arslan.jpg", "elif-kaya.jpg"])
function prunePublic() {
  let out
  return {
    name: "tyrotrade-prune-public",
    apply: "build",
    configResolved(c) {
      out = resolve(c.root, c.build.outDir)
    },
    closeBundle() {
      const team = join(out, "images/team")
      if (existsSync(team)) for (const f of readdirSync(team)) if (!TEAM_KEEP.has(f)) rmSync(join(team, f))
      for (const f of readdirSync(out)) if (/^shortcut-.*\.png$/.test(f)) rmSync(join(out, f))
    },
  }
}

// tyro Trade: ortak ayara ek olarak MSAL React, yönlendirme köprüsü ve PWA kaydı demo karşılıklarına gider.
const base = appConfig("tyrotrade", { port: 5177 })
export default {
  ...base,
  plugins: [...base.plugins, prunePublic()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${at("apps/tyrotrade/src")}/` },
      // Ortak kit (yazı tipi eşlemesi dahil) ve onunla yazılan anasayfa
      { find: /^@tyro\/trade-home\//, replacement: `${at("demo/apps/tyrotrade/home")}/` },
      ...SHARED,
      { find: /^@azure\/msal-browser\/redirect-bridge$/, replacement: at("demo/shims/msal-redirect-bridge.js") },
      { find: /^@azure\/msal-browser$/, replacement: at("demo/shims/msal-browser.js") },
      { find: /^@azure\/msal-react$/, replacement: at("demo/apps/tyrotrade/shims/msal-react.jsx") },
      { find: /^virtual:pwa-register\/react$/, replacement: at("demo/shims/pwa-register-react.js") },
      { find: /^@microsoft\/agents-copilotstudio-client$/, replacement: at("demo/shims/copilot-client.js") },
    ],
  },
  worker: { format: "es" },
  // Diğer alt uygulamaların geliştirme sunucularıyla önbellek çakışmasın
  cacheDir: at("node_modules/.vite-tyrotrade"),
}
