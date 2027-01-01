// Uygulama geçişinin VARIŞ yarısı: `tyroPassage.js › arriveTyroApp` tek dosyaya derlenip her uygulamanın
// index.html'ine satır içi girer. Satır içi olmalı: yeni sayfa, uygulama paketi inmeden önceki İLK boyamada
// eski sayfanın son karesiyle aynı görünsün (arada beyaz an olmasın).
import { fileURLToPath } from "node:url"
import { rolldown } from "rolldown"

const ENTRY = fileURLToPath(new URL("./_shared/overlay/src/tyro-brand/tyroPassage.js", import.meta.url))
const VIRTUAL = "\0tyro-varis"
let code = null

// Pages'te yenilenen alt rota önce 404.html'den geçer (`scripts/postbuild.mjs`): istenen adres paket inmeden yerine konur.
const RESTORE =
  'try{var y=sessionStorage.getItem("tyro-yol");if(y){sessionStorage.removeItem("tyro-yol");if(location.pathname.length>1&&y.indexOf(location.pathname)===0)history.replaceState(null,"",y)}}catch(e){}'

async function bundle() {
  const b = await rolldown({
    input: VIRTUAL,
    plugins: [
      {
        name: "tyro-varis",
        resolveId: (id) => (id === VIRTUAL ? id : null),
        load: (id) => (id === VIRTUAL ? `import { arriveTyroApp } from ${JSON.stringify(ENTRY)}\narriveTyroApp()` : null),
      },
    ],
  })
  const { output } = await b.generate({ format: "iife", minify: true })
  await b.close()
  return output[0].code.trim().replace(/<\/script/gi, "<\\/script")
}

export function tyroPassage() {
  let dev = false
  return {
    name: "tyro-passage",
    configResolved(c) {
      dev = c.command === "serve"
    },
    async transformIndexHtml(html) {
      if (!code || dev) code = await bundle()
      const tag = `\n    <script>${RESTORE}</script>\n    <script>${code}</script>`
      // `<meta charset>`ten hemen sonra: stil dosyalarından önce ki onların inmesini beklemesin.
      return html.replace(/<meta charset=[^>]*>/i, (m) => m + tag)
    },
  }
}
