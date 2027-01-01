// GitHub Pages'in tek bir 404.html'i var ve her bilinmeyen adreste o açılır. Ana uygulamanın rotaları için
// index.html'in kopyasıdır. Alt uygulamanın rotası yenilenince (`/tyrotrade/dashboard`) ilk satırı o uygulamanın
// kök sayfasına geçer; gidilmek istenen adresi `demo/apps/passagePlugin.mjs` yerine koyar. Jekyll kapalı.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const dist = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "..", "dist")
const apps = readdirSync(dist, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(dist, d.name, "index.html")))
  .map((d) => d.name)

// `<plaintext>` sayfanın kalanını metne çevirir: geçiş sürerken ana uygulama hiç başlamaz, giriş ekranı parlamaz.
const hop = `(function(){var m=/^\\/(${apps.join("|")})\\//.exec(location.pathname);if(!m)return;try{sessionStorage.setItem("tyro-yol",location.pathname+location.search+location.hash)}catch(e){}location.replace("/"+m[1]+"/");document.write("<plaintext hidden>")})()`
const html = readFileSync(join(dist, "index.html"), "utf8")
const page = apps.length ? html.replace(/<meta charset=[^>]*>/i, (m) => `${m}\n    <script>${hop}</script>`) : html
if (apps.length && page === html) throw new Error("postbuild: index.html'de <meta charset> bulunamadı")

writeFileSync(join(dist, "404.html"), page)
writeFileSync(join(dist, ".nojekyll"), "")
console.log(`postbuild: 404.html (${apps.length} alt uygulama) ve .nojekyll yazıldı`)
