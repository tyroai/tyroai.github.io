import { fileURLToPath } from "node:url"
import { appConfig } from "../viteApp.mjs"

// Kendi önbelleği: ana uygulamanın geliştirme sunucusuyla aynı klasöre yazıp onu bozmasın
const cacheDir = fileURLToPath(new URL("../../../node_modules/.vite-tyrostock", import.meta.url))

/** İlk boyama: ortak tema seçimi (`tyro-theme`) sayfa çizilmeden okunur, zemin baştan doğru renkte gelir. */
const firstPaint = {
  name: "tyrostock-first-paint",
  transformIndexHtml: (html) =>
    html.replace(
      /<meta name="theme-color"[^>]*>/,
      `<meta name="theme-color" content="#f4f4f6"/>
  <script>try { if ((localStorage.getItem("tyro-theme") ?? localStorage.getItem("tyro-theme-v1")) === "dark") document.documentElement.dataset.tyTheme = "dark", document.querySelector("meta[name=theme-color]").content = "#08080b" } catch {}</script>
  <style>html{background:#f4f4f7}html[data-ty-theme="dark"]{background:#08080b;color-scheme:dark}</style>`,
    ),
}

const base = appConfig("tyrostock", { port: 5175, tailwind: false, extra: { cacheDir } })
export default { ...base, plugins: [...base.plugins, firstPaint] }
