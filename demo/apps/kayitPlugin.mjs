// Her uygulamanın index.html'ine küçük bir satır içi betik: yönetim kapısı (`tyroKapi.js`) ve bu tarayıcının oturum/hata
// kaydı (`tyroYonetim.js`). Uygulama paketinden önce çalışır ki açılışta düşen hata da kayda girsin.
import { fileURLToPath } from "node:url"
import { rolldown } from "rolldown"

const at = (f) => JSON.stringify(fileURLToPath(new URL(`./_shared/overlay/src/tyro-brand/${f}`, import.meta.url)))
const VIRTUAL = "\0tyro-kayit"
const made = new Map()

async function bundle(app) {
  const code = `import { guardApp } from ${at("tyroKapi.js")}\nimport { keepRecord } from ${at("tyroYonetim.js")}\ntry { keepRecord("${app}"); guardApp("${app}") } catch {}`
  const b = await rolldown({ input: VIRTUAL, plugins: [{ name: "tyro-kayit", resolveId: (id) => (id === VIRTUAL ? id : null), load: (id) => (id === VIRTUAL ? code : null) }] })
  const { output } = await b.generate({ format: "iife", minify: true })
  await b.close()
  return output[0].code.trim().replace(/<\/script/gi, "<\\/script")
}

/** app: uygulamanın kısa adı ("trade"; ana uygulama "tyro") */
export function tyroKayit(app) {
  let dev = false
  return {
    name: "tyro-kayit",
    configResolved(c) { dev = c.command === "serve" },
    async transformIndexHtml(html) {
      if (!made.has(app) || dev) made.set(app, await bundle(app))
      // Geçiş betiğinden sonra, `</head>`den önce
      return html.replace(/<\/head>/i, (m) => `<script>${made.get(app)}</script>\n  ${m}`)
    },
  }
}
